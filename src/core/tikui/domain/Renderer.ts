import type { Result } from '#generic/functional/Result';
import type { ComponentOptions, TemplateOptions } from './Documentation';

export interface Renderer {
  readonly name: string;
  readonly templates: string[];
  readonly pages: string[];
  htmlOf(page: string): string;
  pageOf(html: string): string;
  render(page: string, helpers: TemplateHelpers): Result<Error, string>;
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
