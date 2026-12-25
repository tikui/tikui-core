import path from 'node:path';
import { createRequire } from 'node:module';
import type { PublicResource } from '../../domain/PublicResource';

interface LibResource {
  from: string;
  to: string;
}

const LIB_RESOURCES: Record<string, LibResource[]> = {
  prismjs: [
    { from: 'prism.js', to: 'prism.js' },
    { from: 'components/prism-pug.min.js', to: 'prism-pug.js' },
    { from: 'themes/prism.css', to: 'prism.css' },
    { from: 'themes/prism-okaidia.css', to: 'prism-okaidia.css' },
  ],
};

const require = createRequire(import.meta.url);

const resolveNodeDir = (name: string): string => path.dirname(require.resolve(`${name}/package.json`));

export const libResources = (): PublicResource[] => Object
  .entries(LIB_RESOURCES)
  .flatMap(([name, files]) => files.map(({ from, to }): PublicResource => ({
    from: path.resolve(resolveNodeDir(name), from),
    to: `lib/${name}/${to}`,
    type: 'copy',
  })));
