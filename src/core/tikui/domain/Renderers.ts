import fs from 'node:fs';
import { Optional } from '#generic/functional/Optional';
import { Result } from '#generic/functional/Result';
import type { DocumentedFiles, PageRendering, Renderer, TemplateHelpers } from './Renderer';

export class Renderers implements PageRendering {
  readonly #renderers: readonly Renderer[];

  constructor(renderers: readonly Renderer[]) {
    this.#renderers = renderers;
  }

  static of(...renderers: Renderer[]): Renderers {
    return new Renderers(renderers);
  }

  get templates(): string[] {
    return this.#renderers.flatMap(({ templates }) => templates);
  }

  nameOf(source: string): Optional<string> {
    return this.#rendererOf(source).map(({ name }) => name);
  }

  htmlOf(source: string): Optional<string> {
    return this.#rendererOf(source).flatMap((renderer) => renderer.htmlOf(source));
  }

  pageOf(html: string): Optional<string> {
    return Optional.ofUndefinable(this.#sourcesOf(html).at(0));
  }

  isPage(source: string): boolean {
    return this.#siblingsOf(source).includes(source);
  }

  render(page: string, helpers: TemplateHelpers): Result<Error, string> {
    const sources = this.#siblingsOf(page);

    return sources.length > 1
      ? Result.error(new Error(`Several sources for ${this.htmlOf(page).orElse(page)}: ${sources.join(', ')}`))
      : this.#with(page, (renderer) => renderer.render(page, helpers));
  }

  renderCode(code: string): Result<Error, string> {
    return this.#with(code, (renderer) => renderer.renderCode(code));
  }

  documentedBy(markdown: string): DocumentedFiles[] {
    return this.#renderers.map((renderer) => renderer.documentedBy(markdown));
  }

  #rendererOf(source: string): Optional<Renderer> {
    return Optional.ofUndefinable(this.#renderers.find((renderer) => renderer.handles(source)));
  }

  #siblingsOf(source: string): string[] {
    return this.htmlOf(source).map((html) => this.#sourcesOf(html)).orElse([]);
  }

  #sourcesOf(html: string): string[] {
    return this.#renderers
      .flatMap((renderer) => renderer.sourcesOf(html))
      .filter((source) => fs.existsSync(source));
  }

  #with(source: string, action: (renderer: Renderer) => Result<Error, string>): Result<Error, string> {
    return this.#rendererOf(source)
      .map(action)
      .orElseGet(() => Result.error(new Error(`No renderer for ${source}`)));
  }
}
