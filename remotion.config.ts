import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(18);
Config.setOverwriteOutput(true);

// Uncomment if Remotion can't download its own headless browser on your machine:
// Config.setBrowserExecutable("/path/to/chrome-headless-shell");
