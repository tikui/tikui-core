import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { TikuiConfigProperties } from '#core/tikui/domain/TikuiConfig';
import { buildPages } from '#core/tikui/primary/build/PagesBuild';
import { provideProject, temporaryProject } from '../../../../TikuiFixture';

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

  it('should fail on a broken page', async () => {
    fs.writeFileSync(path.resolve(project, 'src', 'index.pug'), 'p(');

    await expect(build()).rejects.toThrow(`Failing to copy file from ${path.resolve(project, 'src', 'index.pug')}`);
  });
});
