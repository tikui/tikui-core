import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import path from 'node:path';
import { currentTikuiConfig, loadTikuiConfig } from '#core/tikui/secondary/config/TikuiConfigLoader';
import { temporaryProject } from '../../../../TikuiFixture';

describe('TikuiConfigLoader', () => {
  let project: string;

  beforeEach(() => {
    project = temporaryProject({ 'tikuiconfig.json': '{"src": "sources", "port": 3205}' });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('should read the configuration of a project', () => {
    const config = loadTikuiConfig(project);

    expect(config.project).toBe(project);
    expect(config.src).toBe(path.resolve(project, 'sources'));
    expect(config.port).toBe(3205);
  });

  it('should fail without configuration file', () => {
    expect(() => loadTikuiConfig(path.resolve(project, 'missing'))).toThrow('tikuiconfig.json');
  });

  it('should read the project of the environment', () => {
    vi.stubEnv('TIKUI_PATH', project);

    expect(currentTikuiConfig().project).toBe(project);
  });

  it('should read the current directory by default', () => {
    vi.stubEnv('TIKUI_PATH', undefined);
    vi.spyOn(process, 'cwd').mockReturnValue(project);

    expect(currentTikuiConfig().project).toBe(project);
  });
});
