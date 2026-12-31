import path from 'node:path';
import { inject, provideLazy } from './injections';
import { DOCUMENTATION_PARTS, HTML_TO_PUG, RENDERERS, TIKUI_CONFIG } from './TikuiKeys';
import { Renderers } from './domain/Renderers';
import type { TikuiConfig } from './domain/TikuiConfig';
import { htmlToPugConverter } from './secondary/pug/HtmlToPugConverter';
import { pugDocumentationParts } from './secondary/pug/PugDocumentationParts';
import { pugRenderer } from './secondary/pug/PugRenderer';
import { tsxRenderer } from './secondary/tsx/TsxRenderer';
import { themePackages, themePath } from './secondary/theme/DocumentationTheme';

export const provideTikui = (config: TikuiConfig): void => {
  provideLazy(TIKUI_CONFIG, () => config);
  provideLazy(RENDERERS, () => {
    const { project, src, ignored } = inject(TIKUI_CONFIG);
    return Renderers.of(
      pugRenderer({
        basedir: src,
        basedirs: [path.resolve(themePath(inject(TIKUI_CONFIG)), 'src'), src],
      }),
      tsxRenderer({ project, src, bundledPackages: themePackages(inject(TIKUI_CONFIG)) }),
    ).ignoring(ignored);
  });
  provideLazy(HTML_TO_PUG, () => htmlToPugConverter);
  provideLazy(DOCUMENTATION_PARTS, () => pugDocumentationParts(themePath(inject(TIKUI_CONFIG))));
};
