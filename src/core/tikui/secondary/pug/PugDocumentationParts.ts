import pug from 'pug';
import path from 'node:path';
import type { DocumentationParts } from '../../domain/Documentation';

export const pugDocumentationParts = (theme: string): DocumentationParts => {
  const compile = (part: string) => pug.compileFile(path.resolve(theme, 'part', part));

  return {
    component: compile('component.pug'),
    template: compile('template.pug'),
    componentRender: compile('component-render.pug'),
    templateRender: compile('template-render.pug'),
    code: compile('code.pug'),
  };
};
