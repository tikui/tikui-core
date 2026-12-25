import { describe, it, expect, vi } from 'vitest';
import { Optional } from '#generic/functional/Optional';

describe('Optional', () => {
  it('should be only be empty for undefined when built from an undefinable value', () => {
    expect(Optional.ofUndefinable('value').orElse('')).toBe('value');
    expect(Optional.ofUndefinable(undefined).isEmpty()).toBe(true);
    expect(Optional.ofUndefinable(null).isPresent()).toBe(true);
  });

  describe('Empty', () => {
    const empty = Optional.empty<string>();

    it('should be empty', () => {
      expect(empty.isEmpty()).toBe(true);
      expect(empty.isPresent()).toBe(false);
    });

    it('should stay empty when mapped or filtered', () => {
      expect(empty.map((value) => value.length).isEmpty()).toBe(true);
      expect(empty.flatMap((value) => Optional.of(value.length)).isEmpty()).toBe(true);
      expect(empty.filter(() => true).isEmpty()).toBe(true);
    });

    it('should give the fallback', () => {
      expect(empty.orElse('fallback')).toBe('fallback');
      expect(empty.orElseGet(() => 'factory')).toBe('factory');
    });

    it('should only call the absent consumer', () => {
      const present = vi.fn();
      const absent = vi.fn();

      empty.ifPresent(present);
      empty.ifAbsent(absent);

      expect(present).not.toHaveBeenCalled();
      expect(absent).toHaveBeenCalledOnce();
    });
  });

  describe('Valuated', () => {
    const valuated = Optional.of('value');

    it('should be present', () => {
      expect(valuated.isPresent()).toBe(true);
      expect(valuated.isEmpty()).toBe(false);
    });

    it('should map its value', () => {
      expect(valuated.map((value) => value.length).orElse(0)).toBe(5);
      expect(valuated.flatMap((value) => Optional.of(value.toUpperCase())).orElse('')).toBe('VALUE');
      expect(valuated.flatMap(() => Optional.empty()).isEmpty()).toBe(true);
    });

    it('should be filtered', () => {
      expect(valuated.filter((value) => value === 'value').orElse('other')).toBe('value');
      expect(valuated.filter((value) => value === 'other').isEmpty()).toBe(true);
    });

    it('should give its value instead of the fallback', () => {
      expect(valuated.orElse('fallback')).toBe('value');
      expect(valuated.orElseGet(() => 'factory')).toBe('value');
    });

    it('should only call the present consumer', () => {
      const present = vi.fn();
      const absent = vi.fn();

      valuated.ifPresent(present);
      valuated.ifAbsent(absent);

      expect(present).toHaveBeenCalledWith('value');
      expect(absent).not.toHaveBeenCalled();
    });
  });
});
