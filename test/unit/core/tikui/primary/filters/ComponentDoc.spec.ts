import { beforeEach, describe, it, expect } from 'vitest';
import { provideTikui } from '#core/tikui/TikuiProvider';
import { fakeTikuiConfig, provideProject, temporaryTsxProject } from '../../../../TikuiFixture';
import { componentDoc } from '#core/tikui/primary/filters/ComponentDoc';

describe('ComponentDoc', () => {
  beforeEach(() => provideTikui(fakeTikuiConfig()));

  it('Should render documentation component without files', () => {
    const result = componentDoc('## Markdown', {filename: 'test/unit/fixtures/unexisting/unexisting.md', height: '1024'});
    expect(result).toContain('<h2 id="markdown">Markdown</h2>');
    expect(result).toContain('Please provide a render file:');
    expect(result).toContain('unexisting.render.pug');
    expect(result).toContain('Please provide a code file:');
    expect(result).toContain('unexisting.code.pug');
  });
  it('Should render documentation component with files', () => {
    const result = componentDoc('## Button', {filename: 'test/unit/fixtures/button/button.md', height: '1024'});
    expect(result).toContain('<h2 id="button">Button</h2>');
    expect(result).toContain('1024');
    expect(result).toContain('button.render.html');
    expect(result).toContain('&lt;button class=&quot;tikui-button&quot;&gt;Button&lt;/button&gt;');
  });
  it('Should document a TSX component', () => {
    const project = temporaryTsxProject({
      'src/button/button.render.tsx': "import Example from './button.code'; export default () => <body><Example /></body>;",
      'src/button/button.code.tsx': 'export default () => <button class="tikui-button">Button</button>;',
    });
    provideProject(project, { documentation: 'tikui' });

    const result = componentDoc('', {filename: `${project}/src/button/button.md`});

    expect(result).toContain('[[TIKUI_BASEPATH]]button/button.render.html');
    expect(result).toContain('&lt;button class=&quot;tikui-button&quot;&gt;Button&lt;/button&gt;');
    expect(result).toContain('language-pug');
    expect(result).not.toContain('language-tsx');
  });
  it('Should fail with several code examples for a component', () => {
    const project = temporaryTsxProject({
      'src/button/button.code.pug': 'button',
      'src/button/button.code.tsx': 'export default () => <button />;',
    });
    provideProject(project, { documentation: 'tikui' });

    expect(() => componentDoc('', {filename: `${project}/src/button/button.md`})).toThrow(/Several code files for .*button\.md: .*button\.code\.pug, .*button\.code\.tsx/);
  });
  it('Should only show the configured code languages', () => {
    provideProject('test/component/faketikui', { documentation: 'tikui', codeLanguages: ['html'] });

    const result = componentDoc('## Button', {filename: 'test/unit/fixtures/button/button.md'});

    expect(result).toContain('language-html');
    expect(result).not.toContain('language-pug');
  });
});
