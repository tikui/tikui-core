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
- An ignored file can still be used by the other sources, for instance included by a Pug page or loaded by SCSS.
- The CSS compiled from SCSS is not concerned: prefix a SCSS file with an underscore (`_file.scss`) to not compile it.
- `expose` and the resources of the documentation are not concerned either.

Nothing is ignored by default.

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
