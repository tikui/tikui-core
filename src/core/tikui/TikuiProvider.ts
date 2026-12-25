import path from 'node:path';
import { inject, provideLazy } from './injections';
import { DOCUMENTATION_PARTS, RENDERER, TIKUI_CONFIG } from './TikuiKeys';
import type { TikuiConfig } from './domain/TikuiConfig';
import { pugDocumentationParts } from './secondary/pug/PugDocumentationParts';
import { pugRenderer } from './secondary/pug/PugRenderer';
import { themePath } from './secondary/theme/DocumentationTheme';

export const provideTikui = (config: TikuiConfig): void => {
  provideLazy(TIKUI_CONFIG, () => config);
  provideLazy(RENDERER, () => {
    const { src } = inject(TIKUI_CONFIG);
    return pugRenderer({
      basedir: src,
      basedirs: [path.resolve(themePath(inject(TIKUI_CONFIG)), 'src'), src],
    });
  });
  provideLazy(DOCUMENTATION_PARTS, () => pugDocumentationParts(themePath(inject(TIKUI_CONFIG))));
};
