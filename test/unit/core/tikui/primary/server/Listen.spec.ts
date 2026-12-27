import { createServer } from 'node:net';
import { describe, it, expect } from 'vitest';
import { listen } from '#core/tikui/primary/server/Listen';
import { busyPort, freePort } from '../../../../TikuiFixture';

describe('Listen', () => {
  it('should give the server once it listens', async () => {
    const server = createServer();

    const result = await listen(server, { setting: 'port', port: await freePort() });

    expect(result.orThrow()).toBe(server);
    expect(server.listening).toBe(true);
    server.close();
  });

  it('should name the port and its setting when the port is already in use', async () => {
    const port = await busyPort();

    const result = await listen(createServer(), { setting: 'reloadPort', port });

    expect(() => result.orThrow()).toThrow(`Port ${port} is already in use: free it or change "reloadPort" in tikuiconfig.json`);
  });

  it('should give the reason when the port can not be used', async () => {
    const server = createServer();
    server.listen = () => {
      process.nextTick(() => server.emit('error', new Error('listen EACCES: permission denied')));
      return server;
    };

    const result = await listen(server, { setting: 'port', port: 80 });

    expect(() => result.orThrow()).toThrow('Port 80 can not be used, check "port" in tikuiconfig.json: listen EACCES: permission denied');
  });
});
