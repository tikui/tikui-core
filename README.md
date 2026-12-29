# Tikui Core

Tikui core is the heart of Tikui. Combined to a documentation and some configurations you will be able to create a Tikui project.

## Prerequisites

* Nodejs

## How to use

### Classic way

You can use it by using [Tikui CLI](https://www.github.com/tikui/tikui-cli).

### As a dependency

The other way to use it is on a node project as a dependency, here is an example of use:

```shell
mkdir example-project
cd example-project
npm init
# Follow instructions
npm i @tikui/core tikuidoc-tikui sass
echo '{"documentation": "tikui"}' > tikuiconfig.json
mkdir src
npx tikui-core serve
```

Tikui is started, you may see how sources are organized to understand how to organize your components by looking at the [Tikui](https://www.github.com/tikui/tikui) sources structure.

The available commands are:

- `npx tikui-core serve`: serve the documentation with live reload.
- `npx tikui-core build`: build the documentation in the `dist` directory.
- `npx tikui-core preview`: serve the built documentation.
- `npx tikui-core clear`: remove the cache used by `serve` (`.tikui-cache` by default, or the `cache` directory of `tikuiconfig.json`), for instance when a removed Sass file is still served.

### Languages of the code block

The code block of a documented component shows its code in several languages. Choose them, in the order they are shown, with `codeLanguages` in `tikuiconfig.json`:

```json
{
  "documentation": "tikui",
  "codeLanguages": ["html"]
}
```

The available languages are `html` and `pug`, both built from the rendered HTML. They are the languages shown in the code block, whatever the template engine of the project.

Without `codeLanguages`, every available language is shown, including those added in later versions. Define it to keep the same blocks when upgrading.

`codeLanguages` needs `tikuidoc-tikui` 10.2.0 or later: older versions ignore it and always show the HTML and Pug blocks. A custom documentation receives the blocks in the `codeBlocks` variable of `part/code.pug`, a list of `{ language, code, raw }` where `code` is escaped.

### Ignored files

Every file of the sources which is not a template or SCSS is copied by `build` and served by `serve`. Keep the internal ones out with `ignore` in `tikuiconfig.json`, a list of globs relative to the source directory:

```json
{
  "documentation": "tikui",
  "ignore": ["**/tsconfig.json", "shared/**"]
}
```

- An ignored file is neither copied to `dist` nor served. Use `shared/**` to ignore a whole directory, not `shared`.
- An ignored page, such as a draft, is neither built nor rendered by `serve`.
- An ignored file can still be used by the other sources, for instance included by a Pug page, imported by a TSX page or loaded by SCSS.
- The CSS compiled from SCSS is not concerned: prefix a SCSS file with an underscore (`_file.scss`) to not compile it.
- `expose` and the resources of the documentation are not concerned either.

Nothing is ignored by default.

### TSX pages

Pages and components can be written in TSX instead of Pug, or next to it. TSX is only a template language: it is rendered at build time to plain HTML, without client-side JavaScript.

#### Installation

```shell
npm i -D esbuild preact preact-render-to-string typescript
```

Projects which only use Pug do not need these packages. Add a `tsconfig.json` to get editor support, and type errors with `npx tsc`:

```json
{
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "preact",
    "module": "preserve",
    "moduleResolution": "bundler",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true
  },
  "include": ["src"]
}
```

Tikui does not check types when it renders: run `tsc` in your continuous integration.

#### Files

| Source | Output |
|---|---|
| `index.page.tsx` | `index.html` |
| `atom/index.page.tsx` | `atom/index.html` |
| `about.page.tsx` | `about.html` |
| `button/button.render.tsx` | `button/button.render.html` |
| any other `.tsx` file | none, it is a module to import |

A page default-exports a component. Tikui adds the `<!doctype html>`, and replaces `[[TIKUI_BASEPATH]]` by the relative path to the root, as in Pug:

```tsx
import { ComponentDoc } from '@tikui/core/tsx';

export default () => (
  <html lang="en">
    <head>
      <title>Buttons</title>
      <link href="[[TIKUI_BASEPATH]]tikui.css" rel="stylesheet" />
    </head>
    <body>
      <ComponentDoc src="button/button.md" />
    </body>
  </html>
);
```

The build fails when a Pug and a TSX file give the same page.

#### Components

A component is a typed function, for instance in `button/button.tsx`:

```tsx
import type { ComponentChildren } from 'preact';

interface ButtonProps {
  variant: 'primary' | 'secondary';
  children: ComponentChildren;
}

export const Button = ({ variant, children }: ButtonProps) => <button class={`button -${variant}`}>{children}</button>;
```

To document it, add `button/button.md` and an example in `button/button.code.tsx`:

```tsx
import { Button } from './button';

export default () => <Button variant="primary">Button</Button>;
```

The code block shows the HTML of this example. Its preview is a page, `button/button.render.tsx`, which places the example in a layout, as in Pug:

```tsx
import Layout from '../layout';
import Example from './button.code';

export default () => (
  <Layout>
    <Example />
  </Layout>
);
```

A layout is a component of your project receiving the content as `children`.

`@tikui/core/tsx` gives:

- `<ComponentDoc src="button/button.md" height={300} />`: the documentation of a component, `height` is optional.
- `<TemplateDoc src="template/template.md" />`: the documentation of a template.

`src` is resolved as in Pug:

- a path starting with `/` is relative to the source directory: `/atom/button/button.md`;
- any other path is relative to the file where it is written, a page or a module it imports: `button/button.md`, `./button/button.md` or `../molecule/card/card.md`.

Only JSX gives the file where it is written: with `h(ComponentDoc, { src })`, or in a package already compiled to JavaScript, a relative `src` is resolved from the page. Use a path starting with `/` there.

Pug pages can also document TSX components with `include:componentDoc`. The build fails when a component has both a Pug and a TSX example.

#### Documentation packages

The `tikuidoc-*` package set in `documentation` can give TSX files, such as layouts, without building them: they are bundled with the page and can use `@tikui/core/tsx`. For instance, `import { Layout } from 'tikuidoc-example/tsx'` uses the `tsx/index.tsx` file of the package, which should not define `exports` in its `package.json`.

#### Static limits

- Attributes can follow HTML (`class`, `for`, `tabindex`) or React (`className`, `htmlFor`, `tabIndex`). Tikui prefers the style closest to HTML, but some linters (Sonar, `jsx-a11y`) only accept `htmlFor` to associate a label with its control.
- Attributes starting with `on` (`onClick={…}`, `onclick="…"`) make the rendering fail, as Preact does not render them. Add the behaviour with a script:

  ```tsx
  <script src="[[TIKUI_BASEPATH]]menu.js"></script>
  ```

- The pages always use the `preact` and `preact-render-to-string` installed in the project, even when the sources have their own `node_modules`, as in a monorepo. A package compiled to JavaScript which depends on Preact still uses the copy it finds: keep a single one.
- State and effects never run again after the first rendering.
- `import.meta.url`, `__dirname`, `__filename` and top-level `await` are not available.
- `@tikui/core/tsx` only exists while Tikui renders the pages: a file importing it can not be loaded by another tool, such as Vitest or Storybook. Import it in the pages, not in the components.

## Development

### Install

```shell
npm i
```

### Contribute

Tikui core contains integration and unit tests to specify features, you have to launch tests using npm:

```shell
npm test
```

Then you can add other tests to make a new feature and when all your feature tests are green you can create a Pull Request.

If you want to check the served generated Tikui is correct, please launch:

```shell
npm run component-test:open
```

Then you can add new [Cypress](https://www.cypress.io/) scenarios and tests.

It's also possible to launch Component Tests in preview mode using:

```shell
npm run component-test:build
npm run component-test:preview:open
```
