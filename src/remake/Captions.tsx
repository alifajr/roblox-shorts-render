import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export interface CapCue {
  text: string;
  startFrame: number;
  endFrame: number;
  highlight?: boolean;
}

export interface LineCue {
  id: string;
  beat: string;
  text: string;
  startFrame: number;
  endFrame: number;
}

const Chunk: React.FC<{cue: CapCue; fontSize: number}> = ({cue, fontSize}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const local = Math.max(0, frame - cue.startFrame);
  const pop = spring({
    frame: local,
    fps,
    config: {damping: 14, stiffness: 280, mass: 0.45},
    from: 0.86,
    to: 1.0,
  });
  return (
    <span
      style={{
        fontFamily: '"Inter", "Segoe UI", "Arial Black", sans-serif',
        fontSize: cue.highlight ? fontSize * 1.16 : fontSize,
        fontWeight: 900,
        lineHeight: 1.08,
        textAlign: 'center',
        letterSpacing: '-0.01em',
        color: cue.highlight ? '#FFE135' : '#FFFFFF',
        WebkitTextStroke: '15px #000000',
        paintOrder: 'stroke fill',
        textShadow: '0 8px 24px rgba(0,0,0,0.85)',
        transform: `scale(${pop})`,
        display: 'inline-block',
        userSelect: 'none',
      }}
    >
      {cue.text}
    </span>
  );
};

/** Jar-style single-layer karaoke: one chunk at a time, low in frame (~85%). */
export const KaraokeHUD: React.FC<{captions: CapCue[]}> = ({captions}) => {
  const frame = useCurrentFrame();
  const active = captions.find((c) => frame >= c.startFrame && frame <= c.endFrame);
  if (!active) return null;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: '81%',
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          padding: '0 44px',
        }}
      >
        <Chunk cue={active} fontSize={68} />
      </div>
    </AbsoluteFill>
  );
};

/** Two-layer captions: full current sentence in a top strip + the big
 *  karaoke emphasis chunk low in frame. */
export const TwoLayerHUD: React.FC<{lines: LineCue[]; captions: CapCue[]}> = ({lines, captions}) => {
  const frame = useCurrentFrame();
  const line = lines.find((l) => frame >= l.startFrame && frame <= l.endFrame);
  const active = captions.find((c) => frame >= c.startFrame && frame <= c.endFrame);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {line && (
        <div
          style={{
            position: 'absolute',
            top: '4.2%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            padding: '0 36px',
          }}
        >
          <div
            style={{
              backgroundColor: 'rgba(10,10,14,0.62)',
              borderRadius: 20,
              padding: '14px 26px',
              maxWidth: '94%',
            }}
          >
            <span
              style={{
                fontFamily: '"Inter", "Segoe UI", Arial, sans-serif',
                fontSize: 39,
                fontWeight: 700,
                lineHeight: 1.28,
                textAlign: 'center',
                color: '#FFFFFF',
                display: 'block',
                userSelect: 'none',
              }}
            >
              {line.text}
            </span>
          </div>
        </div>
      )}
      {active && (
        <div
          style={{
            position: 'absolute',
            top: '76%',
            left: 0,
            right: 0,
            display: 'flex',
            justifyContent: 'center',
            padding: '0 44px',
          }}
        >
          <Chunk cue={active} fontSize={84} />
        </div>
      )}
    </AbsoluteFill>
  );
};
