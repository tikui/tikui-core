import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { TikuiConfigProperties } from '#core/tikui/domain/TikuiConfig';
import { buildAssets } from '#core/tikui/primary/build/AssetsBuild';
import { provideProject, temporaryProject } from '../../../../TikuiFixture';

describe('AssetsBuild', () => {
  let project: string;

  const build = (properties: Partial<TikuiConfigProperties> = {}): Promise<void> => {
    provideProject(project, properties);
    return buildAssets();
  };

  const inDist = (file: string): string => path.resolve(project, 'dist', file);

  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => undefined);
    project = temporaryProject({
      'src/image.svg': '<svg></svg>',
      'src/index.pug': 'p Index',
      'src/button.tsx': 'export const Button = () => <button />;',
      'src/tikui.scss': 'p { color: red; }',
      'src/theme.scss': 'p { color: blue; }',
      'exposition/file.txt': 'Exposed',
      'tikuidoc.json': '{"public": [{"from": "theme.scss", "to": "documentation/style.css", "type": "scss"}]}',
    });
  });

  afterEach(() => vi.restoreAllMocks());

  it('should copy the sources without templates and styles', async () => {
    await build();

    expect(fs.readFileSync(inDist('image.svg'), 'utf-8')).toBe('<svg></svg>');
    expect(fs.existsSync(inDist('index.pug'))).toBe(false);
    expect(fs.existsSync(inDist('button.tsx'))).toBe(false);
    expect(fs.existsSync(inDist('tikui.scss'))).toBe(false);
  });

  it('should not copy the ignored sources', async () => {
    fs.mkdirSync(path.resolve(project, 'src', 'shared'));
    fs.writeFileSync(path.resolve(project, 'src', 'shared', 'helper.ts'), 'export {};');
    fs.writeFileSync(path.resolve(project, 'src', 'tsconfig.json'), '{}');

    await build({ ignore: ['**/tsconfig.json', 'shared/**'] });

    expect(fs.existsSync(inDist('tsconfig.json'))).toBe(false);
    expect(fs.existsSync(inDist('shared'))).toBe(false);
    expect(fs.existsSync(inDist('image.svg'))).toBe(true);
  });

  it('should build the public resources', async () => {
    await build({ expose: { exposition: 'exposed' } });

    expect(fs.existsSync(inDist('lib/prismjs/prism.js'))).toBe(true);
    expect(fs.readFileSync(inDist('documentation/style.css'), 'utf-8')).toBe('p {\n  color: blue;\n}');
    expect(fs.readFileSync(inDist('exposed/file.txt'), 'utf-8')).toBe('Exposed');
  });

  it('should not show files by default', async () => {
    await build();

    expect(console.info).not.toHaveBeenCalled();
  });

  it('should show files when verbose', async () => {
    await build({ verbose: true });

    expect(console.info).toHaveBeenCalledWith(`${path.resolve(project, 'src', 'image.svg')} => ${inDist('image.svg')}`);
    expect(console.info).toHaveBeenCalledWith(`${path.resolve(project, 'src', 'theme.scss')} => ${inDist('documentation/style.css')} using SCSS`);
  });

  it('should build everything else and give every error when some resources fail', async () => {
    fs.writeFileSync(path.resolve(project, 'src', 'theme.scss'), 'p {');

    const error = await build({ expose: { missing: 'missing', exposition: 'exposed' } }).catch((thrown: unknown) => thrown);

    expect(error).toBeInstanceOf(AggregateError);
    expect((error as AggregateError).errors).toEqual([
      expect.objectContaining({ message: expect.stringContaining('theme.scss') }),
      expect.objectContaining({ code: 'ENOENT' }),
    ]);
    expect(fs.existsSync(inDist('exposed/file.txt'))).toBe(true);
  });
});
