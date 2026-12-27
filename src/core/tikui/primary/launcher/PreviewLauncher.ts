import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';
import { provideTikui } from '../../TikuiProvider';
import { preview } from '../preview/Preview';
import { failLaunch } from './LaunchFailure';

provideTikui(currentTikuiConfig());

(await preview()).fold({
  error: failLaunch,
  success: () => undefined,
});
