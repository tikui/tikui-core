import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { componentDocumentation, documentationUtils, templateDocumentation, type DocumentationParts } from '#core/tikui/domain/Documentation';
import { Result } from '#generic/functional/Result';
import type { Renderer } from '#core/tikui/domain/Renderer';

const fixtures = path.resolve('test', 'unit', 'fixtures');

const renderer = (code: Result<Error, string>): Renderer => ({
  name: 'Fake',
  templates: [],
  pages: [],
  htmlOf: (page) => page.replace(/\.pug$/, '.html'),
  pageOf: (html) => html,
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

const example = '<b>Bold</b>';
const button = path.resolve(fixtures, 'button', 'button.md');

describe('Documentation', () => {
  const docUtils = documentationUtils(renderer(Result.success(example)), fixtures);

  it('should link to the render page from the base path', () => {
    expect(docUtils('', button).render((src) => src)).toBe('[[TIKUI_BASEPATH]]button/button.render.html');
  });

  it('should give the escaped and raw code example', () => {
    expect(componentDocumentation(docUtils, parts)('# Button', { filename: button, height: '300' }))
      .toBe('component[<h1 id="button">Button</h1>\n|iframe([[TIKUI_BASEPATH]]button/button.render.html, 300)|code(&lt;b&gt;Bold&lt;/b&gt;, b Bold, <b>Bold</b>, \nb Bold)]');
  });

  it('should render components with a default height', () => {
    expect(componentDocumentation(docUtils, parts)('', { filename: button })).toContain('iframe([[TIKUI_BASEPATH]]button/button.render.html, 150)');
  });

  it('should render templates with a link', () => {
    expect(templateDocumentation(docUtils, parts)('', { filename: button })).toContain('link([[TIKUI_BASEPATH]]button/button.render.html)');
  });

  it('should ask for missing files', () => {
    const missing = path.resolve(fixtures, 'missing', 'missing.md');

    const documentation = templateDocumentation(docUtils, parts)('', { filename: missing });

    expect(documentation).toContain(`Please provide a render file: ${path.resolve(fixtures, 'missing', 'missing.render.pug')}`);
    expect(documentation).toContain(`Please provide a code file: ${path.resolve(fixtures, 'missing', 'missing.code.pug')}`);
  });

  it('should fail when the code example does not render', () => {
    const failing = documentationUtils(renderer(Result.error(new Error('Broken code'))), fixtures);

    expect(() => componentDocumentation(failing, parts)('', { filename: button })).toThrow('Broken code');
  });
});
