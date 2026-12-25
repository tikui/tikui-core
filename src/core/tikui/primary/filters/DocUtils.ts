import { documentationUtils } from '../../domain/Documentation';
import { inject } from '../../injections';
import { RENDERER, TIKUI_CONFIG } from '../../TikuiKeys';

export const docUtils = (markdown: string, filename: string) => documentationUtils(inject(RENDERER), inject(TIKUI_CONFIG).src)(markdown, filename);
