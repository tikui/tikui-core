import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { TikuiConfig } from '#core/tikui/domain/TikuiConfig';
import { themePackages, themePath } from '#core/tikui/secondary/theme/DocumentationTheme';

const project = path.resolve('project');

describe('DocumentationTheme', () => {
  it('should be the project without documentation', () => {
    expect(themePath(TikuiConfig.of({ project }))).toBe(project);
  });

  it('should be the installed documentation package', () => {
    expect(themePath(TikuiConfig.of({ project, documentation: 'tikui' }))).toBe(path.resolve('node_modules', 'tikuidoc-tikui'));
  });

  it('should fail when the documentation is not installed', () => {
    expect(() => themePath(TikuiConfig.of({ project, documentation: 'missing' }))).toThrow('tikuidoc-missing');
  });

  it('should give the package of the installed documentation', () => {
    expect(themePackages(TikuiConfig.of({ project }))).toEqual({});
    expect(themePackages(TikuiConfig.of({ project, documentation: 'tikui' }))).toEqual({ 'tikuidoc-tikui': path.resolve('node_modules', 'tikuidoc-tikui') });
  });
});
