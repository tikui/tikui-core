import { Transform } from 'node:stream';
import path from 'node:path';
import { copy } from '#generic/file/Copy';
import { pageRenderer } from '../../domain/PageRenderer';
import { inject } from '../../injections';
import { RENDERERS, TIKUI_CONFIG } from '../../TikuiKeys';
import { templateHelpers } from '../filters/TemplateHelpers';

export const buildPages = async (): Promise<void> => {
  const config = inject(TIKUI_CONFIG);
  const renderers = inject(RENDERERS);
  const toHtml = pageRenderer(renderers, config.src, templateHelpers(false));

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
    rename: (source) => renderers.htmlOf(source).orElse(source),
    transform,
    filter: (source) => renderers.isPage(path.resolve(config.src, source)),
    onFileCopied: ({ src, dest }) => {
      if (config.verbose) {
        console.info(`${src} => ${dest} using ${renderers.nameOf(src).orElse('')}`);
      }
    },
  });
};
