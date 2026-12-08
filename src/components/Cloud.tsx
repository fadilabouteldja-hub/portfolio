import React from "react";
import { COLORS } from "../theme";

// A soft cloud made of overlapping blurred circles.
// Coordinates are relative to the cloud's center.
const PUFFS: { x: number; y: number; r: number; o: number }[] = [
  // flat-ish base
  { x: -230, y: 70, r: 110, o: 0.95 },
  { x: -80, y: 85, r: 125, o: 1 },
  { x: 80, y: 85, r: 125, o: 1 },
  { x: 235, y: 72, r: 112, o: 0.95 },
  { x: -340, y: 95, r: 75, o: 0.85 },
  { x: 345, y: 98, r: 78, o: 0.85 },
  // billowing top
  { x: -150, y: -30, r: 130, o: 0.95 },
  { x: 40, y: -95, r: 170, o: 1 },
  { x: 200, y: -20, r: 125, o: 0.95 },
  { x: -60, y: -150, r: 105, o: 0.9 },
  { x: 140, y: -165, r: 95, o: 0.85 },
];

export const Cloud: React.FC<{ blur?: number }> = ({ blur = 18 }) => {
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}>
      {/* faint cream halo behind the puffs */}
      <div
        style={{
          position: "absolute",
          left: -420,
          top: -300,
          width: 840,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(closest-side, ${COLORS.cream}55, transparent)`,
          filter: `blur(${blur * 2}px)`,
        }}
      />
      {PUFFS.map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: p.x - p.r,
            top: p.y - p.r,
            width: p.r * 2,
            height: p.r * 2,
            borderRadius: "50%",
            background: `radial-gradient(circle at 45% 40%, ${COLORS.white} 55%, rgba(255,255,255,0.85) 100%)`,
            opacity: p.o,
            filter: `blur(${blur}px)`,
          }}
        />
      ))}
    </div>
  );
};
