import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { TikuiConfigProperties } from '#core/tikui/domain/TikuiConfig';
import { buildPages } from '#core/tikui/primary/build/PagesBuild';
import { provideProject, temporaryProject, temporaryTsxProject } from '../../../../TikuiFixture';

describe('PagesBuild', () => {
  let project: string;

  const build = (properties: Partial<TikuiConfigProperties> = {}): Promise<void> => {
    provideProject(project, properties);
    return buildPages();
  };

  const inDist = (file: string): string => path.resolve(project, 'dist', file);

  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    project = temporaryProject({
      'src/index.pug': 'p Index\n:reload\n',
      'src/sub/index.pug': 'p Sub',
      'src/image.svg': '<svg></svg>',
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('should only render pages, without reload', async () => {
    await build();

    expect(fs.readFileSync(inDist('index.html'), 'utf-8')).toBe('<p>Index</p>');
    expect(fs.readFileSync(inDist('sub/index.html'), 'utf-8')).toBe('<p>Sub</p>');
    expect(fs.existsSync(inDist('image.svg'))).toBe(false);
    expect(console.info).not.toHaveBeenCalled();
  });

  it('should not render the ignored pages, which can still be included', async () => {
    fs.writeFileSync(path.resolve(project, 'src', 'index.pug'), 'include sub/index.pug');

    await build({ ignore: ['sub/**'] });

    expect(fs.readFileSync(inDist('index.html'), 'utf-8')).toBe('<p>Sub</p>');
    expect(fs.existsSync(inDist('sub'))).toBe(false);
  });

  it('should show pages when verbose', async () => {
    await build({ verbose: true });

    expect(console.info).toHaveBeenCalledWith(`${path.resolve(project, 'src', 'index.pug')} => ${inDist('index.html')} using Pug`);
  });

  describe('TSX', () => {
    it('should render pages next to the Pug ones', async () => {
      project = temporaryTsxProject({
        'src/index.pug': 'p Index',
        'src/about.page.tsx': "export default () => <p>About</p>;",
        'src/button.tsx': 'export const Button = () => <button />;',
      });

      await build({ verbose: true });

      expect(fs.readdirSync(path.resolve(project, 'dist')).sort()).toEqual(['about.html', 'index.html']);
      expect(fs.readFileSync(inDist('about.html'), 'utf-8')).toBe('<!doctype html><p>About</p>');
      expect(console.info).toHaveBeenCalledWith(`${path.resolve(project, 'src', 'about.page.tsx')} => ${inDist('about.html')} using TSX`);
    });

    it('should replace an ignored Pug page and import an ignored helper', async () => {
      project = temporaryTsxProject({
        'src/index.pug': 'p Draft',
        'src/index.page.tsx': "import { title } from './shared/title'; export default () => <p>{title}</p>;",
        'src/shared/title.ts': "export const title: string = 'Title';",
      });

      await build({ ignore: ['index.pug', 'shared/**'] });

      expect(fs.readFileSync(inDist('index.html'), 'utf-8')).toBe('<!doctype html><p>Title</p>');
    });

    it('should render the render files, not the examples', async () => {
      project = temporaryTsxProject({
        'src/a.code.tsx': 'export default () => <i />;',
        'src/a.render.tsx': "import Example from './a.code'; export default () => <b><Example /></b>;",
        'src/b.code.tsx': 'export default () => <i />;',
      });

      await build();

      expect(fs.readdirSync(path.resolve(project, 'dist'))).toEqual(['a.render.html']);
      expect(fs.readFileSync(inDist('a.render.html'), 'utf-8')).toBe('<!doctype html><b><i></i></b>');
    });

    it('should fail when a Pug and a TSX page give the same HTML', async () => {
      project = temporaryTsxProject({ 'src/index.pug': 'p', 'src/index.page.tsx': 'export default () => <p />;' });

      await expect(build()).rejects.toMatchObject({ cause: { message: expect.stringContaining('Several sources for') } });
    });
  });

  it('should fail on a broken page', async () => {
    fs.writeFileSync(path.resolve(project, 'src', 'index.pug'), 'p(');

    await expect(build()).rejects.toThrow(`Failing to copy file from ${path.resolve(project, 'src', 'index.pug')}`);
  });
});
