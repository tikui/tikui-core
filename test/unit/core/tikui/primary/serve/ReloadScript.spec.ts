import { describe, it, expect } from 'vitest';
import { withReloadScript } from '#core/tikui/primary/serve/ReloadScript';

const SCRIPT = '<script src="/reload/reload.js"></script>';

describe('Reload script', () => {
  it('should be at the end of the body', () => {
    expect(withReloadScript('<html><body><p>Page</p></body></html>')).toBe(`<html><body><p>Page</p>${SCRIPT}</body></html>`);
  });

  it('should be at the end of a page without body', () => {
    expect(withReloadScript('<p>Page</p>')).toBe(`<p>Page</p>${SCRIPT}`);
  });

  it('should ignore a closing body in the content', () => {
    expect(withReloadScript('<body><script>"</body>"</script></body>')).toBe(`<body><script>"</body>"</script>${SCRIPT}</body>`);
  });

  it('should ignore a closing body in a comment after the body', () => {
    expect(withReloadScript('<html><body><p>Page</p></body></html><!-- </body> -->')).toBe(`<html><body><p>Page</p>${SCRIPT}</body></html><!-- </body> -->`);
  });

  it('should ignore a closing body in the script of a page without body', () => {
    expect(withReloadScript('<p>Page</p><script>"</body>"</script>')).toBe(`<p>Page</p><script>"</body>"</script>${SCRIPT}`);
  });
});
