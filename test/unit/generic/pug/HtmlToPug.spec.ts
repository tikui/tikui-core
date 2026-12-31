import { describe, it, expect } from 'vitest';
import { htmlToPug } from '#generic/pug/HtmlToPug';

describe('HtmlToPug', () => {
  it.each([
    {
      name: 'a class',
      html: '<p class="text">Text</p>',
      pug: [
        '',
        'p.text Text',
      ],
    },
    {
      name: 'an empty example',
      html: '',
      pug: [
        '',
      ],
    },
    {
      name: 'a text alone',
      html: 'Text',
      pug: [
        '',
        '| Text',
      ],
    },
    {
      name: 'classes without shorthand',
      html: '<div class="md:flex w-1/2 p">x</div>',
      pug: [
        '',
        'div(class="md:flex w-1/2 p")',
        '  | x',
      ],
    },
    {
      name: 'a class without shorthand on an empty element',
      html: '<div class="md:flex"></div>',
      pug: [
        '',
        'div(class="md:flex")',
      ],
    },
    {
      name: 'a modifier class',
      html: '<button class="button -primary">Button</button>',
      pug: [
        '',
        'button.button.-primary Button',
      ],
    },
    {
      name: 'spaces around classes',
      html: '<div class="  a   b ">x</div>',
      pug: [
        '',
        '.a.b x',
      ],
    },
    {
      name: 'an empty class',
      html: '<div class="">x</div>',
      pug: [
        '',
        'div x',
      ],
    },
    {
      name: 'an id with several classes',
      html: '<div id="main" class="a b">x</div>',
      pug: [
        '',
        '#main.a.b x',
      ],
    },
    {
      name: 'an id with a colon',
      html: '<div id="a:b">x</div>',
      pug: [
        '',
        '#a:b x',
      ],
    },
    {
      name: 'an id alone',
      html: '<span id="s"></span>',
      pug: [
        '',
        'span#s',
      ],
    },
    {
      name: 'a text after attributes',
      html: '<a href="#" class="link">Link</a>',
      pug: [
        '',
        'a.link(href="#")',
        '  | Link',
      ],
    },
    {
      name: 'attributes with quotes',
      html: '<input type="text" class="i" id="n" value="a b" data-x=\'{"a":1}\'>',
      pug: [
        '',
        'input#n.i(type="text" value="a b" data-x="{"a":1}")',
      ],
    },
    {
      name: 'attributes without value',
      html: '<input type="checkbox" checked disabled="disabled" value="">',
      pug: [
        '',
        'input(type="checkbox" checked disabled="disabled" value)',
      ],
    },
    {
      name: 'a text mixed with tags',
      html: '<p>Hello <strong>bold</strong> and <em>it</em>.</p>',
      pug: [
        '',
        'p Hello',
        '  strong bold',
        '  | and',
        '  em it',
        '  | .',
      ],
    },
    {
      name: 'a text mixed with tags after attributes',
      html: '<p data-a="1">Hello <a href="/x">link</a> world</p>',
      pug: [
        '',
        'p(data-a="1")',
        '  | Hello',
        '  a(href="/x")',
        '    | link',
        '  | world',
      ],
    },
    {
      name: 'a space between inline tags',
      html: '<b>a</b> <i>b</i>',
      pug: [
        '',
        'b a',
        'i b',
      ],
    },
    {
      name: 'indented nested elements',
      html: '\n<ul class="list">\n  <li><a href="#1">One</a></li>\n  <li>Two</li>\n</ul>\n<p>After</p>\n',
      pug: [
        '',
        'ul.list',
        '  li',
        '    a(href="#1")',
        '      | One',
        '  li Two',
        'p After',
      ],
    },
    {
      name: 'a text on several lines',
      html: '<p>\n  First\n  Second\n</p>',
      pug: [
        '',
        'p',
        '  .',
        '    First',
        '    Second',
      ],
    },
    {
      name: 'a text on several lines mixed with tags',
      html: '<p>First\n  second <b>x</b></p>',
      pug: [
        '',
        'p',
        '  .',
        '    First',
        '    second',
        '  b x',
      ],
    },
    {
      name: 'a pre block',
      html: '<pre>line 1\n  line 2\n\n    line 3\n</pre>',
      pug: [
        '',
        'pre',
        '  .',
        '    line 1',
        '    line 2',
        '    ',
        '    line 3',
      ],
    },
    {
      name: 'a code in a pre block',
      html: '<pre class="c"><code class="language-js">const a = 1;\n  b();\n</code></pre>',
      pug: [
        '',
        'pre.c',
        '  code.language-js',
        '    .',
        '      const a = 1;',
        '      b();',
      ],
    },
    {
      name: 'a textarea',
      html: '<textarea>a\n  b</textarea>',
      pug: [
        '',
        'textarea',
        '  .',
        '    a',
        '    b',
      ],
    },
    {
      name: 'entities',
      html: '<p>&lt;b&gt; &amp; &copy; &quot;q&quot; &eacute; é</p>',
      pug: [
        '',
        'p <b> & © "q" é é',
      ],
    },
    {
      name: 'non-breaking spaces',
      html: '<p>a&nbsp;b</p><p>&nbsp;</p>',
      pug: [
        '',
        'p a\u00a0b',
        'p',
      ],
    },
    {
      name: 'entities in attributes',
      html: '<a href="?a=1&amp;b=2" title="&quot;q&quot;">x</a>',
      pug: [
        '',
        'a(href="?a=1&b=2" title=""q"")',
        '  | x',
      ],
    },
    {
      name: 'void elements',
      html: '<br/><img src="a.png" alt=""/><hr>',
      pug: [
        '',
        'br',
        'img(src="a.png" alt)',
        'hr',
      ],
    },
    {
      name: 'self-closing SVG elements',
      html: '<svg viewBox="0 0 10 10"><path d="M0 0"/><linearGradient id="g"/></svg>',
      pug: [
        '',
        'svg(viewBox="0 0 10 10")',
        '  path(d="M0 0")',
        '  linearGradient#g',
      ],
    },
    {
      name: 'an attribute on several lines',
      html: '<p style="a: b;\n  c: d;">x</p>',
      pug: [
        '',
        'p(style=`a: b;',
        '  c: d;`)',
        '  | x',
      ],
    },
    {
      name: 'comments',
      html: '<!-- one --><!--\n a\n b\n--><p>x</p>',
      pug: [
        '',
        '// one',
        '//',
        '  ',
        '  a',
        '  b',
        '  ',
        'p x',
      ],
    },
    {
      name: 'a script, which is dropped',
      html: '<script>const a = 1;\nif (a) {\n  b();\n}</script>',
      pug: [
        '',
      ],
    },
    {
      name: 'a style, which is dropped',
      html: '<style>.a { color: red }</style>',
      pug: [
        '',
      ],
    },
    {
      name: 'a whole page',
      html: '<!doctype html><html lang="en"><head><title>T</title></head><body><p>x</p></body></html>',
      pug: [
        '',
        'html(lang="en")',
        '  head',
        '    title T',
        '  body',
        '    p x',
      ],
    },
    {
      name: 'an interpolation syntax',
      html: '<p>#{a} #[b c]</p>',
      pug: [
        '',
        'p #{a} #[b c]',
      ],
    },
    {
      name: 'upper case names',
      html: '<DIV onClick="a()">x</DIV>',
      pug: [
        '',
        'DIV(onClick="a()")',
        '  | x',
      ],
    },
    {
      name: 'a custom element',
      html: '<my-el some-attr>x</my-el>',
      pug: [
        '',
        'my-el(some-attr)',
        '  | x',
      ],
    },
    {
      name: 'attributes of front-end frameworks',
      html: '<a @click="x" :href="y">x</a>',
      pug: [
        '',
        'a(@click="x" :href="y")',
        '  | x',
      ],
    },
    {
      name: 'elements closed implicitly',
      html: '<ul><li>a<li>b</ul>',
      pug: [
        '',
        'ul',
        '  li a',
        '  li b',
      ],
    },
  ])('should convert $name', ({ html, pug }) => {
    expect(htmlToPug(html)).toBe(pug.join('\n'));
  });
});
