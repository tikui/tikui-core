import { Transform } from 'node:stream';
import {config, projectDist, projectSrc} from '../../project/TikuiLoader';
import { provideTikui } from '../../TikuiProvider';
import { inject } from '../../injections';
import { RENDERER } from '../../TikuiKeys';
import { pageRenderer } from '../../domain/PageRenderer';
import { templateHelpers } from '../filters/TemplateHelpers';
import { copy, type CopyOptions } from '#generic/file/Copy';

provideTikui();
const renderer = inject(RENDERER);

const toHtml = pageRenderer(renderer, projectSrc, templateHelpers(false));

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

const pagesCopy: CopyOptions = {
  overwrite: true,
  expand: true,
  dot: true,
  junk: true,
  rename: renderer.htmlOf,
  transform,
  filter: renderer.pages,
  onFileCopied: (copyOperation) => {
    if (config.verbose) {
      console.info(`${copyOperation.src} => ${copyOperation.dest} using ${renderer.name}`);
    }
  },
};

copy(projectSrc, projectDist, pagesCopy).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
