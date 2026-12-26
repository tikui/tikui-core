import type { VNode } from 'preact';

export interface ComponentDocProps {
  src: string;
  height?: string | number;
}

export interface TemplateDocProps {
  src: string;
}

export declare const ComponentDoc: (props: ComponentDocProps) => VNode;
export declare const TemplateDoc: (props: TemplateDocProps) => VNode;
export declare const Reload: () => VNode;
