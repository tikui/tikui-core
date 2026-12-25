import { templateDocumentation, type TemplateOptions } from '../../domain/Documentation';
import { inject } from '../../injections';
import { DOCUMENTATION_PARTS, TIKUI_CONFIG } from '../../TikuiKeys';
import { docUtils } from './DocUtils';

export const templateDoc = (markdown: string, options: TemplateOptions): string => templateDocumentation(docUtils, inject(DOCUMENTATION_PARTS), inject(TIKUI_CONFIG).codeLanguages)(markdown, options);
