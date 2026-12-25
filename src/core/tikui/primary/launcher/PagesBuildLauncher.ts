import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';
import { provideTikui } from '../../TikuiProvider';
import { buildPages } from '../build/PagesBuild';

provideTikui(currentTikuiConfig());

buildPages().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
