import { parse } from 'parse5';
import type { DefaultTreeAdapterTypes } from 'parse5';
import { Optional } from '#generic/functional/Optional';

type Element = DefaultTreeAdapterTypes.Element;
type ParentNode = DefaultTreeAdapterTypes.ParentNode;

const RELOAD_SCRIPT = '<script src="/reload/reload.js"></script>';

const childElement = (name: string) => (parent: ParentNode): Optional<Element> =>
  Optional.ofUndefinable(parent.childNodes.find((node): node is Element => node.nodeName === name));

const bodyEnd = (html: string): Optional<number> => childElement('html')(parse(html, { sourceCodeLocationInfo: true }))
  .flatMap(childElement('body'))
  .flatMap((body) => Optional.ofUndefinable(body.sourceCodeLocation?.endTag))
  .map(({ startOffset }) => startOffset);

export const withReloadScript = (html: string): string => {
  const position = bodyEnd(html).orElse(html.length);

  return `${html.slice(0, position)}${RELOAD_SCRIPT}${html.slice(position)}`;
};
