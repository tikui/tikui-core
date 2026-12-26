import fs from 'node:fs';
import path from 'node:path';
import { copy, type CopyOptions } from '#generic/file/Copy';
import type { PublicResource } from '../../domain/PublicResource';
import { inject } from '../../injections';
import { publicResources } from '../../secondary/resources/PublicResources';
import { sassRenderer } from '../../secondary/sass/SassRenderer';
import { RENDERERS, TIKUI_CONFIG } from '../../TikuiKeys';

const allDone = async (tasks: Promise<void>[]): Promise<void> => {
  const errors = (await Promise.allSettled(tasks))
    .filter((task) => task.status === 'rejected')
    .map(({ reason }) => reason);

  if (errors.length > 0) {
    throw new AggregateError(errors, 'Failing to build assets');
  }
};

export const buildAssets = async (): Promise<void> => {
  const config = inject(TIKUI_CONFIG);
  const sassRender = sassRenderer(config);

  const log = (message: string): void => {
    if (config.verbose) {
      console.info(message);
    }
  };

  const sourceOptions: CopyOptions = {
    overwrite: true,
    expand: true,
    dot: true,
    junk: true,
    ignores: (source) => config.ignored.includes(source),
    filter: [
      '**/*',
      '!**/*.scss',
      ...inject(RENDERERS).templates.map((template) => `!${template}`),
    ],
  };

  const copyAssets = (from: string, to: string, options: CopyOptions): Promise<void> => copy(from, to, {
    ...options,
    onFileCopied: ({ src, dest }) => log(`${src} => ${dest}`),
  });

  const compileSass = async (from: string, to: string): Promise<void> => {
    const rendered = sassRender(from);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.writeFileSync(to, rendered);
    log(`${from} => ${to} using SCSS`);
  };

  const buildResource = ({ from, to, type }: PublicResource): Promise<void> => {
    const dest = path.resolve(config.dist, to);
    return type === 'scss' ? compileSass(from, dest) : copyAssets(from, dest, { overwrite: true });
  };

  fs.mkdirSync(config.dist, { recursive: true });

  await allDone([
    copyAssets(config.src, config.dist, sourceOptions),
    ...publicResources(config).map(buildResource),
  ]);
};
