import {Config} from '@remotion/cli/config';

Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer((process.env.REMOTION_GL as 'angle') ?? 'angle');
Config.setDelayRenderTimeoutInMilliseconds(180000);
