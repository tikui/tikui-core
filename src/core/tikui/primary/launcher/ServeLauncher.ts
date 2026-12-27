import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';
import { provideTikui } from '../../TikuiProvider';
import { serve } from '../serve/Serve';
import { failLaunch } from './LaunchFailure';

provideTikui(currentTikuiConfig());

(await serve()).fold({
  error: failLaunch,
  success: () => undefined,
});
