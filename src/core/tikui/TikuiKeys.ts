import { key } from 'piqure';
import type { DocumentationParts } from './domain/Documentation';
import type { Renderers } from './domain/Renderers';
import type { TikuiConfig } from './domain/TikuiConfig';

export const TIKUI_CONFIG = key<TikuiConfig>('TikuiConfig');
export const RENDERERS = key<Renderers>('Renderers');
export const DOCUMENTATION_PARTS = key<DocumentationParts>('DocumentationParts');
