import React from "react";
import { AbsoluteFill, Img, random, staticFile, useCurrentFrame } from "remotion";

// Dithered navy gradient + a few slow, twinkling specks of light for depth.
export const Background: React.FC<{ dust?: number }> = ({ dust = 26 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Img src={staticFile("assets/bg-navy.png")} style={{ width: "100%", height: "100%" }} />
      {new Array(dust).fill(0).map((_, i) => {
        const r = (k: string) => random(`dust-${i}-${k}`);
        const size = 2 + r("s") * 4;
        const x = r("x") * 1080 + Math.sin(frame / (90 + r("p") * 60) + i) * 14;
        const y = ((r("y") * 2100 - frame * (0.15 + r("v") * 0.25)) % 2100 + 2100) % 2100 - 90;
        const twinkle = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(frame / (25 + r("t") * 30) + i * 2));
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: "#FFF8E7",
              opacity: twinkle * (0.4 + r("o") * 0.6),
              boxShadow: `0 0 ${size * 3}px rgba(255,248,231,0.8)`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
