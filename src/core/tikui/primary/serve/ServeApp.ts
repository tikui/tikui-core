import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { existingFile } from '#generic/file/FileUtil';
import { pageRenderer } from '../../domain/PageRenderer';
import type { PublicResource } from '../../domain/PublicResource';
import { inject } from '../../injections';
import { publicResources } from '../../secondary/resources/PublicResources';
import { sassRenderer } from '../../secondary/sass/SassRenderer';
import { RENDERER, TIKUI_CONFIG } from '../../TikuiKeys';
import { templateHelpers } from '../filters/TemplateHelpers';

export const serveApp = (): Express => {
  const config = inject(TIKUI_CONFIG);
  const renderer = inject(RENDERER);
  const sassRender = sassRenderer(config);
  const toHtml = pageRenderer(renderer, config.src, templateHelpers(true));
  const app = express();

  const renderPage = (res: Response, next: NextFunction) => (html: string): void => {
    const page = existingFile(path.resolve(config.src, renderer.pageOf(html)));
    page.ifPresent((file) => res.send(toHtml(file).orThrow()));
    page.ifAbsent(next);
  };

  const sendCss = (res: Response, css: string | Buffer): void => {
    res.set('Content-Type', 'text/css');
    res.send(css);
  };

  const serveResource = ({ from, type }: PublicResource): RequestHandler => type === 'scss'
    ? (_, res) => sendCss(res, sassRender(from))
    : express.static(from);

  app.use(cors());

  app.use(/^\/$/, (_, res: Response, next: NextFunction) => {
    renderPage(res, next)('index.html');
  });

  app.use(/^(.+)\/$/, (req: Request, res: Response, next: NextFunction) => {
    renderPage(res, next)(req.baseUrl.replace(/^\/(.+)$/, '$1/index.html'));
  });

  app.use(/^\/(.+).html$/, (req: Request, res: Response, next: NextFunction) => {
    renderPage(res, next)(req.baseUrl.replace(/^\/(.+).html$/, '$1.html'));
  });

  app.use(/^\/(.+).css$/, (req: Request, res: Response, next: NextFunction) => {
    const css = existingFile(path.resolve(config.cache, req.baseUrl.replace(/^\/(.+).css/, '$1.css')));
    css.ifPresent((file) => sendCss(res, fs.readFileSync(file)));
    css.ifAbsent(next);
  });

  app.use('/', express.static(config.src));

  publicResources(config).forEach((resource) => app.use(`/${resource.to}`, serveResource(resource)));

  return app;
};
