import { build } from 'esbuild'

const common = { bundle: true, logLevel: 'warning', legalComments: 'none' }
const script = { ...common, target: 'es2020' }
const page = { ...common, target: 'chrome103', format: 'iife', platform: 'browser' }

const bundles = [
  { ...script, entryPoints: ['src/client/main.ts'], outfile: 'omk_probe/dist/client.js', format: 'iife', platform: 'neutral' },
  { ...script, entryPoints: ['src/server/main.ts'], outfile: 'omk_probe/dist/server.js', format: 'cjs', platform: 'node' },
  { ...page, entryPoints: ['src/page/probe-page.ts'], outfile: 'omk_probe/web/page.js' },
  { ...script, entryPoints: ['src/peer/peer-client.ts'], outfile: 'omk_probe_b/dist/client.js', format: 'iife', platform: 'neutral' },
  { ...page, entryPoints: ['src/page/peer-page.ts'], outfile: 'omk_probe_b/web/page.js' },
]

await Promise.all(bundles.map((bundle) => build(bundle)))
