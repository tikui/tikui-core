import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { TemplateHelpers } from '../../domain/Renderer';
import type { HelpersModule } from './TsxModule';
import type { TsxRuntime } from './TsxRuntime';

export interface TsxHelpers {
  module: HelpersModule;
  resolve: (html: string) => string;
}

export const tsxHelpers = ({ preact: { h, Fragment } }: TsxRuntime, src: string, helpers: TemplateHelpers): TsxHelpers => {
  const id = randomUUID();
  const contents: string[] = [];

  const raw = (html: string) => h(Fragment, null, `[[TIKUI_HTML_${id}_${contents.push(html) - 1}]]`);

  const document = (file: string, toHtml: (markdown: string, filename: string) => string) => {
    const filename = path.join(src, file);
    return raw(toHtml(fs.readFileSync(filename, 'utf-8'), filename));
  };

  return {
    module: {
      ComponentDoc: ({ src: file, height }) => document(file, (markdown, filename) => helpers.componentDoc(markdown, {
        filename,
        ...(height === undefined ? {} : { height: String(height) }),
      })),
      TemplateDoc: ({ src: file }) => document(file, (markdown, filename) => helpers.templateDoc(markdown, { filename })),
      Reload: () => raw(helpers.reload()),
    },
    resolve: (html) => html.replace(new RegExp(`\\[\\[TIKUI_HTML_${id}_(\\d+)\\]\\]`, 'g'), (_, index) => contents[Number(index)]),
  };
};
