import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Castle 2030 keeps Nitron's INTERNET permission for encrypted phone pairing,
// while disallowing clear-text traffic and redirecting Android sidecars to a
// project-local cache variable.
const cliPath = resolve('node_modules/nitron/dist/cli.js');
let source = await readFile(cliPath, 'utf8');

source = source.replace(
  'android:usesCleartextTraffic="true"',
  'android:usesCleartextTraffic="false"'
);

// Nitron 1.3.0 reads statusBar:false but does not apply it to its generated
// manifest. Use Android's built-in fullscreen theme; the responsive Web UI
// remains safe when a device or gesture-navigation policy keeps system bars.
source = source.replace(
  'android:hardwareAccelerated="true"\n        android:usesCleartextTraffic="false">',
  'android:hardwareAccelerated="true"\n        android:usesCleartextTraffic="false"\n        android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen">'
);

const originalCache = 'const cacheDir = join4(homedir(), ".nitron", "android");';
const localCache = 'const cacheDir = process.env.NITRON_CACHE_DIR ? resolve3(process.env.NITRON_CACHE_DIR) : join4(homedir(), ".nitron", "android");';
source = source.split(originalCache).join(localCache);

await writeFile(cliPath, source);
console.log('Prepared the Castle 2030 Android build pipeline.');
