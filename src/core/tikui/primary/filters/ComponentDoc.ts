import { componentDocumentation, type ComponentOptions } from '../../domain/Documentation';
import { inject } from '../../injections';
import { DOCUMENTATION_PARTS } from '../../TikuiKeys';
import { docUtils } from './DocUtils';

export const componentDoc = (markdown: string, options: ComponentOptions): string => componentDocumentation(docUtils, inject(DOCUMENTATION_PARTS))(markdown, options);
