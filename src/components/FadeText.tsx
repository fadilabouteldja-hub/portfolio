import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, cairo, softInOut } from "../theme";

type Props = {
  text: string;
  /** frame the fade-in starts */
  start: number;
  /** frame the fade-out ends; omit to stay until the end */
  end?: number;
  fadeFrames?: number;
  top: number;
  fontSize?: number;
  color?: string;
};

// Right-to-left Cairo Bold line that fades and drifts up a few pixels.
export const FadeText: React.FC<Props> = ({
  text,
  start,
  end,
  fadeFrames = 30,
  top,
  fontSize = 78,
  color = COLORS.white,
}) => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [start, start + fadeFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: softInOut,
  });
  const fadeOut =
    end === undefined
      ? 1
      : interpolate(frame, [end - fadeFrames, end], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: softInOut,
        });
  const opacity = Math.min(fadeIn, fadeOut);
  if (opacity <= 0) return null;

  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top,
        textAlign: "center",
        fontFamily: `${cairo}, "Noto Color Emoji", sans-serif`,
        fontWeight: 700,
        fontSize,
        lineHeight: 1.4,
        color,
        opacity,
        transform: `translateY(${(1 - fadeIn) * 18}px)`,
        filter: `blur(${(1 - opacity) * 6}px)`,
        textShadow: "0 0 40px rgba(255,248,231,0.25)",
      }}
    >
      {text}
    </div>
  );
};
