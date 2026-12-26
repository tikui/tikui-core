import { afterEach, beforeEach, describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { serveApp } from '#core/tikui/primary/serve/ServeApp';
import { provideProject, temporaryTsxProject } from '../../../../TikuiFixture';

describe('ServeApp', () => {
  let server: Server;
  let project: string;

  const get = async (uri: string, headers: Record<string, string> = {}) => {
    const response = await fetch(`http://localhost:${(server.address() as AddressInfo).port}${uri}`, { headers });
    return { status: response.status, type: response.headers.get('content-type'), body: await response.text() };
  };

  beforeEach(async () => {
    project = temporaryTsxProject({
      'src/atom/index.page.tsx': "import { Text } from './text'; export default () => <p><Text /></p>;",
      'src/atom/text.tsx': 'export const Text = () => <b>Before</b>;',
      'src/index.pug': 'p Index\n:reload\n',
      'src/sub/index.pug': 'p Sub',
      'src/sub/page.pug': 'p Page',
      'src/broken.pug': 'p(',
      'src/static.html': '<p>Static</p>',
      'src/static.css': '.static {}',
      'src/theme.scss': 'p { color: blue; }',
      'src/theme/script.js': 'theme();',
      'src/include.pug': 'include draft/index.pug',
      'src/draft/index.pug': 'p Draft',
      'src/draft/page.pug': 'p Draft page',
      'src/draft/file name.txt': 'Draft file',
      'src/static-draft/index.html': '<p>Static draft</p>',
      '.tikui-cache/sub/tikui.css': '.cached {}',
      'exposition/file.txt': 'Exposed',
      'tikuidoc.json': JSON.stringify({
        public: [
          { from: 'theme.scss', to: 'documentation/style.css', type: 'scss' },
          { from: 'theme', to: 'documentation/scripts' },
        ],
      }),
    });
    provideProject(project, { expose: { exposition: 'exposed' }, ignore: ['draft/**', 'static-draft/index.html', 'theme/**'] });
    server = serveApp().listen(0);
    await once(server, 'listening');
  });

  afterEach(() => {
    server.close();
  });

  it('should add the reload script once to a page with the reload filter', async () => {
    expect((await get('/')).body).toBe('<p>Index</p><script src="/reload/reload.js"></script>');
  });

  it('should not add the reload script in an iframe, reloaded by its parent', async () => {
    expect((await get('/', { 'Sec-Fetch-Dest': 'iframe' })).body).toBe('<p>Index</p>');
  });

  it('should render the index of a directory', async () => {
    expect((await get('/sub/')).body).toBe('<p>Sub</p><script src="/reload/reload.js"></script>');
  });

  it('should render a page', async () => {
    expect((await get('/sub/page.html')).body).toBe('<p>Page</p><script src="/reload/reload.js"></script>');
  });

  it('should render a TSX page again after a change of an imported module', async () => {
    const page = (text: string): string => `<!doctype html><p><b>${text}</b></p><script src="/reload/reload.js"></script>`;

    expect((await get('/atom/')).body).toBe(page('Before'));
    expect((await get('/atom/index.html')).body).toBe(page('Before'));

    fs.writeFileSync(path.join(project, 'src', 'atom', 'text.tsx'), 'export const Text = () => <b>After</b>;');

    expect((await get('/atom/')).body).toBe(page('After'));
  });

  it('should fail on a broken page', async () => {
    expect((await get('/broken.html')).status).toBe(500);
  });

  it('should serve static files without template', async () => {
    expect((await get('/static.html')).body).toBe('<p>Static</p>');
    expect((await get('/missing.html')).status).toBe(404);
  });

  it('should serve compiled styles, then static ones', async () => {
    expect(await get('/sub/tikui.css')).toEqual({ status: 200, type: 'text/css; charset=utf-8', body: '.cached {}' });
    expect((await get('/static.css')).body).toBe('.static {}');
  });

  it('should neither render nor serve the ignored sources', async () => {
    const uris = ['/draft/', '/draft/index.html', '/draft/page.html', '/draft/page.pug', '/draft/file%20name.txt', '/%64raft/page.pug', '//draft/page.pug', '/static-draft/', '/static-draft/index.html', '/theme/script.js'];

    const statuses = await Promise.all(uris.map(async (uri) => (await get(uri)).status));

    expect(statuses).toEqual(uris.map(() => 404));
  });

  it('should include an ignored source in a page', async () => {
    expect((await get('/include.html')).body).toBe('<p>Draft</p><script src="/reload/reload.js"></script>');
  });

  it('should not find a malformed path', async () => {
    expect((await get('/%E0%A4%A')).status).toBe(404);
  });

  it('should serve the public resources', async () => {
    expect((await get('/lib/prismjs/prism.js')).status).toBe(200);
    expect(await get('/documentation/style.css')).toEqual({ status: 200, type: 'text/css; charset=utf-8', body: 'p {\n  color: blue;\n}' });
    expect((await get('/documentation/scripts/script.js')).body).toBe('theme();');
    expect((await get('/exposed/file.txt')).body).toBe('Exposed');
  });
});
