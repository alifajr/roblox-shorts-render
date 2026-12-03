import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';

export interface CaptionCue {
  text: string;
  startFrame: number;
  endFrame: number;
  highlight?: boolean;
}

export const ShortsHUD: React.FC<{captions: CaptionCue[]}> = ({captions}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const active = captions.find((c) => frame >= c.startFrame && frame <= c.endFrame);
  if (!active) {
    return null;
  }

  const localFrame = Math.max(0, frame - active.startFrame);
  const pop = spring({
    frame: localFrame,
    fps,
    config: {damping: 14, stiffness: 280, mass: 0.45},
    from: 0.86,
    to: 1.0,
  });

  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div
        style={{
          position: 'absolute',
          top: '68%',
          left: 0,
          right: 0,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          padding: '0 48px',
          transform: `scale(${pop})`,
        }}
      >
        <span
          style={{
            fontFamily: '"Inter", "Segoe UI", "Arial Black", sans-serif',
            fontSize: active.highlight ? 88 : 76,
            fontWeight: 900,
            lineHeight: 1.08,
            textAlign: 'center',
            letterSpacing: '-0.01em',
            color: active.highlight ? '#FFE135' : '#FFFFFF',
            WebkitTextStroke: '15px #000000',
            paintOrder: 'stroke fill',
            textShadow: '0 8px 24px rgba(0, 0, 0, 0.85)',
            userSelect: 'none',
          }}
        >
          {active.text}
        </span>
      </div>
    </AbsoluteFill>
  );
};
