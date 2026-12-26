import type { Optional } from '#generic/functional/Optional';
import type { Result } from '#generic/functional/Result';
import type { ComponentOptions, TemplateOptions } from './Documentation';

export interface PageRendering {
  render(page: string, helpers: TemplateHelpers): Result<Error, string>;
}

export interface Renderer extends PageRendering {
  readonly name: string;
  readonly templates: string[];
  handles(source: string): boolean;
  htmlOf(source: string): Optional<string>;
  sourcesOf(html: string): string[];
  documentedBy(markdown: string): DocumentedFiles;
  renderCode(code: string): Result<Error, string>;
}

export interface TemplateHelpers {
  componentDoc: (markdown: string, options: ComponentOptions) => string;
  templateDoc: (markdown: string, options: TemplateOptions) => string;
  reload: () => string;
}

export interface DocumentedFiles {
  code: string;
  render: string;
}
