import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { TikuiConfig } from '#core/tikui/domain/TikuiConfig';
import { publicResources } from '#core/tikui/secondary/resources/PublicResources';
import { temporaryProject } from '../../../../TikuiFixture';

describe('PublicResources', () => {
  let project: string;

  const resourcesOf = (files: Record<string, string>, expose?: Record<string, string>) => {
    project = temporaryProject(files);
    return publicResources(TikuiConfig.of({ project, expose }));
  };

  it('should only have the libraries by default', () => {
    const prism = path.resolve('node_modules', 'prismjs');

    expect(resourcesOf({})).toEqual([
      { from: path.resolve(prism, 'prism.js'), to: 'lib/prismjs/prism.js', type: 'copy' },
      { from: path.resolve(prism, 'components', 'prism-pug.min.js'), to: 'lib/prismjs/prism-pug.js', type: 'copy' },
      { from: path.resolve(prism, 'themes', 'prism.css'), to: 'lib/prismjs/prism.css', type: 'copy' },
      { from: path.resolve(prism, 'themes', 'prism-okaidia.css'), to: 'lib/prismjs/prism-okaidia.css', type: 'copy' },
    ]);
  });

  it('should have the theme resources, copied by default', () => {
    const resources = resourcesOf({
      'tikuidoc.json': JSON.stringify({
        public: [
          { from: 'style.scss', to: 'documentation/style.css', type: 'scss' },
          { from: 'assets', to: 'documentation/assets' },
          { from: 'ignored', to: 'ignored', type: 'unknown' },
        ],
      }),
    });

    expect(resources.slice(4)).toEqual([
      { from: path.resolve(project, 'src', 'style.scss'), to: 'documentation/style.css', type: 'scss' },
      { from: path.resolve(project, 'src', 'assets'), to: 'documentation/assets', type: 'copy' },
    ]);
  });

  it('should ignore a theme without public resources', () => {
    expect(resourcesOf({ 'tikuidoc.json': '{}' })).toHaveLength(4);
  });

  it('should have the exposed resources', () => {
    expect(resourcesOf({}, { 'exposition/assets': 'exposed' }).slice(4))
      .toEqual([{ from: path.resolve(project, 'exposition', 'assets'), to: 'exposed', type: 'copy' }]);
  });
});
