import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';
import { provideTikui } from '../../TikuiProvider';
import { buildAssets } from '../build/AssetsBuild';

provideTikui(currentTikuiConfig());

buildAssets().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
