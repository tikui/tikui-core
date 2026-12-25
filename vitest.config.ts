import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      include: ['src/**/*.{js,ts}'],
      exclude: ['src/**/*.d.ts', 'src/core/tikui/primary/cli/TikuiCli.ts', 'src/core/tikui/primary/launcher/*.ts'],
      reporter: ['html', 'json-summary', 'text-summary', 'lcov', 'clover'],
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
