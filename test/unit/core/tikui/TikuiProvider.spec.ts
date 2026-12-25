import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { provideTikui } from '#core/tikui/TikuiProvider';
import { inject } from '#core/tikui/injections';
import { RENDERER, TIKUI_CONFIG } from '#core/tikui/TikuiKeys';
import { fakeTikuiConfig } from '../../TikuiFixture';
import type { TemplateHelpers } from '#core/tikui/domain/Renderer';

const helpers: TemplateHelpers = {
  componentDoc: () => '<p>Component doc</p>',
  templateDoc: () => '<p>Template doc</p>',
  reload: () => '',
};

describe('TikuiProvider', () => {
  it('should provide the configuration', () => {
    const config = fakeTikuiConfig();

    provideTikui(config);

    expect(inject(TIKUI_CONFIG)).toBe(config);
  });

  it('should provide the Pug renderer', () => {
    provideTikui(fakeTikuiConfig());

    expect(inject(RENDERER).name).toBe('Pug');
  });

  it('should render the project pages extending the documentation theme', () => {
    provideTikui(fakeTikuiConfig());

    const html = inject(RENDERER).render(path.resolve('test', 'component', 'faketikui', 'src', 'index.pug'), helpers).orThrow();

    expect(html).toContain('<h1>Example body</h1>');
    expect(html).toContain('class="tikui-header-navigation"');
  });
});
