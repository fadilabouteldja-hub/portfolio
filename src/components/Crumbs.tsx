import React from "react";
import { interpolate, random, useCurrentFrame } from "remotion";
import { COLORS, VIDEO, softInOut } from "../theme";

// A few small dark-brown crumbs falling slowly, with a gentle sway.
export const Crumbs: React.FC<{ start: number; count?: number; seed?: string }> = ({
  start,
  count = 12,
  seed = "crumbs",
}) => {
  const frame = useCurrentFrame();
  const t = frame - start;
  if (t < 0) return null;

  return (
    <>
      {new Array(count).fill(0).map((_, i) => {
        const r = (k: string) => random(`${seed}-${i}-${k}`);
        const delay = r("delay") * 90; // staggered over 3s
        const local = t - delay;
        if (local < 0) return null;
        const size = 8 + r("size") * 14;
        const x = 120 + r("x") * (VIDEO.width - 240);
        const speed = 2.2 + r("speed") * 2.2; // px per frame: slow
        const y = -40 + local * speed;
        const sway = Math.sin(local / (40 + r("sw") * 30) + r("ph") * 6) * (14 + r("amp") * 18);
        const rot = r("rot0") * 360 + local * (r("rs") - 0.5) * 1.6;
        const opacity = interpolate(local, [0, 30], [0, 0.95], {
          extrapolateRight: "clamp",
          easing: softInOut,
        });
        // irregular crumb shape
        const br = `${40 + r("a") * 30}% ${50 + r("b") * 30}% ${40 + r("c") * 30}% ${50 + r("d") * 30}% / ${45 + r("e") * 30}% ${40 + r("f") * 30}% ${55 + r("g") * 25}% ${45 + r("h") * 30}%`;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + sway,
              top: y,
              width: size,
              height: size * (0.75 + r("ar") * 0.4),
              borderRadius: br,
              background: `radial-gradient(circle at 35% 30%, #6B4530, ${COLORS.crumb} 70%)`,
              transform: `rotate(${rot}deg)`,
              opacity,
              filter: `blur(${r("blur") < 0.3 ? 1.5 : 0.4}px)`,
              boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
            }}
          />
        );
      })}
    </>
  );
};
