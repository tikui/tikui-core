import { documentationUtils } from '../../domain/Documentation';
import { inject } from '../../injections';
import { RENDERERS, TIKUI_CONFIG } from '../../TikuiKeys';

export const docUtils = (markdown: string, filename: string) => documentationUtils(inject(RENDERERS), inject(TIKUI_CONFIG).src)(markdown, filename);
