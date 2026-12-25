import { describe, it, expect } from 'vitest';
import { CodeLanguages } from '#core/tikui/domain/CodeLanguages';

const namesOf = (languages: CodeLanguages): string[] => languages.map((language) => language);

describe('CodeLanguages', () => {
  it('should have every available language', () => {
    expect(namesOf(CodeLanguages.all())).toEqual(['html', 'pug']);
  });

  it('should keep the chosen languages in their order', () => {
    expect(namesOf(CodeLanguages.of(['pug', 'html']).orThrow())).toEqual(['pug', 'html']);
    expect(namesOf(CodeLanguages.of(['html']).orThrow())).toEqual(['html']);
  });

  it('should fail on unknown languages', () => {
    expect(() => CodeLanguages.of(['html', 'tsx', 'toString']).orThrow())
      .toThrow('Unknown codeLanguages: tsx, toString. Available languages: html, pug.');
  });
});
