import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { once } from 'node:events';
import type { Server } from 'node:http';
import { preview } from '#core/tikui/primary/preview/Preview';
import { freePort, provideProject, temporaryProject } from '../../../../TikuiFixture';

describe('Preview', () => {
  let port: number;
  let server: Server;

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    port = await freePort();
    provideProject(temporaryProject({ 'dist/index.html': '<p>Built</p>' }), { port });
    server = preview();
    await once(server, 'listening');
  });

  afterEach(() => {
    server.close();
    vi.restoreAllMocks();
  });

  it('should serve the built files on the configured port', async () => {
    const response = await fetch(`http://localhost:${port}/`);

    expect(await response.text()).toBe('<p>Built</p>');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(console.log).toHaveBeenCalledWith(`Styles are available at http://localhost:${port}/`);
  });
});
