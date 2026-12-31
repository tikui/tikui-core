import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { componentDocumentation, documentationUtils, templateDocumentation, type DocumentationParts } from '#core/tikui/domain/Documentation';
import { CodeLanguages } from '#core/tikui/domain/CodeLanguages';
import { Result } from '#generic/functional/Result';
import { Renderers } from '#core/tikui/domain/Renderers';
import { Optional } from '#generic/functional/Optional';

const fixtures = path.resolve('test', 'unit', 'fixtures');

const renderer = (code: Result<Error, string>, extension = '.html'): Renderers => Renderers.of({
  name: 'Fake',
  templates: [],
  handles: () => true,
  htmlOf: (page) => Optional.of(page.replace(/\.pug$/, extension)),
  sourcesOf: (html) => [html.replace(extension, '.pug')],
  render: () => Result.success(''),
  documentedBy: (markdown) => ({
    code: markdown.replace(/\.md$/, '.code.pug'),
    render: markdown.replace(/\.md$/, '.render.pug'),
  }),
  renderCode: () => code,
});

const parts: DocumentationParts = {
  component: ({ markdown, render, code }) => `component[${markdown}|${render}|${code}]`,
  template: ({ markdown, render, code }) => `template[${markdown}|${render}|${code}]`,
  componentRender: ({ src, height }) => `iframe(${src}, ${height})`,
  templateRender: ({ src }) => `link(${src})`,
  code: ({ htmlCode, pugCode, htmlRaw, pugRaw }) => `code(${htmlCode}, ${pugCode}, ${htmlRaw}, ${pugRaw})`,
};

const htmlToPug = (): string => '\nb Bold';

const example = '<b>Bold</b>';
const button = path.resolve(fixtures, 'button', 'button.md');

describe('Documentation', () => {
  const docUtils = documentationUtils(renderer(Result.success(example)), htmlToPug, fixtures);

  it('should link to the render page from the base path', () => {
    expect(docUtils('', button).render((src) => src)).toBe('[[TIKUI_BASEPATH]]button/button.render.html');
  });

  it('should link to the page chosen by the renderer', () => {
    const docUtilsOfHtm = documentationUtils(renderer(Result.success(example), '.htm'), htmlToPug, fixtures);

    expect(docUtilsOfHtm('', button).render((src) => src)).toBe('[[TIKUI_BASEPATH]]button/button.render.htm');
  });

  it('should give the escaped and raw code example', () => {
    expect(componentDocumentation(docUtils, parts, CodeLanguages.all())('# Button', { filename: button, height: '300' }))
      .toBe('component[<h1 id="button">Button</h1>\n|iframe([[TIKUI_BASEPATH]]button/button.render.html, 300)|code(&lt;b&gt;Bold&lt;/b&gt;, b Bold, <b>Bold</b>, \nb Bold)]');
  });

  it('should give the code blocks of the chosen languages', () => {
    const blocksParts: DocumentationParts = { ...parts, code: ({ codeBlocks }) => JSON.stringify(codeBlocks) };
    const languages = CodeLanguages.of(['html']).orThrow();
    const block = '[{"language":"html","code":"&lt;b&gt;Bold&lt;/b&gt;","raw":"<b>Bold</b>"}]';

    expect(componentDocumentation(docUtils, blocksParts, languages)('', { filename: button })).toContain(`|${block}]`);
    expect(templateDocumentation(docUtils, blocksParts, languages)('', { filename: button })).toContain(`|${block}]`);
  });

  it('should render components with a default height', () => {
    expect(componentDocumentation(docUtils, parts, CodeLanguages.all())('', { filename: button })).toContain('iframe([[TIKUI_BASEPATH]]button/button.render.html, 150)');
  });

  it('should render templates with a link', () => {
    expect(templateDocumentation(docUtils, parts, CodeLanguages.all())('', { filename: button })).toContain('link([[TIKUI_BASEPATH]]button/button.render.html)');
  });

  it('should ask for missing files', () => {
    const missing = path.resolve(fixtures, 'missing', 'missing.md');

    const documentation = templateDocumentation(docUtils, parts, CodeLanguages.all())('', { filename: missing });

    expect(documentation).toContain(`Please provide a render file: ${path.resolve(fixtures, 'missing', 'missing.render.pug')}`);
    expect(documentation).toContain(`Please provide a code file: ${path.resolve(fixtures, 'missing', 'missing.code.pug')}`);
  });

  it('should fail when the code example does not render', () => {
    const failing = documentationUtils(renderer(Result.error(new Error('Broken code'))), htmlToPug, fixtures);

    expect(() => componentDocumentation(failing, parts, CodeLanguages.all())('', { filename: button })).toThrow('Broken code');
  });

  describe('Markdown', () => {
    const renderMarkdown = (markdown: string): string => docUtils(markdown, button).markdown();

    it('should render headings with GitHub compatible ids', () => {
      expect(renderMarkdown('## Button')).toBe('<h2 id="button">Button</h2>\n');
      expect(renderMarkdown('## Component <span>Markdown</span> & `size`')).toBe('<h2 id="component-markdown--size">Component <span>Markdown</span> &amp; <code>size</code></h2>\n');
      expect(renderMarkdown('### Été à l\'**école**')).toBe('<h3 id="été-à-lécole">Été à l&#39;<strong>école</strong></h3>\n');
    });

    it('should suffix duplicated heading ids', () => {
      expect(renderMarkdown('## Size\n## Size\n## Size')).toBe('<h2 id="size">Size</h2>\n<h2 id="size-1">Size</h2>\n<h2 id="size-2">Size</h2>\n');
    });

    it('should render tables', () => {
      const result = renderMarkdown('| Name | Type |\n|------|------|\n| size | `string` |');
      expect(result).toContain('<th>Name</th>');
      expect(result).toContain('<td><code>string</code></td>');
    });

    it('should render fenced code blocks with Prism language class', () => {
      expect(renderMarkdown('```pug\n.button\n```')).toBe('<pre><code class="language-pug">.button\n</code></pre>\n');
    });

    it('should keep inline html', () => {
      expect(renderMarkdown('Some <strong>inline</strong> html')).toBe('<p>Some <strong>inline</strong> html</p>\n');
    });
  });
});
