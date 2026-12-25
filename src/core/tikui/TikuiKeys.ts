import { key } from 'piqure';
import type { DocumentationParts } from './domain/Documentation';
import type { Renderer } from './domain/Renderer';
import type { TikuiConfig } from './domain/TikuiConfig';

export const TIKUI_CONFIG = key<TikuiConfig>('TikuiConfig');
export const RENDERER = key<Renderer>('Renderer');
export const DOCUMENTATION_PARTS = key<DocumentationParts>('DocumentationParts');
