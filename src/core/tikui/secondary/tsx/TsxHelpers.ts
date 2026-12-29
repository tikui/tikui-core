import { randomUUID } from 'node:crypto';
import type { VNode } from 'preact';
import { Optional } from '#generic/functional/Optional';
import type { TemplateHelpers } from '../../domain/Renderer';
import { BundledFile } from './BundledFile';
import { DocumentationFile } from './DocumentationFile';
import type { HelpersModule } from './TsxModule';
import type { TsxRuntime } from './TsxRuntime';

interface JsxSource {
  fileName: string;
}

type JsxDev = (type: unknown, props: unknown, key: unknown, isStatic: boolean, source: JsxSource, self: unknown) => VNode;

export interface JsxDevModule {
  jsxDEV: JsxDev;
}

export interface TsxHelpers {
  module: HelpersModule;
  jsxDev: JsxDevModule;
  resolve: (html: string) => string;
}

export interface TsxHelpersOptions {
  src: string;
  page: string;
  helpers: TemplateHelpers;
}

const HELPERS = ['ComponentDoc', 'TemplateDoc'] as const;

export const tsxHelpers = ({ preact: { h, Fragment }, jsxDev }: TsxRuntime, { src, page, helpers }: TsxHelpersOptions): TsxHelpers => {
  const id = randomUUID();
  const contents: string[] = [];

  const raw = (html: string) => h(Fragment, null, `[[TIKUI_HTML_${id}_${contents.push(html) - 1}]]`);

  const helpersFrom = (from: string): HelpersModule => {
    const document = (written: string, toHtml: (markdown: string, filename: string) => string) => {
      const documentation = DocumentationFile.of({ src, from, written });
      return raw(toHtml(documentation.read().orThrow(), documentation.filename));
    };

    return {
      ComponentDoc: ({ src: written, height }) => document(written, (markdown, filename) => helpers.componentDoc(markdown, {
        filename,
        ...(height === undefined ? {} : { height: String(height) }),
      })),
      TemplateDoc: ({ src: written }) => document(written, (markdown, filename) => helpers.templateDoc(markdown, { filename })),
    };
  };

  const module = helpersFrom(page);

  const writtenIn = (type: unknown, { fileName }: JsxSource): unknown => Optional.ofUndefinable(HELPERS.find((name) => module[name] === type))
    .map<unknown>((name) => helpersFrom(BundledFile.of(src, fileName).filename)[name])
    .orElse(type);

  return {
    module,
    jsxDev: {
      ...jsxDev,
      jsxDEV: (type, props, key, isStatic, source, self) => (jsxDev.jsxDEV as JsxDev)(writtenIn(type, source), props, key, isStatic, source, self),
    },
    resolve: (html) => html.replace(new RegExp(`\\[\\[TIKUI_HTML_${id}_(\\d+)\\]\\]`, 'g'), (_, index) => contents[Number(index)]),
  };
};
