import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { linkTo, pageRenderer } from '#core/tikui/domain/PageRenderer';
import { Result } from '#generic/functional/Result';
import type { Renderer, TemplateHelpers } from '#core/tikui/domain/Renderer';

const helpers: TemplateHelpers = {
  componentDoc: () => '',
  templateDoc: () => '',
  reload: () => '',
};

const rendering = (html: Result<Error, string>): Renderer => ({
  name: 'Fake',
  templates: [],
  pages: [],
  htmlOf: (page) => page,
  pageOf: (html) => html,
  render: () => html,
  documentedBy: (markdown) => ({ code: markdown, render: markdown }),
  renderCode: () => Result.error(new Error('No code')),
});

const sourceDir = path.resolve('src');

describe('Page', () => {
  it('should replace the base path by the relative path to the source directory', () => {
    const toHtml = pageRenderer(rendering(Result.success(`<a href="${linkTo('index.html')}">`)), sourceDir, helpers);

    expect(toHtml(path.resolve(sourceDir, 'index.page')).orThrow()).toBe('<a href="index.html">');
    expect(toHtml(path.resolve(sourceDir, 'atom', 'button', 'index.page')).orThrow()).toBe('<a href="../../index.html">');
  });

  it('should keep the rendering error', () => {
    const toHtml = pageRenderer(rendering(Result.error(new Error('Broken page'))), sourceDir, helpers);

    expect(() => toHtml(path.resolve(sourceDir, 'index.page')).orThrow()).toThrow('Broken page');
  });
});
