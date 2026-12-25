import { documentationUtils } from '../../domain/Documentation';
import { inject } from '../../injections';
import { RENDERER } from '../../TikuiKeys';
import { projectSrc } from '../../project/TikuiLoader';

export const docUtils = (markdown: string, filename: string) => documentationUtils(inject(RENDERER), projectSrc)(markdown, filename);
