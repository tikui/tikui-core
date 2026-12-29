import fs from 'node:fs';
import path from 'node:path';
import { Result } from '#generic/functional/Result';

export interface DocumentationFileOptions {
  src: string;
  from: string;
  written: string;
}

export class DocumentationFile {
  readonly #src: string;
  readonly #from: string;
  readonly #written: string;

  constructor({ src, from, written }: DocumentationFileOptions) {
    this.#src = src;
    this.#from = from;
    this.#written = written;
  }

  static of(options: DocumentationFileOptions): DocumentationFile {
    return new DocumentationFile(options);
  }

  get filename(): string {
    return path.join(this.#directory(), this.#written);
  }

  read(): Result<Error, string> {
    return Result.attempt(() => fs.readFileSync(this.filename, 'utf-8')).fold({
      error: (cause) => Result.error(new Error(`Can not read the documentation "${this.#written}", resolved to ${this.filename}: ${cause.message}`, { cause })),
      success: (markdown) => Result.success(markdown),
    });
  }

  #directory(): string {
    if (this.#written.startsWith('/')) {
      return this.#src;
    }

    return path.dirname(this.#from);
  }
}
