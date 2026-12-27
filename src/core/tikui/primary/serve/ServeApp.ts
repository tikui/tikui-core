import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type RequestHandler, type Response } from 'express';
import { existingFile } from '#generic/file/FileUtil';
import { Result } from '#generic/functional/Result';
import { pageRenderer } from '../../domain/PageRenderer';
import type { PublicResource } from '../../domain/PublicResource';
import { inject } from '../../injections';
import { publicResources } from '../../secondary/resources/PublicResources';
import { sassRenderer } from '../../secondary/sass/SassRenderer';
import { RENDERER, TIKUI_CONFIG } from '../../TikuiKeys';
import { templateHelpers } from '../filters/TemplateHelpers';
import { withReloadScript } from './ReloadScript';

const isInIframe = (req: Request): boolean => req.get('Sec-Fetch-Dest') === 'iframe';

const toServedHtml = (req: Request, html: string): string => isInIframe(req) ? html : withReloadScript(html);

const requestedFile = (uri: string): Result<Error, string> => Result.attempt(() => decodeURIComponent(uri))
  .map((file) => `.${file.replace(/\/$/, '/index.html')}`);

export const serveApp = (): Express => {
  const config = inject(TIKUI_CONFIG);
  const renderer = inject(RENDERER);
  const sassRender = sassRenderer(config);
  const toHtml = pageRenderer(renderer, config.src, templateHelpers);
  const serveSource = express.static(config.src);
  const app = express();

  const renderPage = (req: Request, res: Response, next: NextFunction) => (html: string): void => {
    const page = existingFile(path.resolve(config.src, renderer.pageOf(html)))
      .filter((file) => !config.ignored.includes(file));
    page.ifPresent((file) => res.send(toServedHtml(req, toHtml(file).orThrow())));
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

  app.use(/^\/$/, (req: Request, res: Response, next: NextFunction) => {
    renderPage(req, res, next)('index.html');
  });

  app.use(/^(.+)\/$/, (req: Request, res: Response, next: NextFunction) => {
    renderPage(req, res, next)(req.baseUrl.replace(/^\/(.+)$/, '$1/index.html'));
  });

  app.use(/^\/(.+).html$/, (req: Request, res: Response, next: NextFunction) => {
    renderPage(req, res, next)(req.baseUrl.replace(/^\/(.+).html$/, '$1.html'));
  });

  app.use(/^\/(.+).css$/, (req: Request, res: Response, next: NextFunction) => {
    const css = existingFile(path.resolve(config.cache, req.baseUrl.replace(/^\/(.+).css/, '$1.css')));
    css.ifPresent((file) => sendCss(res, fs.readFileSync(file)));
    css.ifAbsent(next);
  });

  app.use('/', (req: Request, res: Response, next: NextFunction) => {
    const isIgnored = requestedFile(req.path).fold({
      error: () => false,
      success: (file) => config.ignored.includes(file),
    });

    return isIgnored ? next() : serveSource(req, res, next);
  });

  publicResources(config).forEach((resource) => app.use(`/${resource.to}`, serveResource(resource)));

  return app;
};
