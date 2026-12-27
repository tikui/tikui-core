import pug from 'pug';
import MultipleBasedirsPlugin from 'pug-multiple-basedirs-plugin';
import { Result } from '#generic/functional/Result';
import type { Renderer } from '../../domain/Renderer';

export interface PugRendererOptions {
  basedir: string;
  basedirs: string[];
}

const PUG_EXTENSION = /\.pug$/;
const HTML_EXTENSION = /\.html$/;
const MARKDOWN_EXTENSION = /\.md$/;

const ignoredReload = (): string => '';

export const pugRenderer = ({ basedir, basedirs }: PugRendererOptions): Renderer => {
  const plugins = [MultipleBasedirsPlugin({ paths: basedirs })];

  return {
    name: 'Pug',
    templates: ['**/*.pug'],
    pages: ['**/*.pug'],
    htmlOf: (page) => page.replace(PUG_EXTENSION, '.html'),
    pageOf: (html) => html.replace(HTML_EXTENSION, '.pug'),
    render: (page, helpers) => Result.attempt(() => pug.renderFile(page, { basedir, plugins, filters: { ...helpers, reload: ignoredReload } })),
    documentedBy: (markdown) => ({
      code: markdown.replace(MARKDOWN_EXTENSION, '.code.pug'),
      render: markdown.replace(MARKDOWN_EXTENSION, '.render.pug'),
    }),
    renderCode: (code) => Result.attempt(() => pug.renderFile(code, { pretty: true, basedir })),
  };
};
