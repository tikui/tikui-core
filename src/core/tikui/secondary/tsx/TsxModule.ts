import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import type { ComponentType, VNode } from 'preact';
import { Optional } from '#generic/functional/Optional';
import { Result } from '#generic/functional/Result';
import { withoutEventHandlers } from './EventHandlers';
import { SourceMappedStack } from './SourceMappedStack';
import type { TsxHelpers } from './TsxHelpers';
import type { TsxRuntime } from './TsxRuntime';

const HELPERS_MODULE = '@tikui/core/tsx';
const JSX_DEV_MODULE = 'preact/jsx-dev-runtime';

export type HelpersModule = typeof import('../../exposed/Tsx');

export interface TsxModuleOptions {
  src: string;
  file: string;
  helpers: TsxHelpers;
  bundledPackages: Record<string, string>;
}

interface Bundle {
  file: string;
  code: string;
  sourceMap: string;
}

const bundle = ({ esbuild }: TsxRuntime, file: string, alias: Record<string, string>): Bundle => {
  const outfile = `${file}.bundle.js`;
  const { outputFiles } = esbuild.buildSync({
    stdin: {
      contents: `export { default } from ${JSON.stringify(file)};`,
      resolveDir: path.dirname(file),
    },
    outfile,
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    packages: 'external',
    alias,
    jsx: 'automatic',
    jsxDev: true,
    jsxImportSource: 'preact',
    sourcemap: 'external',
    sourcesContent: false,
    logLevel: 'silent',
  });
  const textOf = (output: string): string => outputFiles
    .filter((file) => file.path.endsWith(output))
    .map(({ text }) => text)
    .join('');

  return { file: outfile, code: textOf('.js'), sourceMap: textOf('.map') };
};

const loadComponent = (runtime: TsxRuntime, { file, helpers }: TsxModuleOptions, bundled: Bundle): ComponentType => {
  const require = createRequire(file);
  const provided = new Map<string, unknown>([
    [HELPERS_MODULE, helpers.module],
    [JSX_DEV_MODULE, helpers.jsxDev],
  ]);
  const module = { exports: {} as { default: ComponentType } };

  vm.compileFunction(bundled.code, ['module', 'exports', 'require'], { filename: bundled.file })(
    module,
    module.exports,
    (name: string) => Optional.ofUndefinable(provided.get(name)).orElseGet(() => runtime.packageOf(name).orElseGet(() => require(name))),
  );

  return module.exports.default;
};

export const renderModule = (runtime: TsxRuntime, options: TsxModuleOptions, render: (component: VNode) => string): string => {
  const bundled = bundle(runtime, options.file, options.bundledPackages);
  const stack = SourceMappedStack.of({ src: options.src, bundle: bundled.file, sourceMap: bundled.sourceMap });

  return Result.attempt(() => withoutEventHandlers(runtime.preact.options, () => render(runtime.preact.h(loadComponent(runtime, options, bundled), null))))
    .mapError((error) => stack.restore(error))
    .orThrow();
};
