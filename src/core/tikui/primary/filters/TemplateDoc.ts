import { templateDocumentation } from '../../domain/Documentation';
import { docUtils } from './DocUtils';
import * as documentationTemplates from './DocumentationTemplates';

export const templateDoc = templateDocumentation(docUtils, documentationTemplates);
