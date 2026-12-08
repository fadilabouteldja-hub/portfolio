import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, cairo, softInOut } from "../theme";

type Props = {
  text: string;
  start: number;
  /** frame the fade-out ends; omit to stay until the end */
  end?: number;
  fadeFrames?: number;
  top: number;
  fontSize?: number;
  color?: string;
};

// Crisp right-to-left Cairo Bold line, revealed by a soft wipe from the right.
export const FadeText: React.FC<Props> = ({
  text,
  start,
  end,
  fadeFrames = 36,
  top,
  fontSize = 84,
  color = COLORS.white,
}) => {
  const frame = useCurrentFrame();
  const reveal = interpolate(frame, [start, start + fadeFrames * 1.4], [0, 1], {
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
  if (reveal <= 0 || fadeOut <= 0) return null;

  // RTL wipe: the mask's opaque part grows from right to left
  const edge = reveal * 140 - 20; // %
  const mask = `linear-gradient(to left, #000 ${edge - 20}%, transparent ${edge + 10}%)`;

  return (
    <div
      dir="rtl"
      lang="ar"
      style={{
        position: "absolute",
        left: 50,
        right: 50,
        top,
        textAlign: "center",
        fontFamily: `${cairo}, "Noto Color Emoji", sans-serif`,
        fontWeight: 700,
        fontSize,
        lineHeight: 1.45,
        color,
        opacity: fadeOut * interpolate(reveal, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
        transform: `translateY(${(1 - reveal) * 16}px)`,
        WebkitMaskImage: mask,
        maskImage: mask,
        textShadow: "0 2px 18px rgba(5,15,52,0.55), 0 0 42px rgba(255,248,231,0.22)",
      }}
    >
      {text}
    </div>
  );
};
