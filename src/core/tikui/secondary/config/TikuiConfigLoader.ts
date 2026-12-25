import fs from 'node:fs';
import path from 'node:path';
import { TikuiConfig } from '../../domain/TikuiConfig';

export const loadTikuiConfig = (project: string): TikuiConfig => TikuiConfig.of({
  ...JSON.parse(fs.readFileSync(path.resolve(project, 'tikuiconfig.json'), 'utf-8')),
  project,
});

export const currentTikuiConfig = (): TikuiConfig => loadTikuiConfig(process.env.TIKUI_PATH || process.cwd());
