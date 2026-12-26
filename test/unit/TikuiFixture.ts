import fs from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { onTestFinished } from 'vitest';
import { TikuiConfig, type TikuiConfigProperties } from '#core/tikui/domain/TikuiConfig';
import { provideTikui } from '#core/tikui/TikuiProvider';

export const fakeTikuiConfig = (): TikuiConfig => TikuiConfig.of({ project: path.resolve('test', 'component', 'faketikui'), documentation: 'tikui' });

export const provideProject = (project: string, properties: Partial<TikuiConfigProperties> = {}): void => provideTikui(TikuiConfig.of({ project, ...properties }));

export const temporaryProject = (files: Record<string, string> = {}): string => {
  const project = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'tikui-project-')));
  onTestFinished(() => fs.rmSync(project, { recursive: true, force: true }));
  Object.entries(files).forEach(([name, content]) => {
    const file = path.join(project, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  });
  return project;
};

export const temporaryTsxProject = (files: Record<string, string> = {}): string => {
  const project = temporaryProject(files);
  fs.symlinkSync(path.resolve('node_modules'), path.join(project, 'node_modules'), 'junction');
  return project;
};

export const freePort = async (): Promise<number> => {
  const server = createServer().listen(0);
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, 'close');
  return port;
};

export const busyPort = async (): Promise<number> => {
  const server = createServer().listen(0);
  onTestFinished(() => {
    server.close();
  });
  await once(server, 'listening');
  return (server.address() as AddressInfo).port;
};
