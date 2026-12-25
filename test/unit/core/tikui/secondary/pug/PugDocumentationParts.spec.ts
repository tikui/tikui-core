import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { pugDocumentationParts } from '#core/tikui/secondary/pug/PugDocumentationParts';

describe('PugDocumentationParts', () => {
  const { code, component, componentRender, template, templateRender } = pugDocumentationParts(path.resolve('node_modules', 'tikuidoc-tikui'));

  it('Should compile component', () => {
    const result = component({code: 'Code', markdown: 'Markdown', render: 'Render'});
    expect(result).toContain('Code');
    expect(result).toContain('Render');
    expect(result).toContain('Markdown');
  });
  it('Should compile template', () => {
    const result = template({code: 'Code', markdown: 'Markdown', render: 'Render'});
    expect(result).toContain('Code');
    expect(result).toContain('Render');
    expect(result).toContain('Markdown');
  });
  it('Should render component', () => {
    const result = componentRender({src: '/path/to/component', height: '280'});
    expect(result).toContain('/path/to/component');
    expect(result).toContain('280');
  });
  it('Should render template', () => {
    const result = templateRender({src: '/path/to/template'});
    expect(result).toContain('/path/to/template');
  });
  it('Should compile code', () => {
    const result = code({
      codeBlocks: [{language: 'html', code: 'HTML example', raw: 'HTML raw example'}],
      htmlCode: 'legacy HTML', pugCode: 'legacy pug', htmlRaw: 'legacy HTML raw', pugRaw: 'legacy pug raw',
    });
    expect(result).toContain('language-html');
    expect(result).toContain('HTML example');
    expect(result).toContain('HTML raw example');
    expect(result).not.toContain('legacy');
  });
});
