import React from "react";
import { useCurrentFrame } from "remotion";
import { COLORS, VIDEO } from "../theme";

// Gentle, slowly undulating whipped-cream folds in cream tones.
const wavePath = (
  y: number,
  amp: number,
  wavelength: number,
  phase: number,
  thickness: number
) => {
  const W = VIDEO.width + 400;
  const step = 20;
  const top: string[] = [];
  const bottom: string[] = [];
  for (let x = -200; x <= W; x += step) {
    const s = Math.sin((x / wavelength) * Math.PI * 2 + phase);
    const s2 = Math.sin((x / (wavelength * 1.7)) * Math.PI * 2 - phase * 0.6);
    const yy = y + s * amp + s2 * amp * 0.35;
    top.push(`${x},${yy}`);
    bottom.unshift(`${x},${yy + thickness * (0.7 + 0.3 * (s2 + 1) / 2)}`);
  }
  return `M${top.join(" L")} L${bottom.join(" L")} Z`;
};

const FOLDS = [
  { y: 260, amp: 40, wl: 900, speed: 0.012, th: 120, phase: 0 },
  { y: 620, amp: 55, wl: 1100, speed: -0.009, th: 150, phase: 1.3 },
  { y: 980, amp: 45, wl: 820, speed: 0.011, th: 130, phase: 2.6 },
  { y: 1340, amp: 60, wl: 1200, speed: -0.008, th: 160, phase: 0.7 },
  { y: 1700, amp: 42, wl: 950, speed: 0.01, th: 120, phase: 2.0 },
];

export const CreamFolds: React.FC<{ opacity: number; drift: number }> = ({
  opacity,
  drift,
}) => {
  const frame = useCurrentFrame();
  if (opacity <= 0) return null;
  return (
    <svg
      width={VIDEO.width}
      height={VIDEO.height}
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        transform: `translateY(${drift}px) scale(${1 + drift * -0.0004})`,
      }}
    >
      <defs>
        <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <filter id="softer" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <linearGradient id="creamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={COLORS.cream} />
          <stop offset="70%" stopColor="#FCEFD4" />
          <stop offset="100%" stopColor={COLORS.cream} stopOpacity="0.2" />
        </linearGradient>
      </defs>
      {FOLDS.map((f, i) => {
        const phase = f.phase + frame * f.speed;
        return (
          <g key={i}>
            {/* warm shadow under the fold gives it depth */}
            <path
              d={wavePath(f.y + 26, f.amp, f.wl, phase, f.th * 0.6)}
              fill="rgba(214,184,138,0.22)"
              filter="url(#softer)"
            />
            <path
              d={wavePath(f.y, f.amp, f.wl, phase, f.th)}
              fill="url(#creamGrad)"
              filter="url(#soft)"
            />
            {/* soft highlight along the crest */}
            <path
              d={wavePath(f.y - 6, f.amp, f.wl, phase, 18)}
              fill="rgba(255,255,255,0.9)"
              filter="url(#soft)"
            />
          </g>
        );
      })}
    </svg>
  );
};
