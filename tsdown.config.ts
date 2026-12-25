import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: {
    'tikui-core': 'src/core/tikui/primary/cli/TikuiCli.ts',
    'express': 'src/core/tikui/primary/launcher/ServeLauncher.ts',
    'preview': 'src/core/tikui/primary/launcher/PreviewLauncher.ts',
    'assets-build': 'src/core/tikui/primary/launcher/AssetsBuildLauncher.ts',
    'pages-build': 'src/core/tikui/primary/launcher/PagesBuildLauncher.ts',
  },
  format: 'esm',
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  outExtensions: () => ({ js: '.js' }),
  sourcemap: true,
});
