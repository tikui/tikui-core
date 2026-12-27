import { once } from 'node:events';
import type { Server } from 'node:net';
import { Result } from '#generic/functional/Result';

export interface PortSetting {
  setting: 'port' | 'reloadPort';
  port: number;
}

const toListenError = ({ setting, port }: PortSetting, cause: NodeJS.ErrnoException): Error => {
  if (cause.code === 'EADDRINUSE') {
    return new Error(`Port ${port} is already in use: free it or change "${setting}" in tikuiconfig.json`, { cause });
  }

  return new Error(`Port ${port} can not be used, check "${setting}" in tikuiconfig.json: ${cause.message}`, { cause });
};

export const listen = async <Listening extends Server>(server: Listening, portSetting: PortSetting): Promise<Result<Error, Listening>> => {
  server.listen({ port: portSetting.port });

  return once(server, 'listening').then(
    () => Result.success<Error, Listening>(server),
    (cause: NodeJS.ErrnoException) => Result.error<Error, Listening>(toListenError(portSetting, cause)),
  );
};
