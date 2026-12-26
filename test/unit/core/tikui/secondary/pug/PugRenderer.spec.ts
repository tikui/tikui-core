import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { pugRenderer } from '#core/tikui/secondary/pug/PugRenderer';
import { temporaryProject } from '../../../../TikuiFixture';
import type { TemplateHelpers } from '#core/tikui/domain/Renderer';

const fixtures = path.resolve('test', 'unit', 'fixtures');
const renderer = pugRenderer({ basedir: fixtures, basedirs: [fixtures] });

const helpers: TemplateHelpers = {
  componentDoc: (markdown, { filename }) => `<doc>${markdown.trim()} ${path.basename(filename)}</doc>`,
  templateDoc: () => '',
};

const temporaryPug = (content: string): string => path.join(temporaryProject({ 'page.pug': content }), 'page.pug');

describe('Pug renderer', () => {
  it('should turn every Pug file into an HTML page', () => {
    expect(renderer.name).toBe('Pug');
    expect(renderer.templates).toEqual(['**/*.pug']);
    expect(renderer.htmlOf(path.join('atom', 'button.pug')).orElse('')).toBe(path.join('atom', 'button.html'));
    expect(renderer.handles('button.pug')).toBe(true);
    expect(renderer.handles('button.tsx')).toBe(false);
    expect(renderer.htmlOf('button.tsx').isEmpty()).toBe(true);
    expect(renderer.sourcesOf('atom/index.html')).toEqual(['atom/index.pug']);
  });

  it('should find the files of a documented component', () => {
    expect(renderer.documentedBy('/src/button/button.md')).toEqual({
      code: '/src/button/button.code.pug',
      render: '/src/button/button.render.pug',
    });
  });

  it('should render a page', () => {
    const html = renderer.render(path.resolve(fixtures, 'button', 'button.render.pug'), helpers).orThrow();

    expect(html).toBe('<html><head><title>Button</title></head><body><button class="tikui-button">Button</button></body></html>');
  });

  it('should give the helpers as filters', () => {
    const page = temporaryPug('div\n  include:componentDoc /button/button.md');

    const html = renderer.render(page, helpers).orThrow();

    expect(html).toMatch(/<doc>.+ button\.md<\/doc>/);
  });

  it('should accept the reload filter of the existing layouts', () => {
    expect(renderer.render(temporaryPug('p Page\n:reload'), helpers).orThrow()).toBe('<p>Page</p>');
  });

  it('should fail to render a broken page', () => {
    const page = temporaryPug('div(');

    expect(renderer.render(page, helpers).isError()).toBe(true);
  });

  it('should render a code example to pretty HTML', () => {
    const html = renderer.renderCode(path.resolve(fixtures, 'button', 'button.code.pug')).orThrow();

    expect(html).toBe('\n<button class="tikui-button">Button</button>');
  });

  it('should fail to render a missing code example', () => {
    expect(renderer.renderCode(path.resolve(fixtures, 'missing.code.pug')).isError()).toBe(true);
  });
});
