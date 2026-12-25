import path from 'node:path';
import { provideLazy } from './injections';
import { RENDERER } from './TikuiKeys';
import { pugRenderer } from './secondary/pug/PugRenderer';
import { pluginPath } from './project/DocumentationLoader';
import { projectSrc } from './project/TikuiLoader';

export const provideTikui = (): void => {
  provideLazy(RENDERER, () => pugRenderer({
    basedir: projectSrc,
    basedirs: [path.resolve(pluginPath(), 'src'), projectSrc],
  }));
};
