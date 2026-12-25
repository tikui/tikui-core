import type { PublicResource } from '../../domain/PublicResource';
import type { TikuiConfig } from '../../domain/TikuiConfig';
import { docResources } from './DocResources';
import { libResources } from './LibResources';

export const publicResources = (config: TikuiConfig): PublicResource[] => [
  ...libResources(),
  ...docResources(config),
  ...config.exposedResources,
];
