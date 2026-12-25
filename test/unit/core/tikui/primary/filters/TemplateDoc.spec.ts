import { beforeEach, describe, it, expect } from 'vitest';
import { provideTikui } from '#core/tikui/TikuiProvider';
import { fakeTikuiConfig, provideProject } from '../../../../TikuiFixture';
import { templateDoc } from '#core/tikui/primary/filters/TemplateDoc';

describe('TemplateDoc', () => {
  beforeEach(() => provideTikui(fakeTikuiConfig()));

  it('Should render documentation template without files', () => {
    const result = templateDoc('## Markdown', {filename: 'test/unit/fixtures/unexisting/unexisting.md'});
    expect(result).toContain('<h2 id="markdown">Markdown</h2>');
    expect(result).toContain('Please provide a render file:');
    expect(result).toContain('unexisting.render.pug');
    expect(result).toContain('Please provide a code file:');
    expect(result).toContain('unexisting.code.pug');
  });
  it('Should render documentation template with files', () => {
    const result = templateDoc('## Button', {filename: 'test/unit/fixtures/button/button.md'});
    expect(result).toContain('<h2 id="button">Button</h2>');
    expect(result).toContain('Show');
    expect(result).toContain('button.render.html');
    expect(result).toContain('&lt;button class=&quot;tikui-button&quot;&gt;Button&lt;/button&gt;');
  });
  it('Should only show the configured code languages', () => {
    provideProject('test/component/faketikui', { documentation: 'tikui', codeLanguages: ['html'] });

    const result = templateDoc('## Button', {filename: 'test/unit/fixtures/button/button.md'});

    expect(result).toContain('language-html');
    expect(result).not.toContain('language-pug');
  });
});
