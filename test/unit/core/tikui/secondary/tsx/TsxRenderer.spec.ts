import { describe, it, expect } from 'vitest';
import path from 'node:path';
import type { Renderer, TemplateHelpers } from '#core/tikui/domain/Renderer';
import { tsxRenderer } from '#core/tikui/secondary/tsx/TsxRenderer';
import { temporaryProject, temporaryTsxProject } from '../../../../TikuiFixture';

const helpers: TemplateHelpers = {
  componentDoc: (markdown, { filename, height }) => `<doc>${markdown} ${path.basename(filename)} ${height}</doc>`,
  templateDoc: (markdown, { filename }) => `<template>${markdown} ${path.basename(filename)}</template>`,
  reload: () => '<script>$& $1</script>',
};

const rendererOf = (project: string): Renderer => tsxRenderer({ project, src: project, bundledPackages: { 'tikuidoc-fake': path.join(project, 'theme') } });

const renderPage = (content: string, files: Record<string, string> = {}): string => {
  const project = temporaryTsxProject({ 'index.page.tsx': content, ...files });
  return rendererOf(project).render(path.join(project, 'index.page.tsx'), helpers).orThrow();
};

describe('TSX renderer', () => {
  describe('Files', () => {
    const renderer = rendererOf('project');

    it('should only turn pages and renders into HTML pages', () => {
      expect(renderer.name).toBe('TSX');
      expect(renderer.templates).toEqual(['**/*.tsx']);
      expect(renderer.htmlOf('atom/index.page.tsx').orElse('')).toBe('atom/index.html');
      expect(renderer.htmlOf('button/button.render.tsx').orElse('')).toBe('button/button.render.html');
      expect(renderer.htmlOf('button/button.code.tsx').isEmpty()).toBe(true);
      expect(renderer.htmlOf('button/button.tsx').isEmpty()).toBe(true);
    });

    it('should handle every TSX file', () => {
      expect(renderer.handles('button/button.code.tsx')).toBe(true);
      expect(renderer.handles('button/button.code.pug')).toBe(false);
    });

    it('should find the sources of a page', () => {
      expect(renderer.sourcesOf('index.html')).toEqual(['index.page.tsx']);
      expect(renderer.sourcesOf('button.render.html')).toEqual(['button.render.page.tsx', 'button.render.tsx']);
    });

    it('should find the files of a documented component', () => {
      expect(renderer.documentedBy('button/button.md')).toEqual({ code: 'button/button.code.tsx', render: 'button/button.render.tsx' });
    });
  });

  describe('Pages', () => {
    it('should render a page with its imported components', () => {
      const html = renderPage(
        "import { Button } from './button'; export default () => <Button kind=\"main\">{'<Click>'}</Button>;",
        { 'button.tsx': 'export const Button = ({ kind, children }: { kind: string; children: string }) => <button class={`-${kind}`}>{children}</button>;' },
      );

      expect(html).toBe('<!doctype html><button class="-main">&lt;Click></button>');
    });

    it('should accept the HTML and React attribute styles', () => {
      const html = renderPage('export default () => <><label class="a" for="b" tabindex={0} /><label className="a" htmlFor="b" tabIndex={0} /></>;');

      expect(html).toBe('<!doctype html><label class="a" for="b" tabindex="0"></label><label class="a" for="b" tabindex="0"></label>');
    });

    it('should use the hooks of the project Preact', () => {
      expect(renderPage("import { useState } from 'preact/hooks'; export default () => <p>{useState('State')[0]}</p>;")).toBe('<!doctype html><p>State</p>');
    });

    it('should use Preact by default whatever the JSX mode of the project', () => {
      expect(renderPage('export default () => <p />;', { 'tsconfig.json': '{"compilerOptions": {"jsx": "preserve"}}' })).toBe('<!doctype html><p></p>');
    });
  });

  describe('Helpers', () => {
    it('should give the documentation and the reload script', () => {
      const html = renderPage(
        "import { ComponentDoc, Reload, TemplateDoc } from '@tikui/core/tsx'; export default () => <><ComponentDoc src=\"a/a.md\" height={300} /><ComponentDoc src=\"a/a.md\" /><TemplateDoc src=\"a/a.md\" /><Reload /></>;",
        { 'a/a.md': '# A' },
      );

      expect(html).toBe('<!doctype html><doc># A a.md 300</doc><doc># A a.md undefined</doc><template># A a.md</template><script>$& $1</script>');
    });
  });

  describe('Theme', () => {
    it('should bundle the TSX files of the theme, with the helpers and the Preact of the project', () => {
      const html = renderPage(
        "import { useContext } from 'preact/hooks'; import { Color, Layout } from 'tikuidoc-fake/tsx'; const Text = () => <p>{useContext(Color)}</p>; export default () => <Layout><Text /></Layout>;",
        {
          'theme/tsx/index.tsx': "import { createContext } from 'preact'; import { Reload } from '@tikui/core/tsx'; export const Color = createContext('none'); export const Layout = ({ children }) => <main><Color.Provider value=\"blue\">{children}</Color.Provider><Reload /></main>;",
        },
      );

      expect(html).toBe('<!doctype html><main><p>blue</p><script>$& $1</script></main>');
    });
  });

  describe('Examples', () => {
    const renderCode = (code: string) => {
      const project = temporaryTsxProject({ 'a.code.tsx': code });
      return rendererOf(project).renderCode(path.join(project, 'a.code.tsx'));
    };

    it('should give pretty HTML', () => {
      expect(renderCode('export default () => <ul><li>A</li></ul>;').orThrow()).toBe('<ul>\n\t<li>A</li>\n</ul>');
    });

    it('should ignore the reload script', () => {
      expect(renderCode("import { Reload } from '@tikui/core/tsx'; export default () => <p><Reload /></p>;").orThrow()).not.toContain('script');
    });

    it('should not show a documentation', () => {
      const project = temporaryTsxProject({
        'a.md': '',
        'a.code.tsx': "import { ComponentDoc } from '@tikui/core/tsx'; export default () => <ComponentDoc src=\"a.md\" />;",
      });

      expect(() => rendererOf(project).renderCode(path.join(project, 'a.code.tsx')).orThrow()).toThrow('A code example can not show a documentation.');
    });
  });

  describe('Failures', () => {
    it('should fail on event handlers', () => {
      expect(() => renderPage('export default () => <a onClick={() => 1} />;')).toThrow('Event handler onClick on <a>');
      expect(() => renderPage('export default () => <a onclick="go()" />;')).toThrow('Event handler onclick on <a>');
    });

    it('should accept absent handlers and component props looking like handlers', () => {
      expect(renderPage('const A = ({ online }) => <a onClick={undefined}>{online}</a>; export default () => <A online="yes" />;')).toBe('<!doctype html><a>yes</a>');
    });

    it('should keep the vnode option of the project', () => {
      const html = renderPage("import { options } from 'preact'; const seen = []; const before = options.vnode; options.vnode = (vnode) => { seen.push(vnode.type); before(vnode); }; export default () => { const a = <a />; return <p>{seen.includes('a') ? 'seen' : 'missed'}{a}</p>; };");

      expect(html).toBe('<!doctype html><p>seen<a></a></p>');
    });

    it('should fail on a syntax error and a missing default export', () => {
      expect(() => renderPage('export default () => <a>;')).toThrow('index.page.tsx:1');
      expect(() => renderPage('export const page = 1;')).toThrow('default');
    });

    it('should give the install command when packages are missing', () => {
      const project = temporaryProject({ 'index.page.tsx': 'export default () => <p />;' });

      expect(() => rendererOf(project).render(path.join(project, 'index.page.tsx'), helpers).orThrow())
        .toThrow('TSX pages need missing packages: esbuild, preact, preact-render-to-string. Install them with: npm install --save-dev esbuild preact preact-render-to-string');
    });
  });
});
