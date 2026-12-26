import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import type { ComponentType } from 'preact';
import type { TsxRuntime } from './TsxRuntime';

export const HELPERS_MODULE = '@tikui/core/tsx';

export type HelpersModule = typeof import('../../exposed/Tsx');

export interface TsxModuleOptions {
  file: string;
  helpers: HelpersModule;
  bundledPackages: Record<string, string>;
}

const bundle = ({ esbuild }: TsxRuntime, file: string, alias: Record<string, string>): string => esbuild.buildSync({
  stdin: {
    contents: `export { default } from ${JSON.stringify(file)};`,
    resolveDir: path.dirname(file),
  },
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  packages: 'external',
  alias,
  jsx: 'automatic',
  jsxImportSource: 'preact',
  logLevel: 'silent',
}).outputFiles[0].text;

export const loadComponent = (runtime: TsxRuntime, { file, helpers, bundledPackages }: TsxModuleOptions): ComponentType => {
  const require = createRequire(file);
  const module = { exports: {} as { default: ComponentType } };

  vm.compileFunction(bundle(runtime, file, bundledPackages), ['module', 'exports', 'require'], { filename: file })(
    module,
    module.exports,
    (name: string) => name === HELPERS_MODULE ? helpers : require(name),
  );

  return module.exports.default;
};
