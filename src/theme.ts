import { Easing, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";

// Google Font "Cairo" Bold, bundled in public/fonts so renders work offline.
export const cairo = "Cairo";

const ARABIC_RANGE =
  "U+0600-06FF, U+0750-077F, U+0870-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC";
const LATIN_RANGE =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

loadFont({
  family: cairo,
  url: staticFile("fonts/Cairo-Bold-arabic.woff2"),
  weight: "700",
  unicodeRange: ARABIC_RANGE,
});
loadFont({
  family: cairo,
  url: staticFile("fonts/Cairo-Bold-latin.woff2"),
  weight: "700",
  unicodeRange: LATIN_RANGE,
});

export const COLORS = {
  navy: "#0B1E5B",
  white: "#FFFFFF",
  cream: "#FFF8E7",
  crumb: "#3B2418",
};

export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 30,
  durationInFrames: 20 * 30,
};

// Soft, slow easing curves only: nothing snappy.
export const softInOut = Easing.bezier(0.45, 0, 0.55, 1);
export const softOut = Easing.bezier(0.25, 0.1, 0.25, 1);

export const sec = (s: number) => Math.round(s * VIDEO.fps);
