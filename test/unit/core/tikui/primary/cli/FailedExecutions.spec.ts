import { describe, expect, it } from 'vitest';
import { FailedExecutions } from '#core/tikui/primary/cli/FailedExecutions';

const execution = (name: string, exitCode: string | number, killed = false) => ({ command: { name }, exitCode, killed });

describe('Failed executions', () => {
  describe('Exit code', () => {
    it('should be 1 when a process is ended by a signal', () => {
      const failures = FailedExecutions.of([execution('scss', 'SIGKILL'), execution('pages', 0)]);

      expect(failures.exitCode()).toBe(1);
    });

    it('should be the first code above 0', () => {
      const failures = FailedExecutions.of([execution('other', 0), execution('scss', 'SIGKILL'), execution('pages', 65), execution('last', 2)]);

      expect(failures.exitCode()).toBe(65);
    });
  });

  describe('Description', () => {
    it('should name the signal', () => {
      expect(FailedExecutions.of([execution('scss', 'SIGKILL')]).describe()).toBe('scss exited with code SIGKILL');
    });

    it('should join the failures', () => {
      const failures = FailedExecutions.of([execution('scss', 65), execution('pages', 1)]);

      expect(failures.describe()).toBe('scss exited with code 65, pages exited with code 1');
    });

    it('should ignore the processes stopped because of another failure', () => {
      const failures = FailedExecutions.of([execution('express', 1), execution('scss', 'SIGTERM', true)]);

      expect(failures.describe()).toBe('express exited with code 1');
    });

    it('should ignore the successful executions', () => {
      const failures = FailedExecutions.of([execution('scss', 'SIGKILL'), execution('pages', 0)]);

      expect(failures.describe()).toBe('scss exited with code SIGKILL');
    });

    it('should name the signal when all the processes were stopped', () => {
      const failures = FailedExecutions.of([execution('scss', 'SIGTERM', true), execution('pages', 'SIGTERM', true)]);

      expect(failures.describe()).toBe('scss exited with code SIGTERM, pages exited with code SIGTERM');
    });
  });
});
