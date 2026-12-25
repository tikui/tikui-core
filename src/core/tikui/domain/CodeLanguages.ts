import { Result } from '#generic/functional/Result';

const AVAILABLE_LANGUAGES = ['html', 'pug'] as const;

export type CodeLanguage = typeof AVAILABLE_LANGUAGES[number];

const isAvailable = (name: string): name is CodeLanguage => AVAILABLE_LANGUAGES.some((language) => language === name);

export class CodeLanguages {
  readonly #languages: readonly CodeLanguage[];

  constructor(languages: readonly CodeLanguage[]) {
    this.#languages = [...languages];
  }

  static all(): CodeLanguages {
    return new CodeLanguages(AVAILABLE_LANGUAGES);
  }

  static of(names: string[]): Result<Error, CodeLanguages> {
    const unknown = names.filter((name) => !isAvailable(name));

    return unknown.length === 0
      ? Result.success(new CodeLanguages(names.filter(isAvailable)))
      : Result.error(new Error(`Unknown codeLanguages: ${unknown.join(', ')}. Available languages: ${AVAILABLE_LANGUAGES.join(', ')}.`));
  }

  map<To>(transform: (language: CodeLanguage) => To): To[] {
    return this.#languages.map((language) => transform(language));
  }
}
