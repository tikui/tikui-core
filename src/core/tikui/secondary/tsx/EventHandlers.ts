import type { Options, VNode } from 'preact';

const EVENT_HANDLER = /^on/i;

const failOnEventHandler = ({ type, props }: VNode): void => {
  const handler = typeof type === 'string'
    ? Object.entries(props).find(([name, value]) => EVENT_HANDLER.test(name) && value)
    : undefined;

  if (handler) {
    throw new Error(`Attribute ${handler[0]} on <${type}> would be lost: Preact does not render the attributes starting with "on". Add the behaviour with a script.`);
  }
};

export const withoutEventHandlers = <Rendered>(options: Options, render: () => Rendered): Rendered => {
  const initial = options.vnode;
  options.vnode = (vnode) => {
    failOnEventHandler(vnode);
    initial?.(vnode);
  };

  try {
    return render();
  } finally {
    options.vnode = initial;
  }
};
