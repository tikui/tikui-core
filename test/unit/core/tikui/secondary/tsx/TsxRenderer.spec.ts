import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import type { Renderer, TemplateHelpers } from '#core/tikui/domain/Renderer';
import { tsxRenderer } from '#core/tikui/secondary/tsx/TsxRenderer';
import { toPosixPath } from '#generic/file/PathUtil';
import { temporaryProject, temporaryTsxProject } from '../../../../TikuiFixture';

const helpers: TemplateHelpers = {
  componentDoc: (markdown, { filename, height }) => `<doc>${markdown} ${path.basename(filename)} ${height}</doc>`,
  templateDoc: (markdown, { filename }) => `<template>${markdown} ${path.basename(filename)}$& $1</template>`,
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
    it('should give the documentation', () => {
      const html = renderPage(
        "import { ComponentDoc, TemplateDoc } from '@tikui/core/tsx'; export default () => <><ComponentDoc src=\"a/a.md\" height={300} /><ComponentDoc src=\"a/a.md\" /><TemplateDoc src=\"a/a.md\" /></>;",
        { 'a/a.md': '# A' },
      );

      expect(html).toBe('<!doctype html><doc># A a.md 300</doc><doc># A a.md undefined</doc><template># A a.md$& $1</template>');
    });
  });

  describe('Documentation files', () => {
    const project = () => temporaryTsxProject({
      'src/button/button.md': 'root button',
      'src/atom/button/button.md': 'atom button',
      'src/molecule/card/card.md': 'card',
      'molecule/card/card.md': 'card outside of the sources',
    });

    const documentationOf = (tag: string, page: string, src: string): string => {
      const directory = project();
      const file = path.join(directory, 'src', page);
      fs.writeFileSync(file, `import { ${tag} } from '@tikui/core/tsx'; export default () => <${tag} src="${src}" />;`);
      const show = (markdown: string, { filename }: { filename: string }) => `${markdown}: ${toPosixPath(path.relative(directory, filename))}`;

      return tsxRenderer({ project: directory, src: path.join(directory, 'src'), bundledPackages: {} })
        .render(file, { componentDoc: show, templateDoc: show })
        .orThrow();
    };

    describe.each(['ComponentDoc', 'TemplateDoc'])('%s', (tag) => {
      it.each([
        ['index.page.tsx', 'button/button.md', 'root button: src/button/button.md'],
        ['index.page.tsx', './button/button.md', 'root button: src/button/button.md'],
        ['index.page.tsx', '../molecule/card/card.md', 'card outside of the sources: molecule/card/card.md'],
        ['index.page.tsx', '/atom/button/button.md', 'atom button: src/atom/button/button.md'],
        ['atom/atom.page.tsx', 'button/button.md', 'atom button: src/atom/button/button.md'],
        ['atom/atom.page.tsx', './button/button.md', 'atom button: src/atom/button/button.md'],
        ['atom/atom.page.tsx', '../molecule/card/card.md', 'card: src/molecule/card/card.md'],
        ['atom/atom.page.tsx', '/atom/button/button.md', 'atom button: src/atom/button/button.md'],
      ])('should resolve from %s the path %s', (page, src, documentation) => {
        expect(documentationOf(tag, page, src)).toBe(`<!doctype html>${documentation}`);
      });

      it.each([
        ['atom/button/button.md', path.join('src', 'atom', 'atom', 'button', 'button.md')],
        ['/card/card.md', path.join('src', 'card', 'card.md')],
      ])('should fail on the unknown file %s with the resolved path', (src, resolved) => {
        const render = () => documentationOf(tag, 'atom/atom.page.tsx', src);

        expect(render).toThrow(`Can not read the documentation "${src}", resolved to `);
        expect(render).toThrow(`${path.sep}${resolved}: ENOENT`);
      });
    });
  });

  describe('Shared modules', () => {
    const files = {
      'shared/doc.tsx': "import { TemplateDoc } from '@tikui/core/tsx'; export const Doc = () => <TemplateDoc src=\"a.md\" />;",
      'shared/a.md': 'module',
      'a.md': 'page',
    };

    it('should resolve a relative path from the module where it is written', () => {
      const html = renderPage("import { Doc } from './shared/doc'; export default () => <Doc />;", files);

      expect(html).toBe('<!doctype html><template>module a.md$& $1</template>');
    });

    it('should resolve a relative path from the page without JSX', () => {
      const html = renderPage("import { h } from 'preact'; import { TemplateDoc } from '@tikui/core/tsx'; export default () => h(TemplateDoc, { src: 'a.md' });", files);

      expect(html).toBe('<!doctype html><template>page a.md$& $1</template>');
    });

    it('should keep the path of linked sources', () => {
      const project = temporaryTsxProject({
        'real/index.page.tsx': "import { Doc } from './shared/doc'; export default () => <Doc />;",
        'real/shared/doc.tsx': files['shared/doc.tsx'],
        'real/shared/a.md': 'module',
      });
      const src = path.join(project, 'src');
      fs.symlinkSync(path.join(project, 'real'), src, 'junction');
      const show = (_: string, { filename }: { filename: string }) => toPosixPath(path.relative(project, filename));

      const html = tsxRenderer({ project, src, bundledPackages: {} })
        .render(path.join(src, 'index.page.tsx'), { componentDoc: show, templateDoc: show })
        .orThrow();

      expect(html).toBe('<!doctype html>src/shared/a.md');
    });
  });

  describe('Theme', () => {
    it('should bundle the TSX files of the theme, with the helpers and the Preact of the project', () => {
      const html = renderPage(
        "import { useContext } from 'preact/hooks'; import { Color, Layout } from 'tikuidoc-fake/tsx'; const Text = () => <p>{useContext(Color)}</p>; export default () => <Layout><Text /></Layout>;",
        {
          'theme/tsx/index.tsx': "import { createContext } from 'preact'; import { TemplateDoc } from '@tikui/core/tsx'; export const Color = createContext('none'); export const Layout = ({ children }) => <main><Color.Provider value=\"blue\">{children}</Color.Provider><TemplateDoc src=\"a.md\" /></main>;",
          'theme/tsx/a.md': '# A',
        },
      );

      expect(html).toBe('<!doctype html><main><p>blue</p><template># A a.md$& $1</template></main>');
    });
  });

  describe('Theme outside of the sources', () => {
    it('should resolve a relative path from the file of the theme', () => {
      const project = temporaryTsxProject({
        'src/index.page.tsx': "import { Layout } from 'tikuidoc-fake/tsx'; export default () => <Layout />;",
        'theme/tsx/index.tsx': "import { TemplateDoc } from '@tikui/core/tsx'; export const Layout = () => <TemplateDoc src=\"a.md\" />;",
        'theme/tsx/a.md': 'theme',
      });

      const html = tsxRenderer({ project, src: path.join(project, 'src'), bundledPackages: { 'tikuidoc-fake': path.join(project, 'theme') } })
        .render(path.join(project, 'src', 'index.page.tsx'), helpers)
        .orThrow();

      expect(html).toBe('<!doctype html><template>theme a.md$& $1</template>');
    });
  });

  describe('Sources with their own packages', () => {
    const renderWithOwnPreact = (content: string): string => {
      const workspace = temporaryProject({ 'documentation/package.json': '{}', 'ui/src/index.page.tsx': content });
      const project = path.join(workspace, 'documentation');
      const src = path.join(workspace, 'ui', 'src');
      const packages = path.join(workspace, 'ui', 'node_modules');
      fs.symlinkSync(path.resolve('node_modules'), path.join(project, 'node_modules'), 'junction');
      ['preact', 'preact-render-to-string'].forEach((name) => fs.cpSync(path.resolve('node_modules', name), path.join(packages, name), { recursive: true }));
      fs.mkdirSync(path.join(packages, 'colors'));
      fs.writeFileSync(path.join(packages, 'colors', 'index.js'), "exports.main = 'blue';");

      return tsxRenderer({ project, src, bundledPackages: {} }).render(path.join(src, 'index.page.tsx'), helpers).orThrow();
    };

    it('should fail on the attributes lost by Preact', () => {
      expect(() => renderWithOwnPreact("import { h } from 'preact'; export default () => h('a', { onClick: () => 1 });")).toThrow('Attribute onClick on <a> would be lost');
    });

    it('should use the hooks of the project Preact', () => {
      expect(renderWithOwnPreact("import { useState } from 'preact/hooks'; export default () => <p>{useState('State')[0]}</p>;")).toBe('<!doctype html><p>State</p>');
    });

    it('should use the project Preact in a rendering made by the page', () => {
      const html = renderWithOwnPreact("import { useState } from 'preact/hooks'; import { render } from 'preact-render-to-string'; const State = () => <i>{useState('State')[0]}</i>; export default () => <p title={render(<State />)} />;");

      expect(html).toBe('<!doctype html><p title="&lt;i>State&lt;/i>"></p>');
    });

    it('should keep the other packages of the sources', () => {
      expect(renderWithOwnPreact("import { main } from 'colors'; export default () => <p>{main}</p>;")).toBe('<!doctype html><p>blue</p>');
    });
  });

  describe('Stack traces', () => {
    const errorOf = (files: Record<string, string>): Error => {
      const project = temporaryTsxProject(files);

      return rendererOf(project).render(path.join(project, 'index.page.tsx'), helpers).fold({
        error: (error) => error,
        success: () => new Error('The page should fail'),
      });
    };

    const locationsOf = ({ stack }: Error): string[] => String(stack)
      .split('\n')
      .flatMap((line) => line.match(/[\w-]+(?:\.\w+)*\.tsx.*:\d+:\d+/) ?? []);

    const failing = [
      'interface Props {',
      '  name: string;',
      '}',
      '',
      'export const Failing = ({ name }: Props) => {',
      '  throw new Error(`Broken ${name}`);',
      '};',
    ].join('\n');

    it('should give the file and the line of a page', () => {
      const error = errorOf({ 'index.page.tsx': failing.replace('export const Failing =', 'export default') });

      expect(error.message).toBe('Broken undefined');
      expect(locationsOf(error)[0]).toBe('index.page.tsx:6:9');
    });

    it('should give the file and the line of an imported component', () => {
      const error = errorOf({
        'index.page.tsx': "import { Failing } from './shared/failing';\n\nexport default () => Failing({ name: 'component' });",
        'shared/failing.tsx': failing,
      });

      expect(locationsOf(error).slice(0, 2)).toEqual(['failing.tsx:6:9', 'index.page.tsx:3:22']);
      expect(error.stack).toContain(path.join('shared', 'failing.tsx:6:9'));
    });

    it('should give the file and the line of an error thrown when the page is loaded', () => {
      expect(locationsOf(errorOf({ 'index.page.tsx': "\nthrow new Error('Loading');\nexport default () => <p />;" }))[0]).toBe('index.page.tsx:2:7');
    });

    it('should give the file and the line of the causes', () => {
      const error = errorOf({
        'index.page.tsx': "export default () => {\n  const cause = new Error('Cause');\n  cause.cause = cause;\n  throw new Error('Consequence', { cause });\n};",
      });

      expect(locationsOf(error)[0]).toBe('index.page.tsx:4:9');
      expect(locationsOf(error.cause as Error)[0]).toBe('index.page.tsx:2:17');
    });

    it('should give the file and the line of an example', () => {
      const project = temporaryTsxProject({ 'a.code.tsx': "\n\nexport default () => { throw new Error('Example'); };" });
      const error = rendererOf(project).renderCode(path.join(project, 'a.code.tsx')).fold({
        error: (error) => error,
        success: () => new Error('The example should fail'),
      });

      expect(locationsOf(error)[0]).toBe('a.code.tsx:3:30');
    });

    it('should keep the path of linked sources', () => {
      const project = temporaryTsxProject({ 'real/index.page.tsx': '', 'real/shared/failing.tsx': failing });
      const src = path.join(project, 'src');
      fs.symlinkSync(path.join(project, 'real'), src, 'junction');
      fs.writeFileSync(path.join(src, 'index.page.tsx'), "import { Failing } from './shared/failing'; export default () => <Failing name=\"linked\" />;");
      const error = tsxRenderer({ project, src, bundledPackages: {} }).render(path.join(src, 'index.page.tsx'), helpers).fold({
        error: (error) => error,
        success: () => new Error('The page should fail'),
      });

      expect(error.stack).toContain(`${path.join(src, 'shared', 'failing.tsx')}:6:9`);
    });

    it('should give the path of a source with special characters', () => {
      const error = errorOf({
        'index.page.tsx': "import { Failing } from './$1 é (old) %20 [a]+#/failing'; export default () => <Failing name=\"special\" />;",
        '$1 é (old) %20 [a]+#/failing.tsx': failing,
      });

      expect(error.stack).toContain(`${path.join('$1 é (old) %20 [a]+#', 'failing.tsx')}:6:9`);
    });

    it('should give the file and the line of a page in a directory with special characters', () => {
      const directory = '$1 é (old) %20 [a]+#';
      const project = temporaryTsxProject({ [`${directory}/index.page.tsx`]: failing.replace('export const Failing =', 'export default') });
      const error = rendererOf(project).render(path.join(project, directory, 'index.page.tsx'), helpers).fold({
        error: (error) => error,
        success: () => new Error('The page should fail'),
      });

      expect(error.stack).toContain(`${path.join(directory, 'index.page.tsx')}:6:9`);
    });

    it('should keep the error of a package with an invalid source map', () => {
      const sourceMap = Buffer.from(JSON.stringify({ version: 3, sources: ['100%.ts'], names: [], mappings: 'AAAA' })).toString('base64');
      const error = errorOf({
        'index.page.tsx': "import { fail } from 'tikuidoc-fake/fail'; export default () => fail();",
        'theme/fail.js': `export const fail = () => { throw new Error('Package'); };\n//# sourceMappingURL=data:application/json;base64,${sourceMap}`,
      });

      expect(error.message).toBe('Package');
      expect(error.stack).toContain('100%.ts:1:1');
    });

    it('should keep the locations of the bundle without source', () => {
      const error = errorOf({
        'index.page.tsx': "export default () => { throw new Error('In /index.page.tsx.bundle.js:1:1 and ' + new Error().stack.match(/\\S+bundle\\.js:/)[0].replace('(', '') + 'unknown'); };",
      });

      expect(error.stack).toContain('In /index.page.tsx.bundle.js:1:1 and ');
      expect(error.stack).toContain('index.page.tsx.bundle.js:unknown');
      expect(locationsOf(error).at(1)).toMatch(/^index\.page\.tsx:1:\d+$/);
    });

    it('should keep an error without stack', () => {
      const error = errorOf({ 'index.page.tsx': "export default () => { const error = new Error('Bare'); delete error.stack; throw error; };" });

      expect(error.message).toBe('Bare');
      expect(error.stack).toBeUndefined();
    });

    it('should not change the source maps support of the process', () => {
      const before = process.sourceMapsEnabled;

      errorOf({ 'index.page.tsx': "throw new Error('Loading');" });

      expect(process.sourceMapsEnabled).toBe(before);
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

    it('should not show a documentation', () => {
      const project = temporaryTsxProject({
        'a.md': '',
        'a.code.tsx': "import { ComponentDoc } from '@tikui/core/tsx'; export default () => <ComponentDoc src=\"a.md\" />;",
      });

      expect(() => rendererOf(project).renderCode(path.join(project, 'a.code.tsx')).orThrow()).toThrow('A code example can not show a documentation.');
    });
  });

  describe('Failures', () => {
    it('should fail on the attributes lost by Preact', () => {
      expect(() => renderPage('export default () => <a onClick={() => 1} />;')).toThrow('Attribute onClick on <a> would be lost');
      expect(() => renderPage('export default () => <a onclick="go()" />;')).toThrow('Attribute onclick on <a> would be lost');
      expect(() => renderPage('export default () => <my-status online="true" />;')).toThrow('Attribute online on <my-status> would be lost');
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
