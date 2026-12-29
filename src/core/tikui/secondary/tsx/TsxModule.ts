import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import type { ComponentType } from 'preact';
import { Optional } from '#generic/functional/Optional';
import type { TsxHelpers } from './TsxHelpers';
import type { TsxRuntime } from './TsxRuntime';

const HELPERS_MODULE = '@tikui/core/tsx';
const JSX_DEV_MODULE = 'preact/jsx-dev-runtime';

export type HelpersModule = typeof import('../../exposed/Tsx');

export interface TsxModuleOptions {
  file: string;
  helpers: TsxHelpers;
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
  jsxDev: true,
  jsxImportSource: 'preact',
  logLevel: 'silent',
}).outputFiles[0].text;

export const loadComponent = (runtime: TsxRuntime, { file, helpers, bundledPackages }: TsxModuleOptions): ComponentType => {
  const require = createRequire(file);
  const provided = new Map<string, unknown>([
    [HELPERS_MODULE, helpers.module],
    [JSX_DEV_MODULE, helpers.jsxDev],
  ]);
  const module = { exports: {} as { default: ComponentType } };

  vm.compileFunction(bundle(runtime, file, bundledPackages), ['module', 'exports', 'require'], { filename: file })(
    module,
    module.exports,
    (name: string) => Optional.ofUndefinable(provided.get(name)).orElseGet(() => require(name)),
  );

  return module.exports.default;
};
