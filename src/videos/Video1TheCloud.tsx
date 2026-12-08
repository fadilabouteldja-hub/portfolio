import React from "react";
import { AbsoluteFill, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Background } from "../components/Background";
import { Crumbs } from "../components/Crumbs";
import { FadeText } from "../components/FadeText";
import { Logo } from "../components/Logo";
import { COLORS, VIDEO, sec, softInOut } from "../theme";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = { ...clamp, easing: softInOut };

const CLOUD_W = 900;
const CLOUD_H = CLOUD_W * (1300 / 2000);

// Video 1: "The Cloud"
// 0-7s   a cloud drifts in from the left and breathes
// 7-14s  slow camera push into the cloud; a glossy cream swirl appears
// 14-20s fade back to navy, cookie crumbs + sugar dust fall, "قريباً" + logo
export const Video1TheCloud: React.FC = () => {
  const frame = useCurrentFrame();
  const cx = VIDEO.width / 2;
  const cy = 880;

  const driftX = interpolate(frame, [0, sec(7)], [-620, 0], ease);
  const bobY = Math.sin(frame / 60) * 8;
  const breathe = 1 + 0.025 * (1 - Math.cos((frame / sec(4)) * Math.PI * 2)); // 1.00-1.05

  // camera push (exponential so it feels even)
  const zoomP = interpolate(frame, [sec(7), sec(13)], [0, 1], ease);
  const zoom = Math.pow(14, zoomP);
  const zoomOriginY = cy - 40; // centre of the cloud body, so it fills the frame

  // mist veils passing the camera as we enter
  const mist = (from: number, to: number) => {
    const p = interpolate(frame, [sec(from), sec(to)], [0, 1], clamp);
    return {
      scale: 0.9 + p * 2.6,
      opacity: Math.sin(Math.PI * p) * 0.85,
    };
  };
  const m1 = mist(8.8, 12.2);
  const m2 = mist(9.8, 13.4);

  const whiteFill = interpolate(frame, [sec(9.6), sec(11.8)], [0, 1], ease);
  const creamIn = interpolate(frame, [sec(11.2), sec(13.2)], [0, 1], ease);
  const creamScale = interpolate(frame, [sec(11.6), sec(15.6)], [1.2, 1.07], ease);
  const creamY = interpolate(frame, [sec(11.6), sec(15.6)], [40, -30], clamp);

  // 14-16s: we drop out of the bottom of the cloud: it lifts away, revealing navy
  const exitP = interpolate(frame, [sec(14), sec(16)], [0, 1], ease);
  const exitY = -exitP * 2300;
  const worldOpacity = interpolate(frame, [sec(15.2), sec(16)], [1, 0], ease);
  const distant = interpolate(frame, [0, sec(2)], [0, 0.3], ease) * (1 - zoomP);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.navy, overflow: "hidden" }}>
      <Background />

      {worldOpacity > 0 && (
        <AbsoluteFill
          style={{
            opacity: worldOpacity,
            transform: `translateY(${exitY}px)`,
            // soft, cloud-like underside while lifting away
            WebkitMaskImage:
              exitP > 0 ? "linear-gradient(to bottom, #000 0%, #000 82%, rgba(0,0,0,0.55) 92%, transparent 100%)" : undefined,
            maskImage:
              exitP > 0 ? "linear-gradient(to bottom, #000 0%, #000 82%, rgba(0,0,0,0.55) 92%, transparent 100%)" : undefined,
          }}
        >
          {/* a far-away cloud for depth */}
          {distant > 0 && (
            <Img
              src={staticFile("assets/cloud-small.png")}
              style={{
                position: "absolute",
                width: 420,
                left: 600 - frame * 0.12,
                top: 300,
                opacity: distant,
              }}
            />
          )}

          {/* camera */}
          <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${cx}px ${zoomOriginY}px` }}>
            {/* soft cream halo */}
            <div
              style={{
                position: "absolute",
                left: cx - 620 + driftX,
                top: cy - 480,
                width: 1240,
                height: 960,
                borderRadius: "50%",
                background: "radial-gradient(closest-side, rgba(255,248,231,0.22), rgba(255,248,231,0) 70%)",
                transform: `scale(${breathe})`,
              }}
            />
            <Img
              src={staticFile("assets/cloud.png")}
              style={{
                position: "absolute",
                width: CLOUD_W,
                height: CLOUD_H,
                left: cx - CLOUD_W / 2 + driftX,
                top: cy - CLOUD_H * 0.55 + bobY * (1 - zoomP),
                transform: `scale(${breathe})`,
                transformOrigin: "50% 60%",
                // inside the cloud everything turns luminous, never grey
                filter: zoomP > 0 ? `brightness(${1 + 0.18 * zoomP})` : undefined,
              }}
            />
          </AbsoluteFill>

          {[m1, m2].map((m, i) =>
            m.opacity > 0.001 ? (
              <Img
                key={i}
                src={staticFile(`assets/mist-${i + 1}.png`)}
                style={{
                  position: "absolute",
                  width: 1400,
                  height: 1400,
                  left: cx - 700,
                  top: cy - 700,
                  opacity: m.opacity,
                  transform: `scale(${m.scale}) rotate(${i ? -8 : 6}deg)`,
                }}
              />
            ) : null
          )}

          {whiteFill > 0 && (
            <AbsoluteFill
              style={{
                opacity: whiteFill,
                background: `radial-gradient(ellipse at 50% 46%, #FFFFFF 35%, ${COLORS.cream} 100%)`,
              }}
            />
          )}

          {/* glossy spoon swirl of ivory cream, slowly turning and settling */}
          <Sequence from={sec(11.2)} durationInFrames={150} layout="none">
            <AbsoluteFill
              style={{
                opacity: creamIn,
                transform: `translateY(${creamY}px) scale(${creamScale})`,
              }}
            >
              <OffthreadVideo
                src={staticFile("assets/cream-swirl.mp4")}
                muted
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </AbsoluteFill>
          </Sequence>
        </AbsoluteFill>
      )}

      <Crumbs start={sec(14.6)} count={14} sugar={46} />

      <FadeText text="شيء خفيف جاي… ☁️" start={sec(3)} end={sec(6.8)} top={1300} fontSize={88} />
      <FadeText text="قريباً" start={sec(16)} top={780} fontSize={150} fadeFrames={40} />
      <Logo start={sec(16.6)} width={300} bottom={190} />
    </AbsoluteFill>
  );
};
