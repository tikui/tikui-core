import { ChildProcess, execSync, spawn, spawnSync } from 'node:child_process';
import path, { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { once } from 'node:events';
import { createServer } from 'node:net';
import * as fs from 'node:fs';
import { rimrafSync } from 'rimraf';
import { describe, it, expect, beforeEach, afterEach, onTestFinished, vi } from 'vitest';
import { copy } from '#generic/file/Copy';

const ERROR_PATH_SEP = `${path.sep}${path.sep}?`

const COMMAND_BUILD = 'node ../../../dist/tikui-core.js build';

const NODE_MODULES_PATH = resolve(import.meta.dirname, '..', '..', 'node_modules');

const expectExistingPath = (dist: string) => (path: string) => expect(existsSync(resolve(dist, path))).toBeTruthy();
const stringContaining = (dist: string) => (path: string) => fs.readFileSync(resolve(dist, path)).toString();

const createTikui = async (modules: string): Promise<void> => { await copy(resolve(NODE_MODULES_PATH, 'tikuidoc-tikui'), resolve(modules, 'tikuidoc-tikui')) };

interface TikuiPathList {
  path: string;
  modules: string;
  dist: string;
  cache: string;
}

const pathListOf = (directory: string): TikuiPathList  => {
  const tikuiPath = resolve(import.meta.dirname, directory);
  const {dist} = JSON.parse(fs.readFileSync(path.resolve(tikuiPath, 'tikuiconfig.json')).toString());
  const fallbackDist = dist === undefined ? 'dist' : dist;
  return ({
    path: tikuiPath,
    modules: resolve(tikuiPath, 'node_modules'),
    dist: resolve(tikuiPath, fallbackDist),
    cache: resolve(tikuiPath, 'cache'),
  })
};

const removeTikui = (tikuiPathList: TikuiPathList): void => {
  rimrafSync(tikuiPathList.modules);
  rimrafSync(tikuiPathList.dist);
  rimrafSync(tikuiPathList.cache);
};

const buildTikui = (pathList: TikuiPathList) => {
  try  {
    return execSync(COMMAND_BUILD, {
      cwd: pathList.path,
      env: {
        ...process.env,
        TIKUI_PATH: pathList.path,
      }
    });
  } catch (e) {
    const error = e as { stdout: Buffer; stderr: Buffer };
    throw [error.stdout.toString(), error.stderr.toString()].join('\n');
  }
}
const faketikui = pathListOf('faketikui');
const faketikuiDifferentPath = pathListOf('faketikui-different-path');
const faketikuiVerbose = pathListOf('faketikui-verbose');
const faketikuiSelf = pathListOf('faketikui-self');
const faketikuiServe = pathListOf('faketikui-serve');

const serveTikui = (pathList: TikuiPathList): ChildProcess => spawn('node', ['../../../dist/tikui-core.js', 'serve'], {
  cwd: pathList.path,
  detached: true,
  stdio: 'ignore',
  env: {
    ...process.env,
    TIKUI_PATH: pathList.path,
  },
});

const stopTikui = (tikui: ChildProcess): void => {
  try {
    process.kill(-tikui.pid!, 'SIGKILL');
  } catch {
    return;
  }
};

const churnFoldersIn = (directory: string): (() => void) => {
  let running = true;
  const churn = (index: number): void => {
    if (!running) {
      return;
    }
    for (let batch = 0; batch < 20; batch++) {
      const temporary = resolve(directory, `deps_temp_${index}_${batch}`);
      const renamed = resolve(directory, `deps_${index}_${batch}`);
      fs.mkdirSync(resolve(temporary, 'a', 'b', 'c', 'd', 'e'), { recursive: true });
      fs.renameSync(temporary, renamed);
      rimrafSync(renamed);
    }
    setImmediate(() => churn(index + 1));
  };
  fs.mkdirSync(directory, { recursive: true });
  churn(0);

  return () => {
    running = false;
  };
};

describe('Command line usage', () => {
  describe('Classic tikui', () => {
    beforeEach(() => removeTikui(faketikui));

    afterEach(() => removeTikui(faketikui))

    it('Should build fake tikui', async () => {
      const expectExistsFile = expectExistingPath(faketikui.dist);
      const stringContent = stringContaining(faketikui.dist);
      await createTikui(faketikui.modules);

      execSync(COMMAND_BUILD, {
        cwd: faketikui.path,
        env: {
          ...process.env,
          TIKUI_PATH: faketikui.path,
        }
      });

      expectExistsFile('index.html');
      expectExistsFile('tikui.css');
      expectExistsFile('sub-dir/index.html');
      const indexContent = stringContent('index.html');
      const subIndexContent = stringContent('sub-dir/index.html');
      expect(indexContent).toContain('Component Markdown');
      expect(indexContent).toContain('src="component/component.render.html"');
      expect(indexContent).toContain('&lt;div class=&quot;component-class&quot;&gt;Component code&lt;/div&gt;');
      expect(indexContent).toMatch(new RegExp(`Please provide a render file:(.+)${ERROR_PATH_SEP}src${ERROR_PATH_SEP}only-md-component${ERROR_PATH_SEP}only-md-component.render.pug`));
      expect(indexContent).toMatch(new RegExp(`Please provide a code file:(.+)${ERROR_PATH_SEP}src${ERROR_PATH_SEP}only-md-component${ERROR_PATH_SEP}only-md-component.code.pug`));
      expect(indexContent).toContain('Template Markdown');
      expect(indexContent).toContain('href="template/template.render.html"');
      expect(indexContent).toContain('&lt;div class=&quot;template-class&quot;&gt;Template code&lt;/div&gt;');
      expect(indexContent).toMatch(new RegExp(`Please provide a render file:(.+)${ERROR_PATH_SEP}src${ERROR_PATH_SEP}only-md-template${ERROR_PATH_SEP}only-md-template.render.pug`));
      expect(indexContent).toMatch(new RegExp(`Please provide a code file:(.+)${ERROR_PATH_SEP}src${ERROR_PATH_SEP}only-md-template${ERROR_PATH_SEP}only-md-template.code.pug`));
      expect(indexContent).toContain('href="lib/');
      expect(indexContent).toContain('href="documentation/');
      expect(subIndexContent).toContain('href="../lib/');
      expect(subIndexContent).toContain('href="../documentation/');
      expect(subIndexContent).toContain('src="../component/component.render.html"')
    });

    it('Should expose other resources', async () => {
      const exposedTikui = pathListOf('exposed-tikui');
      const expectExistsFile = expectExistingPath(exposedTikui.dist);
      await createTikui(exposedTikui.modules);

      buildTikui(exposedTikui);

      expectExistsFile('exposed/first.md');
      expectExistsFile('exposed/second.md');
      expectExistsFile('exposed/third.txt');
      expectExistsFile('exposedfile/onefile.txt');

      removeTikui(exposedTikui);
    });
  });

  describe('DifferentPath', () => {

    beforeEach(() => removeTikui(faketikuiDifferentPath));

    afterEach(() => removeTikui(faketikuiDifferentPath));

    it('Should genereate from and to a different place', async () => {
      const expectExistsFile = expectExistingPath(faketikuiDifferentPath.dist);
      await createTikui(faketikuiDifferentPath.modules);

      buildTikui(faketikuiDifferentPath);

      expectExistsFile('index.html');
      expectExistsFile('tikui.css');
      expectExistsFile('component/component.render.html');
    });
  });

  describe('Verbosity', () => {
    describe('Not verbose', () => {
      const spiedConsole = vi.spyOn(console, 'log');

      beforeEach(() => {
        spiedConsole.mockClear();
        removeTikui(faketikui);
      });

      afterEach(() => removeTikui(faketikui));

      it('should not show files', async () => {
        await createTikui(faketikui.modules);

        const out = buildTikui(faketikui);

        const stringOut = out.toString();
        expect(stringOut).not.toMatch(/.+ => .+/);
        expect(stringOut).toMatch(/Building on .+ directory/);
      });
    });

    describe('Is verbose', () => {
      const spiedConsole = vi.spyOn(console, 'log');

      beforeEach(() => {
        spiedConsole.mockClear();
        removeTikui(faketikuiVerbose);
      });

      afterEach(() => removeTikui(faketikuiVerbose));

      it('should show files', async () => {
        await createTikui(faketikuiVerbose.modules);

        const out = buildTikui(faketikuiVerbose);

        const stringOut = out.toString();
        expect(stringOut).toContain('index.html');
        expect(stringOut).toContain(`documentation${path.sep}style.css`);
        expect(stringOut).toMatch(/.+ => .+/);
        expect(stringOut).toMatch(/=> .+ using SCSS/);
        expect(stringOut).toMatch(/=> .+ using Pug/);
      });

    });
  });

  describe('TSX only', () => {
    const faketikuiTsx = pathListOf('faketikui-tsx');

    beforeEach(() => removeTikui(faketikuiTsx));

    afterEach(() => removeTikui(faketikuiTsx));

    it('should build the pages and the documentation', async () => {
      await createTikui(faketikuiTsx.modules);

      buildTikui(faketikuiTsx);

      const contentOf = stringContaining(faketikuiTsx.dist);
      const page = contentOf('sub/index.html');
      expect(page).toMatch(/^<!doctype html><html lang="en">/);
      expect(page).toContain('href="../tikui.css"');
      expect(page).toContain('src="../button/button.render.html"');
      expect(page).toContain('&lt;button class=&quot;button -primary&quot;&gt;Button&lt;/button&gt;');
      expect(contentOf('button/button.render.html')).toContain('<body><button class="button -primary">Button</button></body>');
      expect(existsSync(resolve(faketikuiTsx.dist, 'layout.tsx'))).toBeFalsy();
      expect(existsSync(resolve(faketikuiTsx.dist, 'layout.html'))).toBeFalsy();
    });
  });

  describe('TSX types', () => {
    const typecheck = (directory: string): string => {
      const { stdout } = spawnSync(process.execPath, [resolve(NODE_MODULES_PATH, 'typescript', 'bin', 'tsc'), '-p', resolve(import.meta.dirname, directory)]);
      return stdout.toString();
    };

    it('should accept a valid project', () => {
      expect(typecheck('faketikui-tsx')).toBe('');
    }, 30000);

    it('should report wrong props and attributes', () => {
      const errors = typecheck('faketikui-tsx-mistyped');

      expect(errors).toMatch(/index\.page\.tsx\(7,\d+\).+unknown/);
      expect(errors).toMatch(/index\.page\.tsx\(8,\d+\)/);
      expect(errors).toMatch(/index\.page\.tsx\(9,\d+\)[^]+'src' is missing/);
    }, 30000);
  });

  describe('Broken Pug', () => {
    const faketikuiBroken = pathListOf('faketikui-broken');

    beforeEach(() => removeTikui(faketikuiBroken));

    afterEach(() => removeTikui(faketikuiBroken));

    it('should fail when a Pug file does not compile', async () => {
      await createTikui(faketikuiBroken.modules);

      expect(() => buildTikui(faketikuiBroken)).toThrow(/Failing to copy file from .+index\.pug/);
    });
  });

  describe('Large Pug', () => {
    const faketikuiLarge = pathListOf('faketikui-large');
    const largeSrc = resolve(faketikuiLarge.path, 'src');
    const lines = Array.from({ length: 3000 }, (_, index) => `p Line ${index} of a Pug file larger than the read stream chunks`);

    beforeEach(() => {
      removeTikui(faketikuiLarge);
      fs.mkdirSync(largeSrc, { recursive: true });
      fs.writeFileSync(resolve(largeSrc, 'index.pug'), lines.join('\n'));
    });

    afterEach(() => {
      removeTikui(faketikuiLarge);
      rimrafSync(largeSrc);
    });

    it('should render a Pug file larger than 64 KB once', async () => {
      await createTikui(faketikuiLarge.modules);
      expect(fs.statSync(resolve(largeSrc, 'index.pug')).size).toBeGreaterThan(128 * 1024);

      buildTikui(faketikuiLarge);

      const html = stringContaining(faketikuiLarge.dist)('index.html');
      expect(html).toBe(lines.map((_, index) => `<p>Line ${index} of a Pug file larger than the read stream chunks</p>`).join(''));
    });
  });

  describe('Clear', () => {
    const COMMAND_CLEAR = 'node ../../../dist/tikui-core.js clear';
    const faketikuiServe = pathListOf('faketikui-serve');
    const defaultCache = resolve(faketikui.path, '.tikui-cache');

    const clearTikui = (pathList: TikuiPathList) => execSync(COMMAND_CLEAR, {
      cwd: pathList.path,
      env: {
        ...process.env,
        TIKUI_PATH: pathList.path,
      },
    });

    afterEach(() => rimrafSync(defaultCache));

    it('should remove the default cache directory', () => {
      fs.mkdirSync(resolve(defaultCache, 'sub'), { recursive: true });
      fs.writeFileSync(resolve(defaultCache, 'sub', 'removed.css'), 'p {}');

      clearTikui(faketikui);

      expect(existsSync(defaultCache)).toBeFalsy();
      expect(existsSync(resolve(faketikui.path, 'src'))).toBeTruthy();
    });

    it('should remove the configured cache directory', () => {
      fs.mkdirSync(faketikuiServe.cache, { recursive: true });
      fs.writeFileSync(resolve(faketikuiServe.cache, 'removed.css'), 'p {}');

      clearTikui(faketikuiServe);

      expect(existsSync(faketikuiServe.cache)).toBeFalsy();
    });

    it('should succeed when there is no cache', () => {
      expect(clearTikui(faketikui).toString()).toMatch(/Clearing .+\.tikui-cache directory/);
    });
  });

  describe('No theme', () => {
    beforeEach(() => removeTikui(faketikuiSelf));

    afterEach(() => removeTikui(faketikuiSelf));

    it('should use parts from module itself', async () => {
      await createTikui(faketikuiSelf.modules);
      const expectExistsFile = expectExistingPath(faketikuiSelf.dist);
      const stringContent = stringContaining(faketikuiSelf.dist);

      buildTikui(faketikuiSelf);

      expectExistsFile('index.html');
      expectExistsFile('tikui.css');

      const indexContent = stringContent('index.html');
      expect(indexContent).toMatch(/<div class="self-component--code">[^]*<div class="self-code">[^]*<div class="self-code--html" data-code-text="[^]*&quot;component-class&quot;&gt;Component code&lt;[^]*">[^]*component-class[^]*<\/div>/);
      expect(indexContent).toMatch(/<div class="self-component--code">[^]*<div class="self-code">[^]*<div class="self-code--pug" data-code-text="[^]*\.component-class Component code[^]*">[^]*\.component-class[^]*<\/div>/);
      expect(indexContent).toMatch(/<div class="self-component--markdown">[^]*<h2.*>Component Markdown<\/h2>[^]*<\/div>/);
      expect(indexContent).toMatch(/<div class="self-component--render">[^]*<iframe class="self-component-iframe.*"><\/iframe>/);

      expect(indexContent).toMatch(/<div class="self-template--code">[^]*<div class="self-code">[^]*<div class="self-code--html" data-code-text="[^]*&quot;template-class&quot;&gt;Template code&lt;[^]*">[^]*template-class[^]*<\/div>/);
      expect(indexContent).toMatch(/<div class="self-template--code">[^]*<div class="self-code">[^]*<div class="self-code--pug" data-code-text="[^]*\.template-class Template code[^]*">[^]*\.template-class[^]*<\/div>/);
      expect(indexContent).toMatch(/<div class="self-template--markdown">[^]*<h2.*>Template Markdown<\/h2>[^]*<\/div>/);
      expect(indexContent).toMatch(/<div class="self-template--render">[^]*<a class="self-button".*>Show<\/a>/);
    });
  });

  describe.skipIf(process.platform === 'win32')('Serve', () => {
    let tikui: ChildProcess | undefined;

    beforeEach(() => removeTikui(faketikuiServe));

    afterEach(() => {
      if (tikui) {
        stopTikui(tikui);
      }
      removeTikui(faketikuiServe);
    });

    it('should compile styles importing from node_modules while folders are created and renamed in node_modules', async () => {
      await createTikui(faketikuiServe.modules);
      const externalStyle = resolve(faketikuiServe.modules, 'external-style');
      fs.mkdirSync(externalStyle, { recursive: true });
      fs.writeFileSync(resolve(externalStyle, '_external.scss'), '.external { color: #59c; }\n');
      const compiledStyle = resolve(faketikuiServe.cache, 'tikui.css');
      const stopChurn = churnFoldersIn(resolve(faketikuiServe.modules, '.churn'));

      try {
        tikui = serveTikui(faketikuiServe);

        await vi.waitFor(() => expect(existsSync(compiledStyle)).toBeTruthy(), { timeout: 20000, interval: 200 });
      } finally {
        stopChurn();
      }
      expect(fs.readFileSync(compiledStyle).toString()).toContain('.external');
    }, 30000);
  });

  describe('Port already in use', () => {
    const run = async (command: string): Promise<{ code: number | null; output: string }> => {
      const tikui = spawn('node', ['../../../dist/tikui-core.js', command], {
        cwd: faketikuiServe.path,
        detached: process.platform !== 'win32',
        env: { ...process.env, TIKUI_PATH: faketikuiServe.path },
      });
      onTestFinished(() => stopTikui(tikui));
      const chunks: string[] = [];
      tikui.stdout.on('data', (chunk) => chunks.push(String(chunk)));
      tikui.stderr.on('data', (chunk) => chunks.push(String(chunk)));
      const [code] = await once(tikui, 'close');

      return { code, output: chunks.join('') };
    };

    const holding = async <Output>(port: number, action: () => Promise<Output>): Promise<Output> => {
      const holder = createServer().listen(port);
      await once(holder, 'listening');
      try {
        return await action();
      } finally {
        holder.close();
      }
    };

    beforeEach(() => removeTikui(faketikuiServe));

    afterEach(() => removeTikui(faketikuiServe));

    it.each([
      { command: 'preview', setting: 'port', port: 3205 },
      { command: 'serve', setting: 'port', port: 3205 },
      { command: 'serve', setting: 'reloadPort', port: 3206 },
    ])('should stop $command with an error when $setting is already in use', async ({ command, setting, port }) => {
      await createTikui(faketikuiServe.modules);

      const { code, output } = await holding(port, () => run(command));

      expect(code).toBe(1);
      expect(output).toContain(`Port ${port} is already in use: free it or change "${setting}" in tikuiconfig.json`);
      expect(output).not.toContain('Styles are available');
    }, 30000);
  });
});
