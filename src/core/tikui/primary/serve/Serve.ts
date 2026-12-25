import fs from 'node:fs';
import type { Express } from 'express';
import watch from 'node-watch';
import reload from 'reload';
import type { TikuiConfig } from '../../domain/TikuiConfig';
import { inject } from '../../injections';
import { TIKUI_CONFIG } from '../../TikuiKeys';
import { serveApp } from './ServeApp';

type Close = () => Promise<void>;

export interface TikuiServer {
  close: Close;
}

const SASS_SOURCE = /^(.+).scss$/;

const startReload = async (app: Express, { src, cache, reloadPort }: TikuiConfig): Promise<Close> => {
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

export const serve = async (): Promise<TikuiServer> => {
  const config = inject(TIKUI_CONFIG);
  const { cache, port } = config;
  fs.mkdirSync(cache, { recursive: true });

  const app = serveApp();
  const server = app.listen(port, () => console.log(`Styles are available at http://localhost:${port}/`));
  const closeReload = await startReload(app, config).catch((error: unknown): Close => {
    console.error('Reload could not start, could not start Tikui app', error);
    return () => Promise.resolve();
  });

  return {
    close: async () => {
      await closeReload();
      server.closeAllConnections();
      server.close();
    },
  };
};
