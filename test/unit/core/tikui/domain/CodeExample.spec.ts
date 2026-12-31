import { describe, it, expect } from 'vitest';
import { CodeExample } from '#core/tikui/domain/CodeExample';
import { CodeLanguages } from '#core/tikui/domain/CodeLanguages';

describe('CodeExample', () => {
  const example = CodeExample.of({ html: '<p class="text">Text</p>\n', pug: 'p.text Text\n' });

  it('should keep the HTML and Pug zones', () => {
    expect(example.html).toBe('<p class="text">Text</p>\n');
    expect(example.pug).toBe('p.text Text\n');
  });

  it('should escape and trim the HTML and Pug zones', () => {
    expect(example.escapedHtml).toBe('&lt;p class=&quot;text&quot;&gt;Text&lt;/p&gt;');
    expect(example.escapedPug).toBe('p.text Text');
  });

  it('should give a block for each language', () => {
    expect(example.blocks(CodeLanguages.all())).toEqual([
      { language: 'html', code: '&lt;p class=&quot;text&quot;&gt;Text&lt;/p&gt;', raw: '<p class="text">Text</p>\n' },
      { language: 'pug', code: 'p.text Text', raw: 'p.text Text\n' },
    ]);
  });

  it('should only give the blocks of the chosen languages', () => {
    expect(example.blocks(CodeLanguages.of(['pug']).orThrow())).toEqual([
      { language: 'pug', code: 'p.text Text', raw: 'p.text Text\n' },
    ]);
  });

  it('should build the Pug zone from the HTML', () => {
    const fromHtml = CodeExample.fromHtml('<p class="text">Text</p>', (html) => `\npug of ${html}`);

    expect(fromHtml.html).toBe('<p class="text">Text</p>');
    expect(fromHtml.pug).toBe('\npug of <p class="text">Text</p>');
  });
});
