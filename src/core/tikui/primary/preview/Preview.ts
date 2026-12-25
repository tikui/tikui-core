import type { Server } from 'node:http';
import express from 'express';
import cors from 'cors';
import { inject } from '../../injections';
import { TIKUI_CONFIG } from '../../TikuiKeys';

export const preview = (): Server => {
  const { dist, port } = inject(TIKUI_CONFIG);
  const app = express();

  app.use(cors());
  app.use('/', express.static(dist));

  return app.listen(port, () => console.log(`Styles are available at http://localhost:${port}/`));
};
