import { describe, it, expect } from 'vitest';
import { Result } from '#generic/functional/Result';

const folded = {
  error: (error: Error) => `error: ${error.message}`,
  success: (value: number) => `success: ${value}`,
};

describe('Result', () => {
  describe('Success', () => {
    const success = Result.success<Error, number>(2);

    it('should be a success', () => {
      expect(success.isSuccess()).toBe(true);
      expect(success.isError()).toBe(false);
    });

    it('should fold to success', () => {
      expect(success.fold(folded)).toBe('success: 2');
    });

    it('should map its value', () => {
      expect(success.map((value) => value * 3).orThrow()).toBe(6);
      expect(success.flatMap((value) => Result.success(value + 1)).orThrow()).toBe(3);
      expect(success.flatMap(() => Result.error<Error, number>(new Error('flat'))).fold(folded)).toBe('error: flat');
    });

    it('should keep its value when its error is mapped', () => {
      expect(success.mapError(({ message }) => new Error(`mapped ${message}`)).fold(folded)).toBe('success: 2');
    });
  });

  describe('Error', () => {
    const failure = Result.error<Error, number>(new Error('broken'));

    it('should be an error', () => {
      expect(failure.isError()).toBe(true);
      expect(failure.isSuccess()).toBe(false);
    });

    it('should fold to error', () => {
      expect(failure.fold(folded)).toBe('error: broken');
    });

    it('should keep its error when mapped', () => {
      expect(failure.map((value) => value * 3).fold(folded)).toBe('error: broken');
      expect(failure.flatMap((value) => Result.success(value)).fold(folded)).toBe('error: broken');
    });

    it('should map its error', () => {
      expect(failure.mapError(({ message }) => new Error(`mapped ${message}`)).fold(folded)).toBe('error: mapped broken');
    });

    it('should throw its error', () => {
      expect(() => failure.orThrow()).toThrow('broken');
    });
  });

  describe('Attempt', () => {
    it('should succeed with the returned value', () => {
      expect(Result.attempt(() => 2).orThrow()).toBe(2);
    });

    it('should fail with the thrown error', () => {
      expect(Result.attempt(() => {
        throw new Error('thrown');
      }).fold(folded)).toBe('error: thrown');
    });

    it('should turn a thrown value into an error', () => {
      expect(Result.attempt(() => {
        throw 'text';
      }).fold(folded)).toBe('error: text');
    });
  });
});
