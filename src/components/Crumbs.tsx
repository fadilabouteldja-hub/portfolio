import React from "react";
import { Img, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { VIDEO, softInOut } from "../theme";

// Dark chocolate-cookie crumbs falling slowly, with powdered-sugar dust.
export const Crumbs: React.FC<{ start: number; count?: number; sugar?: number; seed?: string }> = ({
  start,
  count = 14,
  sugar = 40,
  seed = "crumbs",
}) => {
  const frame = useCurrentFrame();
  const t = frame - start;
  if (t < 0) return null;

  return (
    <>
      {new Array(sugar).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}-sugar-${i}-${k}`);
        const local = t - r("d") * 120;
        if (local < 0) return null;
        const size = 2 + r("s") * 3.5;
        const x = 80 + r("x") * (VIDEO.width - 160) + Math.sin(local / (35 + r("w") * 25) + i) * 22;
        const y = -20 + local * (0.9 + r("v") * 1.1);
        const op = interpolate(local, [0, 40], [0, 0.85], { extrapolateRight: "clamp" });
        return (
          <div
            key={`s${i}`}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: "#FFFFFF",
              opacity: op * (0.5 + 0.5 * Math.sin(local / 12 + i) ** 2),
              boxShadow: "0 0 6px rgba(255,255,255,0.7)",
            }}
          />
        );
      })}
      {new Array(count).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}-${i}-${k}`);
        const local = t - r("delay") * 100;
        if (local < 0) return null;
        const near = r("near") > 0.8; // a couple of larger crumbs closer to camera
        const size = near ? 56 + r("s") * 20 : 18 + r("s") * 22;
        const x = 100 + r("x") * (VIDEO.width - 200);
        const speed = (near ? 3.6 : 2.0) + r("v") * 1.6;
        const y = -size + local * speed;
        const sway = Math.sin(local / (45 + r("sw") * 30) + r("ph") * 6) * (12 + r("amp") * 16);
        const rot = r("r0") * 360 + local * (r("rs") - 0.5) * 1.4;
        const opacity = interpolate(local, [0, 24], [0, 1], { extrapolateRight: "clamp", easing: softInOut });
        return (
          <Img
            key={i}
            src={staticFile(`assets/crumb-${i % 6}.png`)}
            style={{
              position: "absolute",
              left: x + sway,
              top: y,
              width: size,
              height: size,
              transform: `rotate(${rot}deg)`,
              opacity,
              filter: "drop-shadow(0 4px 6px rgba(0,0,0,0.35))",
            }}
          />
        );
      })}
    </>
  );
};
