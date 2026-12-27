import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { preview } from '#core/tikui/primary/preview/Preview';
import { busyPort, freePort, provideProject, temporaryProject } from '../../../../TikuiFixture';

describe('Preview', () => {
  const provideBuilt = (port: number): void => provideProject(temporaryProject({ 'dist/index.html': '<p>Built</p>' }), { port });

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should serve the built files on the configured port', async () => {
    const port = await freePort();
    provideBuilt(port);
    const server = (await preview()).orThrow();

    const response = await fetch(`http://localhost:${port}/`);

    expect(await response.text()).toBe('<p>Built</p>');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(console.log).toHaveBeenCalledWith(`Styles are available at http://localhost:${port}/`);
    server.close();
  });

  it('should fail without announcing the styles when the port is already in use', async () => {
    const port = await busyPort();
    provideBuilt(port);

    const result = await preview();

    expect(() => result.orThrow()).toThrow(`Port ${port} is already in use: free it or change "port" in tikuiconfig.json`);
    expect(console.log).not.toHaveBeenCalled();
  });
});
