import { utimes } from 'node:fs/promises';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { copy } from '#generic/file/Copy';
import { temporaryProject } from '../../TikuiFixture';

vi.mock('node:fs/promises', async (importOriginal) => ({
  ...await importOriginal<typeof import('node:fs/promises')>(),
  utimes: vi.fn(() => Promise.reject(new Error('Not permitted'))),
}));

describe('copy times', () => {
  it('should copy files even when their times can not be kept', async () => {
    const project = temporaryProject({ 'src/file.txt': 'content' });

    await copy(path.resolve(project, 'src'), path.resolve(project, 'dest'));

    expect(utimes).toHaveBeenCalledOnce();
    expect(fs.readFileSync(path.resolve(project, 'dest', 'file.txt'), 'utf-8')).toBe('content');
  });
});
