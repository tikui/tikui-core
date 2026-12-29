import fs from 'node:fs';
import path from 'node:path';

export class BundledFile {
  readonly #src: string;
  readonly #bundled: string;

  constructor(src: string, bundled: string) {
    this.#src = src;
    this.#bundled = path.resolve(bundled);
  }

  static of(src: string, bundled: string): BundledFile {
    return new BundledFile(src, bundled);
  }

  get filename(): string {
    const inSources = path.relative(fs.realpathSync(this.#src), this.#bundled);

    if (inSources.startsWith('..') || path.isAbsolute(inSources)) {
      return this.#bundled;
    }

    return path.join(this.#src, inSources);
  }
}
