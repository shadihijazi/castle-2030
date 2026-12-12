import { build } from 'esbuild';

// Bundle both TV and phone-controller runtimes. The same files work on GitHub
// Pages, smart-TV browsers and Android's file-backed WebView.
const shared = {
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome88'],
  legalComments: 'none',
  sourcemap: false,
  minify: false
};

await Promise.all([
  build({
    ...shared,
    entryPoints: ['web/game.js'],
    outfile: 'web/game.bundle.js',
    banner: { js: '/* Castle 2030 v2.0.1 TV runtime — generated from web/game.js */' }
  }),
  build({
    ...shared,
    entryPoints: ['web/controller.js'],
    outfile: 'web/controller.bundle.js',
    banner: { js: '/* Castle 2030 v2.0.1 phone controller — generated from web/controller.js */' }
  })
]);

console.log('✓ Bundled the TV game and phone-controller runtimes.');
