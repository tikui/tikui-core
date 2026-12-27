import { once } from 'node:events';
import fs from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { Express } from 'express';
import watch from 'node-watch';
import reload from 'reload';
import { Result } from '#generic/functional/Result';
import type { TikuiConfig } from '../../domain/TikuiConfig';
import { inject } from '../../injections';
import { TIKUI_CONFIG } from '../../TikuiKeys';
import { listen, type PortSetting } from '../server/Listen';
import { serveApp } from './ServeApp';

type Close = () => Promise<void>;

export interface TikuiServer {
  close: Close;
}

const SASS_SOURCE = /^(.+).scss$/;

const closeServer = async (server: Server): Promise<void> => {
  const closed = once(server, 'close');
  server.close();
  server.closeAllConnections();
  await closed;
};

const checkPort = async (portSetting: PortSetting): Promise<Result<Error, void>> => {
  const listening = await listen(createServer(), portSetting);

  return listening.fold({
    error: async (error) => Result.error<Error, void>(error),
    success: async (server) => Result.success<Error, void>(await closeServer(server)),
  });
};

const reloadOnChange = async (app: Express, { src, cache, reloadPort }: TikuiConfig): Promise<Close> => {
  const reloadServer = await reload(app, { port: reloadPort });
  const watcher = watch([src, cache], { recursive: true }, (_, name) => {
    if (typeof name === 'string' && !name.match(SASS_SOURCE)) {
      reloadServer.reload();
    }
  });

  return async () => {
    watcher.close();
    await reloadServer.closeServer();
  };
};

const startReload = async (app: Express, config: TikuiConfig): Promise<Result<Error, Close>> => {
  const available = await checkPort({ setting: 'reloadPort', port: config.reloadPort });

  return available.fold({
    error: async (error) => Result.error<Error, Close>(error),
    success: async () => Result.success<Error, Close>(await reloadOnChange(app, config)),
  });
};

const withReload = async (app: Express, server: Server, config: TikuiConfig): Promise<Result<Error, TikuiServer>> => {
  const reloading = await startReload(app, config).catch((error: unknown) => {
    console.error('Reload could not start, could not start Tikui app', error);
    return Result.success<Error, Close>(() => Promise.resolve());
  });

  return reloading.fold({
    error: async (error) => {
      await closeServer(server);
      return Result.error<Error, TikuiServer>(error);
    },
    success: async (closeReload) => {
      console.log(`Styles are available at http://localhost:${config.port}/`);
      return Result.success<Error, TikuiServer>({
        close: async () => {
          await closeReload();
          await closeServer(server);
        },
      });
    },
  });
};

export const serve = async (): Promise<Result<Error, TikuiServer>> => {
  const config = inject(TIKUI_CONFIG);
  fs.mkdirSync(config.cache, { recursive: true });

  const app = serveApp();
  const listening = await listen(createServer(app), { setting: 'port', port: config.port });

  return listening.fold({
    error: async (error) => Result.error<Error, TikuiServer>(error),
    success: (server) => withReload(app, server, config),
  });
};
