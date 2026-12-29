import { SourceMap, type SourceMapping } from 'node:module';
import path from 'node:path';
import { Optional } from '#generic/functional/Optional';
import { Result } from '#generic/functional/Result';
import { BundledFile } from './BundledFile';

export interface SourceMappedStackOptions {
  src: string;
  bundle: string;
  sourceMap: string;
}

const POSITION = /^(\d+):(\d+)/;

const isMapped = (entry: SourceMapping | {}): entry is SourceMapping => 'originalSource' in entry;

const decoded = (source: string): string => Result.attempt(() => decodeURIComponent(source)).fold({
  error: () => source,
  success: (file) => file,
});

const causesOf = (error: Error, known: Error[] = []): Error[] => {
  if (known.includes(error)) {
    return known;
  }

  const errors = [...known, error];

  if (error.cause instanceof Error) {
    return causesOf(error.cause, errors);
  }

  return errors;
};

export class SourceMappedStack {
  readonly #src: string;
  readonly #bundle: string;
  readonly #sourceMap: string;

  constructor({ src, bundle, sourceMap }: SourceMappedStackOptions) {
    this.#src = src;
    this.#bundle = bundle;
    this.#sourceMap = sourceMap;
  }

  static of(options: SourceMappedStackOptions): SourceMappedStack {
    return new SourceMappedStack(options);
  }

  restore(error: Error): Error {
    const sourceMap = new SourceMap(JSON.parse(this.#sourceMap));

    causesOf(error).forEach((failure) => Optional.ofUndefinable(failure.stack).ifPresent((stack) => {
      const [message, ...frames] = stack.split(`${this.#bundle}:`);
      failure.stack = [message, ...frames.map((frame) => this.#sourceFrame(frame, sourceMap))].join('');
    }));

    return error;
  }

  #sourceFrame(frame: string, sourceMap: SourceMap): string {
    const source = frame.replace(POSITION, (position, line, column) => this.#sourceOf(position, sourceMap.findEntry(Number(line) - 1, Number(column) - 1)));

    if (source === frame) {
      return `${this.#bundle}:${frame}`;
    }

    return source;
  }

  #sourceOf(position: string, entry: SourceMapping | {}): string {
    if (!isMapped(entry)) {
      return position;
    }

    const { filename } = BundledFile.of(this.#src, path.resolve(path.dirname(this.#bundle), decoded(entry.originalSource)));

    return `${filename}:${entry.originalLine + 1}:${entry.originalColumn + 1}`;
  }
}
