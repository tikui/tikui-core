import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { IgnoredSources } from '#core/tikui/domain/IgnoredSources';

const src = path.resolve('project', 'src');

describe('IgnoredSources', () => {
  it('should not have any file without glob', () => {
    expect(IgnoredSources.of(src, []).includes('tsconfig.json')).toBe(false);
  });

  it('should have the files matching one of the globs', () => {
    const ignored = IgnoredSources.of(src, ['**/tsconfig.json', 'shared/**']);

    expect(ignored.includes('tsconfig.json')).toBe(true);
    expect(ignored.includes('sub/tsconfig.json')).toBe(true);
    expect(ignored.includes('shared/deep/helper.ts')).toBe(true);
    expect(ignored.includes('shared/.hidden')).toBe(true);
    expect(ignored.includes('sub/shared/helper.ts')).toBe(false);
    expect(ignored.includes('index.pug')).toBe(false);
  });

  it('should have absolute files of the sources', () => {
    const ignored = IgnoredSources.of(src, ['shared/**']);

    expect(ignored.includes(path.resolve(src, 'shared', 'helper.ts'))).toBe(true);
    expect(ignored.includes(path.resolve('project', 'shared', 'helper.ts'))).toBe(false);
  });
});
