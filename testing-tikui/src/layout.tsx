import type { ComponentChildren } from 'preact';

export default ({ children }: { children: ComponentChildren }) => (
  <html lang="en">
    <head>
      <meta charset="utf-8" />
      <title>Tikui</title>
      <link href="[[TIKUI_BASEPATH]]tikui.css" rel="stylesheet" />
    </head>
    <body>{children}</body>
  </html>
);
