import { Optional } from '#generic/functional/Optional';
import { Result } from '#generic/functional/Result';
import type { Renderer, TemplateHelpers } from '../../domain/Renderer';
import { withoutEventHandlers } from './EventHandlers';
import { tsxHelpers } from './TsxHelpers';
import { loadComponent } from './TsxModule';
import { tsxRuntime } from './TsxRuntime';

export interface TsxRendererOptions {
  project: string;
  src: string;
  bundledPackages: Record<string, string>;
}

const TSX_EXTENSION = /\.tsx$/;
const PAGE_EXTENSION = /\.page\.tsx$/;
const RENDER_EXTENSION = /\.render\.tsx$/;
const HTML_EXTENSION = /\.html$/;
const RENDER_HTML_EXTENSION = /\.render\.html$/;
const MARKDOWN_EXTENSION = /\.md$/;

const HTML_OF: [RegExp, string][] = [
  [PAGE_EXTENSION, '.html'],
  [RENDER_EXTENSION, '.render.html'],
];

const undocumentable = (): never => {
  throw new Error('A code example can not show a documentation.');
};

const EXAMPLE_HELPERS: TemplateHelpers = {
  componentDoc: undocumentable,
  templateDoc: undocumentable,
  reload: () => '',
};

const lazy = <Value>(create: () => Value): (() => Value) => {
  let created = Optional.empty<Value>();

  return () => {
    const value = created.orElseGet(create);
    created = Optional.of(value);
    return value;
  };
};

export const tsxRenderer = ({ project, src, bundledPackages }: TsxRendererOptions): Renderer => {
  const runtimeOf = lazy(() => tsxRuntime(project));

  return {
    name: 'TSX',
    templates: ['**/*.tsx'],
    handles: (source) => TSX_EXTENSION.test(source),
    htmlOf: (source) => Optional.ofUndefinable(HTML_OF.find(([extension]) => extension.test(source)))
      .map(([extension, html]) => source.replace(extension, html)),
    sourcesOf: (html) => [
      html.replace(HTML_EXTENSION, '.page.tsx'),
      ...(RENDER_HTML_EXTENSION.test(html) ? [html.replace(HTML_EXTENSION, '.tsx')] : []),
    ],
    render: (page, helpers) => Result.attempt(() => {
      const runtime = runtimeOf();
      const { module, resolve } = tsxHelpers(runtime, src, helpers);
      const html = withoutEventHandlers(runtime.preact.options, () => runtime.render(runtime.preact.h(loadComponent(runtime, { file: page, helpers: module, bundledPackages }), null)));

      return `<!doctype html>${resolve(html)}`;
    }),
    documentedBy: (markdown) => ({
      code: markdown.replace(MARKDOWN_EXTENSION, '.code.tsx'),
      render: markdown.replace(MARKDOWN_EXTENSION, '.render.tsx'),
    }),
    renderCode: (code) => Result.attempt(() => {
      const runtime = runtimeOf();
      const { module } = tsxHelpers(runtime, src, EXAMPLE_HELPERS);
      return withoutEventHandlers(runtime.preact.options, () => runtime.renderPretty(
        runtime.preact.h(loadComponent(runtime, { file: code, helpers: module, bundledPackages }), null),
        {},
        { pretty: true, jsx: false },
      ));
    }),
  };
};
