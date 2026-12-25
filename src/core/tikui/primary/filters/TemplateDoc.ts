import { templateDocumentation, type TemplateOptions } from '../../domain/Documentation';
import { inject } from '../../injections';
import { DOCUMENTATION_PARTS } from '../../TikuiKeys';
import { docUtils } from './DocUtils';

export const templateDoc = (markdown: string, options: TemplateOptions): string => templateDocumentation(docUtils, inject(DOCUMENTATION_PARTS))(markdown, options);
