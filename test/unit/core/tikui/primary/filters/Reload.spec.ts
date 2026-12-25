import { describe, it, expect } from 'vitest';
import { reload } from '#core/tikui/primary/filters/Reload';

describe('Reload', () => {
  it('Should not add reload script', () => {
    expect(reload(false)()).toBe('');
  });
  it('Should add reload script', () => {
    expect(reload(true)()).toBe('<script src="/reload/reload.js"></script>');
  });
});
