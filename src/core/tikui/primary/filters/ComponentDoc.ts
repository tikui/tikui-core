import { componentDocumentation, type ComponentOptions } from '../../domain/Documentation';
import { inject } from '../../injections';
import { DOCUMENTATION_PARTS, TIKUI_CONFIG } from '../../TikuiKeys';
import { docUtils } from './DocUtils';

export const componentDoc = (markdown: string, options: ComponentOptions): string => componentDocumentation(docUtils, inject(DOCUMENTATION_PARTS), inject(TIKUI_CONFIG).codeLanguages)(markdown, options);
