import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { serve, type TikuiServer } from '#core/tikui/primary/serve/Serve';
import { freePort, provideProject, temporaryProject } from '../../../../TikuiFixture';

const WAIT = { timeout: 5000, interval: 50 };
const LONGER_THAN_WATCH_DELAY = 500;

describe('Serve', () => {
  let project: string;
  let port: number;
  let tikui: TikuiServer;

  const start = async (reloadPort: number): Promise<void> => {
    provideProject(project, { port, reloadPort });
    tikui = await serve();
  };

  const startWithClient = async (): Promise<unknown[]> => {
    const reloadPort = await freePort();
    await start(reloadPort);
    const messages: unknown[] = [];
    const client = new WebSocket(`ws://localhost:${reloadPort}`);
    client.addEventListener('message', ({ data }) => messages.push(data));
    await vi.waitFor(() => expect(client.readyState).toBe(WebSocket.OPEN), WAIT);
    return messages;
  };

  const page = async (): Promise<string> => (await fetch(`http://localhost:${port}/`)).text();

  beforeEach(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    project = temporaryProject({ 'src/index.pug': 'p Index' });
    port = await freePort();
  });

  afterEach(async () => {
    await tikui.close();
    vi.restoreAllMocks();
  });

  it('should serve the project and create its cache directory', async () => {
    await start(await freePort());

    expect(await page()).toBe('<p>Index</p><script src="/reload/reload.js"></script>');
    expect(fs.existsSync(path.resolve(project, '.tikui-cache'))).toBe(true);
    expect(console.log).toHaveBeenCalledWith(`Styles are available at http://localhost:${port}/`);
  });

  it('should reload when a page changes', async () => {
    const messages = await startWithClient();

    fs.writeFileSync(path.resolve(project, 'src', 'index.pug'), 'p Changed');

    await vi.waitFor(() => expect(messages).toContain('reload'), WAIT);
  });

  it('should not reload when a Sass source changes', async () => {
    const messages = await startWithClient();

    fs.writeFileSync(path.resolve(project, 'src', 'tikui.scss'), 'p {}');

    await setTimeout(LONGER_THAN_WATCH_DELAY);
    expect(messages).toEqual([]);
  });

  it('should keep serving when the reload could not start', async () => {
    await start('invalid' as unknown as number);

    expect(await page()).toBe('<p>Index</p><script src="/reload/reload.js"></script>');
    expect(console.error).toHaveBeenCalledWith('Reload could not start, could not start Tikui app', expect.any(Error));
  });
});
