import escapeHtml from 'escape-html';
import { htmlToPug } from '@johnsoncodehk/html2pug';

interface CodeExampleProperties {
  html: string;
  pug: string;
}

export class CodeExample {
  readonly #html: string;
  readonly #pug: string;

  constructor({ html, pug }: CodeExampleProperties) {
    this.#html = html;
    this.#pug = pug;
  }

  static of(properties: CodeExampleProperties): CodeExample {
    return new CodeExample(properties);
  }

  static fromHtml(html: string): CodeExample {
    return CodeExample.of({ html, pug: htmlToPug(html) });
  }

  get html(): string {
    return this.#html;
  }

  get pug(): string {
    return this.#pug;
  }

  get escapedHtml(): string {
    return escapeHtml(this.#html).trim();
  }

  get escapedPug(): string {
    return escapeHtml(this.#pug).trim();
  }
}
