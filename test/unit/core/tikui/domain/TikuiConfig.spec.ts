import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { TikuiConfig } from '#core/tikui/domain/TikuiConfig';

const project = path.resolve('project');

describe('TikuiConfig', () => {
  it('should have defaults', () => {
    const config = TikuiConfig.of({ project });

    expect(config.project).toBe(project);
    expect(config.documentation.isEmpty()).toBe(true);
    expect(config.src).toBe(path.resolve(project, 'src'));
    expect(config.dist).toBe(path.resolve(project, 'dist'));
    expect(config.cache).toBe(path.resolve(project, '.tikui-cache'));
    expect(config.nodeModules).toBe(path.resolve(project, 'node_modules'));
    expect(config.port).toBe(3000);
    expect(config.reloadPort).toBe(3030);
    expect(config.exposedResources).toEqual([]);
    expect(config.verbose).toBe(false);
    expect(config.codeLanguages.map((language) => language)).toEqual(['html', 'pug']);
    expect(config.ignored.includes('tsconfig.json')).toBe(false);
  });

  it('should be configurable', () => {
    const config = TikuiConfig.of({
      project,
      documentation: 'tikui',
      src: 'sources',
      dist: 'target',
      cache: 'cache',
      port: 3205,
      reloadPort: 3206,
      expose: { 'exposition/assets': 'exposed' },
      verbose: true,
      codeLanguages: ['html'],
      ignore: ['**/tsconfig.json'],
    });

    expect(config.documentation.orElse('')).toBe('tikui');
    expect(config.src).toBe(path.resolve(project, 'sources'));
    expect(config.dist).toBe(path.resolve(project, 'target'));
    expect(config.cache).toBe(path.resolve(project, 'cache'));
    expect(config.port).toBe(3205);
    expect(config.reloadPort).toBe(3206);
    expect(config.exposedResources).toEqual([{ from: path.resolve(project, 'exposition', 'assets'), to: 'exposed', type: 'copy' }]);
    expect(config.verbose).toBe(true);
    expect(config.codeLanguages.map((language) => language)).toEqual(['html']);
    expect(config.ignored.includes(path.resolve(project, 'sources', 'tsconfig.json'))).toBe(true);
  });

  it('should fail on an unknown code language', () => {
    expect(() => TikuiConfig.of({ project, codeLanguages: ['tsx'] })).toThrow('Unknown codeLanguages: tsx. Available languages: html, pug.');
  });

  it('should resolve a relative project', () => {
    expect(TikuiConfig.of({ project: 'project' }).project).toBe(project);
  });
});
