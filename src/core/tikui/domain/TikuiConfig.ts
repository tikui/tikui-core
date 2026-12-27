import path from 'node:path';
import { Optional } from '#generic/functional/Optional';
import { CodeLanguages } from './CodeLanguages';
import { IgnoredSources } from './IgnoredSources';
import type { PublicResource } from './PublicResource';

export interface TikuiConfigProperties {
  project: string;
  documentation?: string;
  src?: string;
  dist?: string;
  cache?: string;
  expose?: Record<string, string>;
  port?: number;
  reloadPort?: number;
  verbose?: boolean;
  codeLanguages?: string[];
  ignore?: string[];
}

export class TikuiConfig {
  readonly #project: string;
  readonly #documentation: Optional<string>;
  readonly #src: string;
  readonly #dist: string;
  readonly #cache: string;
  readonly #expose: Record<string, string>;
  readonly #port: number;
  readonly #reloadPort: number;
  readonly #verbose: boolean;
  readonly #codeLanguages: CodeLanguages;
  readonly #ignored: IgnoredSources;

  constructor({
    project,
    documentation,
    src = 'src',
    dist = 'dist',
    cache = '.tikui-cache',
    expose,
    port = 3000,
    reloadPort = 3030,
    verbose = false,
    codeLanguages,
    ignore = [],
  }: TikuiConfigProperties) {
    this.#project = path.resolve(project);
    this.#documentation = Optional.ofUndefinable(documentation);
    this.#src = src;
    this.#dist = dist;
    this.#cache = cache;
    this.#expose = { ...expose };
    this.#port = port;
    this.#reloadPort = reloadPort;
    this.#verbose = verbose;
    this.#codeLanguages = Optional.ofUndefinable(codeLanguages)
      .map((names) => CodeLanguages.of(names).orThrow())
      .orElseGet(() => CodeLanguages.all());
    this.#ignored = IgnoredSources.of(this.src, ignore);
  }

  static of(properties: TikuiConfigProperties): TikuiConfig {
    return new TikuiConfig(properties);
  }

  get project(): string {
    return this.#project;
  }

  get documentation(): Optional<string> {
    return this.#documentation;
  }

  get src(): string {
    return this.#inProject(this.#src);
  }

  get dist(): string {
    return this.#inProject(this.#dist);
  }

  get cache(): string {
    return this.#inProject(this.#cache);
  }

  get nodeModules(): string {
    return this.#inProject('node_modules');
  }

  get port(): number {
    return this.#port;
  }

  get reloadPort(): number {
    return this.#reloadPort;
  }

  get exposedResources(): PublicResource[] {
    return Object.entries(this.#expose).map(([from, to]) => ({ from: this.#inProject(from), to, type: 'copy' }));
  }

  get verbose(): boolean {
    return this.#verbose;
  }

  get codeLanguages(): CodeLanguages {
    return this.#codeLanguages;
  }

  get ignored(): IgnoredSources {
    return this.#ignored;
  }

  #inProject(relativePath: string): string {
    return path.resolve(this.#project, relativePath);
  }
}
