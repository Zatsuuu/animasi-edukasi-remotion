import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Subtitles} from './components/graphics/Subtitles';
import {World} from './components/three/World';
import {loadLocalFonts} from './lib/fonts';
import {DURATION_SEC, voiceLevel} from './lib/timeline';
import {direct} from './scenes/director';
import {Overlays} from './scenes/overlays';
import {SFX} from './scenes/sfx';

loadLocalFonts();

export const Main: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps;
  const f = direct(t);
  const voice = voiceLevel(frame);

  return (
    <AbsoluteFill style={{background: '#000'}}>
      <World shot={f.shot} pose={f.pose} state={f.world} voice={voice} />
      <Overlays f={f} />
      <Subtitles t={t} />

      {/* Suara narator ElevenLabs asli, tanpa diubah/dipotong */}
      <Audio src={staticFile('audio/narration.mp3')} volume={1} />

      {/* Musik latar: pelan, mengecil saat narator bicara, fade in/out */}
      <Audio
        src={staticFile('audio/music.wav')}
        loop
        volume={(fr) => {
          const tt = fr / fps;
          const fadeIn = Math.min(1, tt / 1.5);
          const fadeOut = Math.min(1, Math.max(0, (DURATION_SEC - tt) / 2.0));
          return 0.16 * fadeIn * fadeOut * (1 - 0.45 * voiceLevel(fr));
        }}
      />

      {SFX.map((s, i) => (
        <Sequence key={i} from={Math.round(s.at * fps)} layout="none">
          <Audio src={staticFile(`sfx/${s.file}`)} volume={s.vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
