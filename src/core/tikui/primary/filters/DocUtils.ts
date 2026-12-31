import { documentationUtils } from '../../domain/Documentation';
import { inject } from '../../injections';
import { HTML_TO_PUG, RENDERERS, TIKUI_CONFIG } from '../../TikuiKeys';

export const docUtils = (markdown: string, filename: string) => documentationUtils(inject(RENDERERS), inject(HTML_TO_PUG), inject(TIKUI_CONFIG).src)(markdown, filename);
