import { describe, it, expect } from 'vitest';
import path from 'node:path';
import type { Renderer, TemplateHelpers } from '#core/tikui/domain/Renderer';
import { IgnoredSources } from '#core/tikui/domain/IgnoredSources';
import { Renderers } from '#core/tikui/domain/Renderers';
import { Optional } from '#generic/functional/Optional';
import { Result } from '#generic/functional/Result';
import { temporaryProject } from '../../../TikuiFixture';

const helpers: TemplateHelpers = { componentDoc: () => '', templateDoc: () => '' };

const fakeRenderer = (name: string): Renderer => ({
  name,
  templates: [`**/*.${name}`],
  handles: (file) => file.endsWith(`.${name}`),
  htmlOf: (file) => Optional.of(file)
    .filter((candidate) => candidate.endsWith(`.${name}`) && !candidate.endsWith(`.module.${name}`))
    .map((candidate) => candidate.replace(/\.\w+$/, '.html')),
  sourcesOf: (html) => [html.replace(/html$/, name)],
  render: (page) => Result.success(`${name} ${path.basename(page)}`),
  documentedBy: (markdown) => ({
    code: markdown.replace(/md$/, `code.${name}`),
    render: markdown.replace(/md$/, `render.${name}`),
  }),
  renderCode: () => Result.success(`<b>${name}</b>`),
});

const renderers = Renderers.of(fakeRenderer('one'), fakeRenderer('two'));

describe('Renderers', () => {
  it('should gather the templates', () => {
    expect(renderers.templates).toEqual(['**/*.one', '**/*.two']);
  });

  it('should render a page with the renderer of its source', () => {
    const project = temporaryProject({ 'a.one': '', 'b.two': '' });

    expect(renderers.render(path.join(project, 'a.one'), helpers).orThrow()).toBe('one a.one');
    expect(renderers.render(path.join(project, 'b.two'), helpers).orThrow()).toBe('two b.two');
    expect(renderers.nameOf('b.two').orElse('')).toBe('two');
  });

  it('should render a code example with the renderer of its source', () => {
    expect(renderers.renderCode('a.module.two').orThrow()).toBe('<b>two</b>');
  });

  it('should fail without renderer for a file', () => {
    expect(() => renderers.render('a.txt', helpers).orThrow()).toThrow('No renderer for a.txt');
    expect(() => renderers.renderCode('a.txt').orThrow()).toThrow('No renderer for a.txt');
  });

  it('should find the source of an HTML page', () => {
    const project = temporaryProject({ 'b.two': '' });

    expect(renderers.pageOf(path.join(project, 'b.html')).orElse('')).toBe(path.join(project, 'b.two'));
    expect(renderers.pageOf(path.join(project, 'missing.html')).isEmpty()).toBe(true);
  });

  it('should only recognise the files giving an HTML page', () => {
    const project = temporaryProject({ 'a.one': '', 'a.module.one': '', 'a.txt': '' });
    const inProject = (file: string): string => path.join(project, file);

    expect(renderers.isPage(inProject('a.one'))).toBe(true);
    expect(renderers.isPage(inProject('a.module.one'))).toBe(false);
    expect(renderers.isPage(inProject('a.txt'))).toBe(false);
  });

  it('should fail when several sources give the same page', () => {
    const project = temporaryProject({ 'a.one': '', 'a.two': '' });
    const one = path.join(project, 'a.one');
    const two = path.join(project, 'a.two');

    expect(() => renderers.render(one, helpers).orThrow()).toThrow(`Several sources for ${path.join(project, 'a.html')}: ${one}, ${two}`);
  });

  it('should not see the ignored sources', () => {
    const project = temporaryProject({ 'a.one': '', 'a.two': '', 'b.one': '' });
    const inProject = (file: string): string => path.join(project, file);
    const ignoring = renderers.ignoring(IgnoredSources.of(project, ['a.one', 'b.*']));

    expect(ignoring.pageOf(inProject('a.html')).orElse('')).toBe(inProject('a.two'));
    expect(ignoring.render(inProject('a.two'), helpers).orThrow()).toBe('two a.two');
    expect(ignoring.isPage(inProject('a.one'))).toBe(false);
    expect(ignoring.pageOf(inProject('b.html')).isEmpty()).toBe(true);
  });

  it('should give the candidate files of a documented component', () => {
    expect(renderers.documentedBy('a.md')).toEqual([
      { code: 'a.code.one', render: 'a.render.one' },
      { code: 'a.code.two', render: 'a.render.two' },
    ]);
  });
});
