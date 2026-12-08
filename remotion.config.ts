import { Config } from "@remotion/cli/config";

// Maximum-clarity output for Instagram
Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(12);
Config.setOverwriteOutput(true);

// Uncomment if Remotion can't download its own headless browser on your machine:
// Config.setBrowserExecutable("/path/to/chrome-headless-shell");
