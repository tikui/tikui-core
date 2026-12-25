import { describe, it, expect } from 'vitest';
import { templateHelpers } from '#core/tikui/primary/filters/TemplateHelpers';
import { componentDoc } from '#core/tikui/primary/filters/ComponentDoc';
import { templateDoc } from '#core/tikui/primary/filters/TemplateDoc';

describe('TemplateHelpers', () => {
  it('Should give the documentation filters', () => {
    const helpers = templateHelpers(false);

    expect(helpers.componentDoc).toBe(componentDoc);
    expect(helpers.templateDoc).toBe(templateDoc);
  });
  it('Should not add reload script for build', () => {
    expect(templateHelpers(false).reload()).toBe('');
  });
  it('Should add reload script for serve', () => {
    expect(templateHelpers(true).reload()).toBe('<script src="/reload/reload.js"></script>');
  });
});
