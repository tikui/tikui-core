import path from 'node:path';
import picomatch from 'picomatch';
import { toPosixPath } from '#generic/file/PathUtil';

export class IgnoredSources {
  readonly #src: string;
  readonly #matches: (source: string) => boolean;

  constructor(src: string, globs: string[]) {
    this.#src = src;
    this.#matches = picomatch(globs, { dot: true });
  }

  static of(src: string, globs: string[]): IgnoredSources {
    return new IgnoredSources(src, globs);
  }

  static none(): IgnoredSources {
    return new IgnoredSources('', []);
  }

  includes(file: string): boolean {
    return this.#matches(toPosixPath(path.relative(this.#src, path.resolve(this.#src, file))));
  }
}
