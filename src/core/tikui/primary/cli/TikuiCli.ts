#!/usr/bin/env node

import concurrently, { CloseEvent, ConcurrentlyCommandInput } from 'concurrently';
import path from 'node:path';
import { rimrafSync } from 'rimraf';
import { Command } from 'commander';
import fs from 'node:fs';
import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';

const config = currentTikuiConfig();

const BUILD_DIR = path.resolve(import.meta.dirname, '..', 'dist');

const SASS_CACHE = `npx sass "${config.src}":"${config.cache}" -s expanded --watch`;
const SASS_CACHE_ENV = {
  SASS_PATH: [config.nodeModules, process.env.SASS_PATH].filter(Boolean).join(path.delimiter),
};
const EXPRESS_SERVE = `node "${path.resolve(BUILD_DIR, 'express.js')}"`;
const SASS_BUILD = `npx sass -I "${config.nodeModules}" "${config.src}":"${config.dist}" -s compressed --source-map --embed-sources`;
const ASSETS_BUILD = `node "${path.resolve(BUILD_DIR, 'assets-build.js')}"`;
const PAGES_BUILD = `node "${path.resolve(BUILD_DIR, 'pages-build.js')}"`;
const EXPRESS_PREVIEW = `node "${path.resolve(BUILD_DIR, 'preview.js')}"`;

const failuresOf = (errors: unknown): unknown => {
  if (!Array.isArray(errors)) {
    return errors;
  }

  return errors
    .filter(({ killed }: CloseEvent) => !killed)
    .map(({ command, exitCode }: CloseEvent) => `${command.name} exited with code ${exitCode}`)
    .join(', ');
};

const filterInterruptionErrorFor = (subject: string) => async (errors: unknown) => {
  if (Array.isArray(errors) && errors.every(error => error.exitCode === 'SIGINT')) {
    console.log(`${subject} exited normally by interruption.`);

    return;
  }

  console.error(`${subject} failed with following errors:`, failuresOf(errors));
  process.exit(1);
};

const launchFor = (subject: string, ...commands: ConcurrentlyCommandInput[]) => async () => {
  console.log(`${subject} in progress, please use Ctrl-C to exit.`);
  const { result } = concurrently(commands, { killOthersOn: 'failure' });
  await result.then().catch(filterInterruptionErrorFor(subject));
}

const serve = launchFor(
  'Serve',
  { command: SASS_CACHE, name: 'scss', env: SASS_CACHE_ENV },
  { command: EXPRESS_SERVE, name: 'express' },
);

const preview = launchFor('Preview', { command: EXPRESS_PREVIEW, name: 'express' });

const ordered = (...commands: string[]) => commands.join(' && ');

const build = () => {
  console.log(`Building on ${config.dist} directory.`);
  rimrafSync(config.dist);
  fs.mkdirSync(config.dist, {
    recursive: true,
  });
  const { result } = concurrently([
    { command: SASS_BUILD, name: 'scss' },
    { command: ordered(ASSETS_BUILD, PAGES_BUILD), name: 'pages' },
  ]);
  result.then().catch((executions: CloseEvent[]): void => {
    const firstCode = executions
      .map((execution) => execution.exitCode)
      .find((code): code is number => typeof code === 'number' && code > 0);
    console.error('Build failed, first error code found:', firstCode);
    return process.exit(firstCode);
  });
};

const clear = () => {
  console.log(`Clearing ${config.cache} directory.`);
  rimrafSync(config.cache);
};

const program = new Command();

program
  .command('serve')
  .action(serve);

program
  .command('preview')
  .action(preview);

program
  .command('build')
  .action(build);

program
  .command('clear')
  .action(clear);

program
  .name('tikui')
  .parse(process.argv);
