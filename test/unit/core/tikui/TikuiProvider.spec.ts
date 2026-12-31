import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { provideTikui } from '#core/tikui/TikuiProvider';
import { inject } from '#core/tikui/injections';
import { HTML_TO_PUG, RENDERERS, TIKUI_CONFIG } from '#core/tikui/TikuiKeys';
import { fakeTikuiConfig, provideProject, temporaryTsxProject } from '../../TikuiFixture';
import type { TemplateHelpers } from '#core/tikui/domain/Renderer';

const helpers: TemplateHelpers = {
  componentDoc: () => '<p>Component doc</p>',
  templateDoc: () => '<p>Template doc</p>',
};

describe('TikuiProvider', () => {
  it('should provide the configuration', () => {
    const config = fakeTikuiConfig();

    provideTikui(config);

    expect(inject(TIKUI_CONFIG)).toBe(config);
  });

  it('should provide the Pug and TSX renderers', () => {
    provideTikui(fakeTikuiConfig());

    expect(inject(RENDERERS).templates).toEqual(['**/*.pug', '**/*.tsx']);
  });

  it('should provide the conversion from HTML to Pug', () => {
    provideTikui(fakeTikuiConfig());

    expect(inject(HTML_TO_PUG)('<p class="text">Text</p>')).toBe('\np.text Text');
  });

  it('should bundle the documentation theme in the TSX pages', () => {
    const project = temporaryTsxProject({ 'src/index.page.tsx': "import 'tikuidoc-tikui/missing'; export default () => <p />;" });
    provideProject(project, { documentation: 'tikui' });

    const render = () => inject(RENDERERS).render(path.join(project, 'src', 'index.page.tsx'), helpers).orThrow();

    expect(render).toThrow(/Could not resolve .*tikuidoc-tikui/);
  });

  it('should render the project pages extending the documentation theme', () => {
    provideTikui(fakeTikuiConfig());

    const html = inject(RENDERERS).render(path.resolve('test', 'component', 'faketikui', 'src', 'index.pug'), helpers).orThrow();

    expect(html).toContain('<h1>Example body</h1>');
    expect(html).toContain('class="tikui-header-navigation"');
  });
});
