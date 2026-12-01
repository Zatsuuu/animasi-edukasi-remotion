import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {prepareAll} from './prepare';
import {log, P} from './lib/util';

(async () => {
  await prepareAll({forceSubtitles: false});
  log.step('Membuka Remotion Studio (preview) — tekan Ctrl+C untuk keluar');
  const cli = path.join(P.root, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
  const args = ['studio', 'src/index.ts'];
  if (process.env.REMOTION_BROWSER_EXECUTABLE) args.push(`--browser-executable=${process.env.REMOTION_BROWSER_EXECUTABLE}`);
  spawnSync(process.execPath, [cli, ...args], {stdio: 'inherit', cwd: P.root});
})().catch((e) => {
  log.fail(e.message);
  process.exit(1);
});
