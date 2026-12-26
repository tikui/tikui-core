import { basePathOf } from '#generic/file/PathUtil';
import type { Result } from '#generic/functional/Result';
import type { PageRendering, TemplateHelpers } from './Renderer';

const BASEPATH = '[[TIKUI_BASEPATH]]';

export const pageRenderer = (renderer: PageRendering, sourceDir: string, helpers: TemplateHelpers) => {
  const basePath = basePathOf(sourceDir);
  return (page: string): Result<Error, string> => renderer.render(page, helpers)
    .map((html) => html.replaceAll(BASEPATH, basePath(page)));
};

export const linkTo = (html: string): string => `${BASEPATH}${html}`;
