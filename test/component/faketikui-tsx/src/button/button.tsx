import type { ComponentChildren } from 'preact';

interface ButtonProps {
  variant: 'primary' | 'secondary';
  children: ComponentChildren;
}

export const Button = ({ variant, children }: ButtonProps) => <button class={`button -${variant}`}>{children}</button>;
