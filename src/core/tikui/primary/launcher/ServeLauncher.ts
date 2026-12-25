import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';
import { provideTikui } from '../../TikuiProvider';
import { serve } from '../serve/Serve';

provideTikui(currentTikuiConfig());

await serve();
