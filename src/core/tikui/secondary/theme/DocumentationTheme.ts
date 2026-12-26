import path from 'node:path';
import { createRequire } from 'node:module';
import type { TikuiConfig } from '../../domain/TikuiConfig';

const require = createRequire(import.meta.url);

const packageOf = (documentation: string): string => `tikuidoc-${documentation}`;

const packagePath = (name: string): string => path.dirname(require.resolve(`${name}/package.json`));

export const themePath = (config: TikuiConfig): string => config.documentation
  .map(packageOf)
  .map(packagePath)
  .orElse(config.project);

export const themePackages = (config: TikuiConfig): Record<string, string> => config.documentation
  .map(packageOf)
  .map((name): Record<string, string> => ({ [name]: packagePath(name) }))
  .orElse({});
