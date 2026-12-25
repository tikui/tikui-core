import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    'tikui-core': 'src/core/tikui/primary/cli/TikuiCli.ts',
    'express': 'src/core/tikui/primary/serve/Serve.ts',
    'preview': 'src/core/tikui/primary/preview/Preview.ts',
    'assets-build': 'src/core/tikui/primary/build/AssetsBuild.ts',
    'pages-build': 'src/core/tikui/primary/build/PagesBuild.ts',
  },
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  outExtensions: () => ({ js: '.js' }),
  sourcemap: true,
});
