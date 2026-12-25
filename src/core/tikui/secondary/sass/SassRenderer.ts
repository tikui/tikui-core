import * as sass from 'sass';
import type { TikuiConfig } from '../../domain/TikuiConfig';

export const sassRenderer = (config: TikuiConfig) => (file: string): string => sass.compile(file, { loadPaths: [config.nodeModules] }).css;
