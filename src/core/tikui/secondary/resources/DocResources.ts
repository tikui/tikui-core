import fs from 'node:fs';
import path from 'node:path';
import { existingFile } from '#generic/file/FileUtil';
import type { PublicResource, ResourceType } from '../../domain/PublicResource';
import type { TikuiConfig } from '../../domain/TikuiConfig';
import { themePath } from '../theme/DocumentationTheme';

interface DocResource {
  from: string;
  to: string;
  type?: string;
}

const DEFAULT_TYPE = 'copy';

const isResourceType = (type: string): type is ResourceType => type === 'copy' || type === 'scss';

const readDocResources = (file: string): DocResource[] => {
  const { public: resources } = JSON.parse(fs.readFileSync(file, 'utf-8'));
  return Array.isArray(resources) ? resources : [];
};

export const docResources = (config: TikuiConfig): PublicResource[] => {
  const theme = themePath(config);

  return existingFile(path.resolve(theme, 'tikuidoc.json'))
    .map(readDocResources)
    .orElse([])
    .flatMap(({ from, to, type }) => {
      const resourceType = type || DEFAULT_TYPE;
      return isResourceType(resourceType) ? [{ from: path.resolve(theme, 'src', from), to, type: resourceType }] : [];
    });
};
