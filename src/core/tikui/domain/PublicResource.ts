export type ResourceType = 'copy' | 'scss';

export interface PublicResource {
  from: string;
  to: string;
  type: ResourceType;
}
