import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {VIDEO} from './config/theme';
import {DURATION_FRAMES, FPS} from './lib/timeline';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="KenapaSulitBangunPagi"
    component={Main}
    durationInFrames={DURATION_FRAMES}
    fps={FPS}
    width={VIDEO.width}
    height={VIDEO.height}
  />
);
