import path from 'node:path';
import { createRequire } from 'node:module';
import type { TikuiConfig } from '../../domain/TikuiConfig';

const require = createRequire(import.meta.url);

export const themePath = (config: TikuiConfig): string => config.documentation
  .map((documentation) => path.dirname(require.resolve(`tikuidoc-${documentation}/package.json`)))
  .orElse(config.project);
