import {checkAssets, prepareAudio, prepareSubtitles} from './prepare';
import {log} from './lib/util';

(async () => {
  checkAssets();
  const audio = prepareAudio();
  await prepareSubtitles(audio, {forceSubtitles: true});
})().catch((e) => {
  log.fail(e.message);
  process.exit(1);
});
