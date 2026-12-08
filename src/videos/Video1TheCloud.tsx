import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Cloud } from "../components/Cloud";
import { CreamFolds } from "../components/CreamFolds";
import { Crumbs } from "../components/Crumbs";
import { FadeText } from "../components/FadeText";
import { Logo } from "../components/Logo";
import { COLORS, VIDEO, sec, softInOut } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Video 1: "The Cloud"
// 0-7s   cloud drifts in from the left and breathes
// 7-14s  slow camera push into the cloud; whipped-cream folds appear
// 14-20s fade back to navy, crumbs fall, "قريباً" + logo
export const Video1TheCloud: React.FC = () => {
  const frame = useCurrentFrame();

  const cx = VIDEO.width / 2;
  const cy = 900;

  // 0-7s: drift from off-screen left to center
  const driftX = interpolate(frame, [0, sec(7)], [-420, cx], {
    ...clamp,
    easing: softInOut,
  });
  const bobY = Math.sin(frame / 55) * 10;

  // breathing between 1.00 and 1.05 (4s cycle)
  const breathe = 1 + 0.025 * (1 - Math.cos((frame / sec(4)) * Math.PI * 2));

  // 7-14s: zoom. Exponential so the push feels even and calm.
  const zoomP = interpolate(frame, [sec(7), sec(14)], [0, 1], {
    ...clamp,
    easing: softInOut,
  });
  const zoom = Math.pow(10, zoomP);

  // the screen settles into soft white as we get inside the cloud
  const whiteFill = interpolate(frame, [sec(10), sec(13.2)], [0, 1], {
    ...clamp,
    easing: softInOut,
  });
  const foldsIn = interpolate(frame, [sec(10.5), sec(13.5)], [0, 0.95], {
    ...clamp,
    easing: softInOut,
  });
  const foldsDrift = interpolate(frame, [sec(10.5), sec(15.5)], [60, -40], clamp);

  // 14-15.5s: the whole cloud world dissolves back to navy
  const worldOpacity = interpolate(frame, [sec(14), sec(15.6)], [1, 0], {
    ...clamp,
    easing: softInOut,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.navy, overflow: "hidden" }}>
      {/* soft depth in the navy */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 50% 47%, rgba(40,70,150,0.35), rgba(11,30,91,0) 70%)",
        }}
      />

      {worldOpacity > 0 && (
        <AbsoluteFill style={{ opacity: worldOpacity }}>
          {/* camera: scales around the screen point where the cloud rests */}
          <AbsoluteFill
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: `${cx}px ${cy}px`,
            }}
          >
            <div
              style={{
                position: "absolute",
                left: driftX,
                top: cy + bobY * (1 - zoomP),
                transform: `scale(${breathe})`,
              }}
            >
              <Cloud />
            </div>
          </AbsoluteFill>

          <AbsoluteFill
            style={{
              opacity: whiteFill,
              background: `radial-gradient(ellipse at 50% 48%, ${COLORS.white} 40%, ${COLORS.cream} 100%)`,
            }}
          />
          <CreamFolds opacity={foldsIn} drift={foldsDrift} />
        </AbsoluteFill>
      )}

      <Crumbs start={sec(14.4)} count={12} />

      <FadeText text="شيء خفيف جاي… ☁️" start={sec(3)} end={sec(6.8)} top={1320} fontSize={84} />
      <FadeText text="قريباً" start={sec(16)} top={800} fontSize={140} fadeFrames={40} />
      <Logo start={sec(16.6)} width={280} bottom={190} />
    </AbsoluteFill>
  );
};
