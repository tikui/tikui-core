import express, { NextFunction, Request, Response } from 'express';
import watch from 'node-watch';
import path from 'node:path';
import fs from 'node:fs';
import cors from 'cors';
import { onLibResources } from '../../project/LibResources';
import { port, projectCache, projectSrc, reloadPort } from '../../project/TikuiLoader';
import { onDocResources, sassRender } from '../../project/DocResources';
import { onExposedResources } from '../../project/ExposedResources';
import { provideTikui } from '../../TikuiProvider';
import { inject } from '../../injections';
import { RENDERER } from '../../TikuiKeys';
import { pageRenderer } from '../../domain/PageRenderer';
import { templateHelpers } from '../filters/TemplateHelpers';
import { existingFile } from '#generic/file/FileUtil';
import reload from 'reload';

provideTikui();
const renderer = inject(RENDERER);

const app = express();

app.use(cors());

// Set views to source files
app.set('views', projectSrc);

// Create path
if (!fs.existsSync(projectCache)) {
  fs.mkdirSync(projectCache, {recursive: true});
}

const toHtml = pageRenderer(renderer, projectSrc, templateHelpers(true));

// Compiled resources
const renderPage = (res: Response, next: NextFunction) => (html: string) => {
  const page = existingFile(path.resolve(projectSrc, renderer.pageOf(html)));
  page.ifPresent((file) => res.send(toHtml(file).orThrow()));
  page.ifAbsent(next);
};

app.use(/^\/$/, (_, res: Response, next: NextFunction) => {
  renderPage(res, next)('index.html');
});

app.use(/^(.+)\/$/, (req: Request, res: Response, next: NextFunction) => {
  const uri = req.baseUrl.replace(/^\/(.+)$/, '$1/index.html');
  renderPage(res, next)(uri);
});

app.use(/^\/(.+).html$/, (req: Request, res: Response, next: NextFunction) => {
  const uri = req.baseUrl.replace(/^\/(.+).html$/, '$1.html');
  renderPage(res, next)(uri);
});

app.use(/^\/(.+).css$/, (req: Request, res: Response, next: NextFunction) => {
  const cssUri = req.baseUrl.replace(/^\/(.+).css/, '$1.css');
  const cssCacheUrl = path.resolve(projectCache, cssUri);
  if (!fs.existsSync(cssCacheUrl)) {
    return next();
  }
  res.set('Content-Type', 'text/css');
  res.send(fs.readFileSync(cssCacheUrl));
});

// Public resources
app.use('/', express.static(projectSrc));

onLibResources((absoluteFrom, relativeTo) => app.use(
  `/${relativeTo}`,
  express.static(absoluteFrom),
));

onDocResources((absoluteFrom, relativeTo, type) => {
  const uriTo = `/${relativeTo}`;
  switch (type) {
    case 'copy':
      app.use(
        uriTo,
        express.static(absoluteFrom),
      );
      break;
    case 'scss':
      app.use(
        uriTo,
        (_, res: Response) => {
          res.set('Content-Type', 'text/css');
          res.send(sassRender(absoluteFrom));
        }
      );
      break;
  }
});

onExposedResources((absoluteFrom, relativeTo) => app.use(
  `/${relativeTo}`,
  express.static(absoluteFrom),
));

// Create server
app.listen(port, () => console.log(`Styles are available at http://localhost:${port}/`));

// Watch on page and css files
reload(app, {
  port: reloadPort,
}).then((reloadReturned) => {
  watch([
    projectSrc,
    projectCache,
  ], {
    recursive: true
  }, (_, name) => {
    if (typeof name === 'string' && !name.match(/^(.+).scss$/)) {
      reloadReturned.reload();
    }
  });
}).catch((err: unknown) => {
  console.error('Reload could not start, could not start Tikui app', err);
});
