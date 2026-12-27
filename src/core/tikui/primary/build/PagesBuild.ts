import { Transform } from 'node:stream';
import { copy } from '#generic/file/Copy';
import { pageRenderer } from '../../domain/PageRenderer';
import { inject } from '../../injections';
import { RENDERER, TIKUI_CONFIG } from '../../TikuiKeys';
import { templateHelpers } from '../filters/TemplateHelpers';

export const buildPages = async (): Promise<void> => {
  const config = inject(TIKUI_CONFIG);
  const renderer = inject(RENDERER);
  const toHtml = pageRenderer(renderer, config.src, templateHelpers(false));

  const transform = (source: string) => new Transform({
    transform: (_, __, done) => done(),
    flush(done) {
      toHtml(source).fold({
        error: done,
        success: (html) => {
          this.push(html);
          done();
        },
      });
    },
  });

  await copy(config.src, config.dist, {
    overwrite: true,
    expand: true,
    dot: true,
    junk: true,
    rename: renderer.htmlOf,
    transform,
    filter: renderer.pages,
    ignores: (source) => config.ignored.includes(source),
    onFileCopied: ({ src, dest }) => {
      if (config.verbose) {
        console.info(`${src} => ${dest} using ${renderer.name}`);
      }
    },
  });
};
