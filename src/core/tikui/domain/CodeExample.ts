import escapeHtml from 'escape-html';
import type { CodeLanguage, CodeLanguages } from './CodeLanguages';
import type { HtmlToPug } from './HtmlToPug';

type CodeExampleProperties = Record<CodeLanguage, string>;

export interface CodeBlock {
  language: CodeLanguage;
  code: string;
  raw: string;
}

const escapeCode = (raw: string): string => escapeHtml(raw).trim();

export class CodeExample {
  readonly #raw: CodeExampleProperties;

  constructor({ html, pug }: CodeExampleProperties) {
    this.#raw = { html, pug };
  }

  static of(properties: CodeExampleProperties): CodeExample {
    return new CodeExample(properties);
  }

  static fromHtml(html: string, htmlToPug: HtmlToPug): CodeExample {
    return CodeExample.of({ html, pug: htmlToPug(html) });
  }

  get html(): string {
    return this.#raw.html;
  }

  get pug(): string {
    return this.#raw.pug;
  }

  get escapedHtml(): string {
    return escapeCode(this.html);
  }

  get escapedPug(): string {
    return escapeCode(this.pug);
  }

  blocks(languages: CodeLanguages): CodeBlock[] {
    return languages.map((language) => ({
      language,
      code: escapeCode(this.#raw[language]),
      raw: this.#raw[language],
    }));
  }
}
