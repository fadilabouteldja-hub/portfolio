import React from "react";
import { Composition } from "remotion";
import { VIDEO } from "./theme";
import { Video1TheCloud } from "./videos/Video1TheCloud";

// One composition per Reel, so each can be rendered on its own.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Video1-TheCloud"
        component={Video1TheCloud}
        width={VIDEO.width}
        height={VIDEO.height}
        fps={VIDEO.fps}
        durationInFrames={VIDEO.durationInFrames}
      />
    </>
  );
};
