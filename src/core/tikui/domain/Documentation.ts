import path from 'node:path';
import { Marked } from 'marked';
import escapeHtml from 'escape-html';
import { existingFile } from '#generic/file/FileUtil';
import { Optional } from '#generic/functional/Optional';
import { toPosixPath } from '#generic/file/PathUtil';
import { linkTo } from './PageRenderer';
import { CodeExample, type CodeBlock } from './CodeExample';
import type { CodeLanguages } from './CodeLanguages';
import type { Renderers } from './Renderers';

export interface ComponentOptions {
  filename: string;
  height?: string;
}

export interface TemplateOptions {
  filename: string;
}

export type Code = (example: CodeExample) => string;
export type Render = (src: string) => string;

export interface DocUtils {
  code: (code: Code) => string;
  render: (render: Render) => string;
  markdown: () => string;
}

export interface DocumentationParts {
  component: (variables: { markdown: string; render: string; code: string }) => string;
  template: (variables: { markdown: string; render: string; code: string }) => string;
  componentRender: (variables: { src: string; height: string }) => string;
  templateRender: (variables: { src: string }) => string;
  code: (variables: { codeBlocks: CodeBlock[]; htmlCode: string; pugCode: string; htmlRaw: string; pugRaw: string }) => string;
}

const DEFAULT_HEIGHT = '150';
const MARKDOWN_EXTENSION = /\.md$/;

const headingId = (text: string, counts: Map<string, number>): string => {
  const id = text.replace(/<[^>]*>/g, '').trim().toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '').replace(/ /g, '-');
  const count = counts.get(id) ?? 0;
  counts.set(id, count + 1);

  return count === 0 ? id : `${id}-${count}`;
};

const renderMarkdown = (markdown: string): string => {
  const counts = new Map<string, number>();
  const marked = new Marked({
    renderer: {
      heading({tokens, depth}) {
        const id = headingId(this.parser.parseInline(tokens, this.parser.textRenderer), counts);

        return `<h${depth} id="${escapeHtml(id)}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
    },
  });

  return marked.parse(markdown, {async: false});
};

export const documentationUtils = (renderers: Renderers, sourceDir: string) => (markdown: string, filename: string): DocUtils => {
  const documented = path.resolve(filename);
  const files = renderers.documentedBy(documented);
  const codeFiles = files.map(({ code }) => code);
  const renderHtml = documented.replace(MARKDOWN_EXTENSION, '.render.html');

  return {
    code: (code) => Optional.ofUndefinable(codeFiles.find((file) => existingFile(file).isPresent()))
      .map((file) => renderers.renderCode(file).map(CodeExample.fromHtml).map(code).orThrow())
      .orElseGet(() => 'Please provide a code file: ' + codeFiles.join(' or ')),
    render: (render) => renderers.pageOf(renderHtml)
      .map(() => render(linkTo(toPosixPath(path.relative(sourceDir, renderHtml)))))
      .orElseGet(() => 'Please provide a render file: ' + files.map((file) => file.render).join(' or ')),
    markdown: () => renderMarkdown(markdown),
  };
};

type DocUtilsOf = (markdown: string, filename: string) => DocUtils;

const themeCode = (parts: DocumentationParts, languages: CodeLanguages): Code => (example) => parts.code({
  codeBlocks: example.blocks(languages),
  htmlCode: example.escapedHtml,
  pugCode: example.escapedPug,
  htmlRaw: example.html,
  pugRaw: example.pug,
});

export const componentDocumentation = (docUtils: DocUtilsOf, parts: DocumentationParts, languages: CodeLanguages) => (markdown: string, options: ComponentOptions): string => {
  const utils = docUtils(markdown, options.filename);
  const height = options.height || DEFAULT_HEIGHT;
  return parts.component({
    markdown: utils.markdown(),
    render: utils.render((src) => parts.componentRender({ src, height })),
    code: utils.code(themeCode(parts, languages)),
  });
};

export const templateDocumentation = (docUtils: DocUtilsOf, parts: DocumentationParts, languages: CodeLanguages) => (markdown: string, options: TemplateOptions): string => {
  const utils = docUtils(markdown, options.filename);
  return parts.template({
    markdown: utils.markdown(),
    render: utils.render((src) => parts.templateRender({ src })),
    code: utils.code(themeCode(parts, languages)),
  });
};
