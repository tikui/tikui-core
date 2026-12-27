export const failLaunch = ({ message }: Error): void => {
  console.error(message);
  process.exitCode = 1;
};
