import { ElementType, parseDocument } from 'htmlparser2';
import { Optional } from '#generic/functional/Optional';

type HtmlNode = ReturnType<typeof parseDocument>['children'][number];
type HtmlElement = Extract<HtmlNode, { attribs: unknown }>;

const INDENT = '  ';
const NOT_SHORTHAND_CLASS = /[^\w\- ]/;

const indented = (lines: string[]): string[] => lines.map((line) => `${INDENT}${line}`);

const trimmedLines = (text: string): string[] => text.split('\n').map((line) => line.trim());

const isMultiline = (text: string): boolean => text.includes('\n');

const textOf = (node: HtmlNode): Optional<string> => {
  if (node.type === ElementType.Text) {
    return Optional.of(node.data.trim());
  }

  return Optional.empty();
};

const isBlank = (node: HtmlNode): boolean => textOf(node).filter((text) => text === '').isPresent();

const textLines = (text: string): string[] => {
  if (isMultiline(text)) {
    return ['.', ...indented(trimmedLines(text))];
  }

  return [`| ${text}`];
};

const commentLines = (comment: string): string[] => {
  if (isMultiline(comment)) {
    return ['//', ...indented(trimmedLines(comment))];
  }

  return [`// ${comment.trim()}`];
};

const attributeOf = ([name, value]: [string, string]): string => {
  if (value === '') {
    return name;
  }

  if (isMultiline(value)) {
    return `${name}=\`${value.replaceAll('`', '\\`')}\``;
  }

  return `${name}="${value}"`;
};

const classOf = ({ attribs }: HtmlElement): Optional<string> => Optional.ofUndefinable(attribs.class);

const hasShorthand = (classes: string): boolean => !NOT_SHORTHAND_CLASS.test(classes);

const attributesOf = (element: HtmlElement): string[] => [
  ...classOf(element)
    .filter((classes) => !hasShorthand(classes))
    .map((classes) => [`class="${classes}"`])
    .orElse([]),
  ...Object.entries(element.attribs)
    .filter(([name]) => name !== 'id' && name !== 'class')
    .map(attributeOf),
];

const shorthandOf = (element: HtmlElement): string => {
  const id = Optional.ofUndefinable(element.attribs.id).map((value) => `#${value}`).orElse('');
  const classes = classOf(element)
    .filter(hasShorthand)
    .map((value) => value.split(' ').filter((name) => name !== '').map((name) => `.${name}`).join(''))
    .orElse('');

  return `${id}${classes}`;
};

const nameOf = ({ name }: HtmlElement, shorthand: string): string => {
  if (name === 'div' && shorthand !== '') {
    return shorthand;
  }

  return `${name}${shorthand}`;
};

const contentOf = (nodes: HtmlNode[]): HtmlNode[] => nodes.filter((node) => !isBlank(node));

const elementLines = (element: HtmlElement): string[] => {
  const name = nameOf(element, shorthandOf(element));
  const attributes = attributesOf(element);
  const children = contentOf(element.children);

  if (attributes.length > 0) {
    return [`${name}(${attributes.join(' ')})`, ...indented(children.flatMap(linesOf))];
  }

  return Optional.ofUndefinable(children.at(0))
    .flatMap(textOf)
    .filter((text) => !isMultiline(text))
    .map((text) => [`${name} ${text}`, ...indented(children.slice(1).flatMap(linesOf))])
    .orElseGet(() => [name, ...indented(children.flatMap(linesOf))]);
};

const linesOf = (node: HtmlNode): string[] => {
  if (node.type === ElementType.Tag) {
    return elementLines(node);
  }

  if (node.type === ElementType.Comment) {
    return commentLines(node.data);
  }

  return textOf(node).map(textLines).orElse([]);
};

export const htmlToPug = (html: string): string => {
  const { children } = parseDocument(html, {
    lowerCaseTags: false,
    lowerCaseAttributeNames: false,
    recognizeSelfClosing: true,
  });

  return contentOf(children).flatMap(linesOf).map((line) => `\n${line}`).join('');
};
