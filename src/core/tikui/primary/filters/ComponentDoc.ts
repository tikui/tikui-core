import { componentDocumentation } from '../../domain/Documentation';
import { docUtils } from './DocUtils';
import * as documentationTemplates from './DocumentationTemplates';

export const componentDoc = componentDocumentation(docUtils, documentationTemplates);
