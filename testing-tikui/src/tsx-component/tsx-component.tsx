import type { ComponentChildren } from 'preact';

interface TsxComponentProps {
  variant: 'main' | 'other';
  children: ComponentChildren;
}

export const TsxComponent = ({ variant, children }: TsxComponentProps) => <div class={`tikui-core-tsx-component -${variant}`}>{children}</div>;
