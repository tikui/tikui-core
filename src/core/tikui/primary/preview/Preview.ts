import { createServer, type Server } from 'node:http';
import express from 'express';
import cors from 'cors';
import type { Result } from '#generic/functional/Result';
import { inject } from '../../injections';
import { TIKUI_CONFIG } from '../../TikuiKeys';
import { listen } from '../server/Listen';

export const preview = async (): Promise<Result<Error, Server>> => {
  const { dist, port } = inject(TIKUI_CONFIG);
  const app = express();

  app.use(cors());
  app.use('/', express.static(dist));

  const listening = await listen(createServer(app), { setting: 'port', port });

  return listening.map((server) => {
    console.log(`Styles are available at http://localhost:${port}/`);
    return server;
  });
};
