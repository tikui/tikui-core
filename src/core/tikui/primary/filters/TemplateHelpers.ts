import type { TemplateHelpers } from '../../domain/Renderer';
import { componentDoc } from './ComponentDoc';
import { reload } from './Reload';
import { templateDoc } from './TemplateDoc';

export const templateHelpers = (isReload: boolean): TemplateHelpers => ({
  componentDoc,
  templateDoc,
  reload: reload(isReload),
});
