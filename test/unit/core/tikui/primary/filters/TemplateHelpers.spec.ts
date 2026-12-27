import { describe, it, expect } from 'vitest';
import { templateHelpers } from '#core/tikui/primary/filters/TemplateHelpers';
import { componentDoc } from '#core/tikui/primary/filters/ComponentDoc';
import { templateDoc } from '#core/tikui/primary/filters/TemplateDoc';

describe('TemplateHelpers', () => {
  it('Should give the documentation filters', () => {
    expect(templateHelpers).toEqual({ componentDoc, templateDoc });
  });
});
