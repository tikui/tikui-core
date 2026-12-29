import { createRequire } from 'node:module';
import path from 'node:path';
import { Optional } from '#generic/functional/Optional';

export interface TsxRuntime {
  esbuild: typeof import('esbuild');
  preact: typeof import('preact');
  jsxDev: typeof import('preact/jsx-dev-runtime');
  render: typeof import('preact-render-to-string').render;
  renderPretty: typeof import('preact-render-to-string/jsx').render;
  packageOf: (name: string) => Optional<unknown>;
}

const PREACT_PACKAGES = ['preact', 'preact-render-to-string'];
const PACKAGES = ['esbuild', ...PREACT_PACKAGES];

const isPreact = (requested: string): boolean => PREACT_PACKAGES.some((name) => requested === name || requested.startsWith(`${name}/`));

export const tsxRuntime = (project: string): TsxRuntime => {
  const require = createRequire(path.resolve(project, 'package.json'));
  const isMissing = (name: string): boolean => {
    try {
      require.resolve(name);
      return false;
    } catch {
      return true;
    }
  };
  const missing = PACKAGES.filter(isMissing);

  if (missing.length > 0) {
    throw new Error(`TSX pages need missing packages: ${missing.join(', ')}. Install them with: npm install --save-dev ${PACKAGES.join(' ')}`);
  }

  return {
    esbuild: require('esbuild'),
    preact: require('preact'),
    jsxDev: require('preact/jsx-dev-runtime'),
    render: require('preact-render-to-string').render,
    renderPretty: require('preact-render-to-string/jsx').render,
    packageOf: (name) => Optional.of(name)
      .filter(isPreact)
      .map((requested) => require(requested)),
  };
};
