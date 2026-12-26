import pug from 'pug';
import MultipleBasedirsPlugin from 'pug-multiple-basedirs-plugin';
import { Optional } from '#generic/functional/Optional';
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
    handles: (source) => PUG_EXTENSION.test(source),
    htmlOf: (source) => Optional.of(source)
      .filter((file) => PUG_EXTENSION.test(file))
      .map((file) => file.replace(PUG_EXTENSION, '.html')),
    sourcesOf: (html) => [html.replace(HTML_EXTENSION, '.pug')],
    render: (page, helpers) => Result.attempt(() => pug.renderFile(page, { basedir, plugins, filters: { ...helpers, reload: ignoredReload } })),
    documentedBy: (markdown) => ({
      code: markdown.replace(MARKDOWN_EXTENSION, '.code.pug'),
      render: markdown.replace(MARKDOWN_EXTENSION, '.render.pug'),
    }),
    renderCode: (code) => Result.attempt(() => pug.renderFile(code, { pretty: true, basedir })),
  };
};
