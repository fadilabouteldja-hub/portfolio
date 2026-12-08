import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { softInOut } from "../theme";

export const Logo: React.FC<{ start: number; width?: number; bottom?: number }> = ({
  start,
  width = 300,
  bottom = 170,
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [start, start + 36], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: softInOut,
  });
  if (opacity <= 0) return null;
  return (
    <Img
      src={staticFile("logo.png")}
      style={{
        position: "absolute",
        width,
        left: "50%",
        bottom,
        transform: `translateX(-50%) translateY(${(1 - opacity) * 14}px)`,
        opacity,
      }}
    />
  );
};
