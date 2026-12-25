import { currentTikuiConfig } from '../../secondary/config/TikuiConfigLoader';
import { provideTikui } from '../../TikuiProvider';
import { preview } from '../preview/Preview';

provideTikui(currentTikuiConfig());

preview();
