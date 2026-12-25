import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { TikuiConfig } from '#core/tikui/domain/TikuiConfig';
import { sassRenderer } from '#core/tikui/secondary/sass/SassRenderer';
import { temporaryProject } from '../../../../TikuiFixture';

describe('SassRenderer', () => {
  it('should compile a style importing from the project modules', () => {
    const project = temporaryProject({
      'src/style.scss': '@use "external/color";\np { color: color.$main; }',
      'node_modules/external/_color.scss': '$main: #59c;',
    });

    expect(sassRenderer(TikuiConfig.of({ project }))(path.resolve(project, 'src', 'style.scss'))).toBe('p {\n  color: #59c;\n}');
  });
});
