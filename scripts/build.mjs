import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadAndParseConfig } from '@cloudflare/config'
import {
  cleanBuildOutputDir,
  getWorkerBundleDir,
  writeAssets,
  writeRootConfig,
  writeWorkerConfig,
} from '@cloudflare/build-output-utils'
import * as esbuild from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

const env = {
  ...process.env,
  PATH: `${join(homedir(), '.local/bin')}:${process.env.PATH ?? ''}`,
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', env })
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed`)
  }
}

function hashFile(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex').slice(0, 10)
}

const hashedHistory = join(root, '.cache/c-history')

function stashHashedAssets() {
  const from = join(root, 'dist/static/c')
  if (!existsSync(from)) return
  mkdirSync(hashedHistory, { recursive: true })
  for (const file of readdirSync(from)) {
    copyFileSync(join(from, file), join(hashedHistory, file))
  }
}

function restoreHashedAssets(staticDir) {
  if (!existsSync(hashedHistory)) return
  const dest = join(staticDir, 'c')
  mkdirSync(dest, { recursive: true })
  for (const file of readdirSync(hashedHistory)) {
    const to = join(dest, file)
    if (!existsSync(to)) copyFileSync(join(hashedHistory, file), to)
  }
}

stashHashedAssets()
run(process.execPath, [join(root, 'scripts/make-icons.mjs')])
run(process.execPath, [join(root, 'scripts/make-receipt-photos.mjs')])
if (!existsSync(join(root, 'public/screenshots/timeline.png'))) {
  run(process.execPath, [join(root, 'scripts/placeholder-screenshots.mjs')])
}
run('one', ['export'])

const staticDir = join(root, 'dist/static')
if (!existsSync(join(staticDir, 'index.html'))) {
  throw new Error('one export did not write dist/static/index.html')
}

const publicFiles = [
  'manifest.webmanifest',
  'favicon.svg',
  'favicon-32.png',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  '_headers',
]
for (const file of publicFiles) {
  const from = join(root, 'public', file)
  if (existsSync(from)) copyFileSync(from, join(staticDir, file))
}
copyFileSync(join(root, 'scripts/sw.js'), join(staticDir, 'sw.js'))

const screenshotDir = join(root, 'public/screenshots')
mkdirSync(join(staticDir, 'screenshots'), { recursive: true })
for (const file of readdirSync(screenshotDir)) {
  if (file.endsWith('.png')) {
    copyFileSync(join(screenshotDir, file), join(staticDir, 'screenshots', file))
  }
}

const bust = {
  '/favicon.svg': `/favicon.svg?v=${hashFile(join(staticDir, 'favicon.svg'))}`,
  '/favicon-32.png': `/favicon-32.png?v=${hashFile(join(staticDir, 'favicon-32.png'))}`,
  '/icon-180.png': `/icon-180.png?v=${hashFile(join(staticDir, 'icon-180.png'))}`,
  '/icon-192.png': `/icon-192.png?v=${hashFile(join(staticDir, 'icon-192.png'))}`,
  '/icon-512.png': `/icon-512.png?v=${hashFile(join(staticDir, 'icon-512.png'))}`,
  '/manifest.webmanifest': `/manifest.webmanifest?v=${hashFile(join(staticDir, 'manifest.webmanifest'))}`,
  '/screenshots/timeline.png': `/screenshots/timeline.png?v=${hashFile(join(staticDir, 'screenshots/timeline.png'))}`,
  '/screenshots/new.png': `/screenshots/new.png?v=${hashFile(join(staticDir, 'screenshots/new.png'))}`,
  '/screenshots/detail.png': `/screenshots/detail.png?v=${hashFile(join(staticDir, 'screenshots/detail.png'))}`,
}

function rewrite(text) {
  let next = text
  for (const [from, to] of Object.entries(bust)) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    next = next.replace(new RegExp(`${escaped}(?:\\?v=[0-9a-f]+)*`, 'g'), to)
  }
  return next
}

function walkRewrite(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      walkRewrite(path)
      continue
    }
    if (!/\.(html|js|css|webmanifest|json)$/.test(entry.name)) continue
    writeFileSync(path, rewrite(readFileSync(path, 'utf8')))
  }
}

const pwaHead = [
  '<title>Receipts</title>',
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">',
  '<meta name="color-scheme" content="light dark">',
  '<meta name="theme-color" content="#f6f1e7" media="(prefers-color-scheme: light)">',
  '<meta name="theme-color" content="#121816" media="(prefers-color-scheme: dark)">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Receipts">',
  `<link rel="manifest" href="${bust['/manifest.webmanifest']}">`,
  `<link rel="apple-touch-icon" href="${bust['/icon-180.png']}">`,
  `<link rel="icon" href="${bust['/favicon.svg']}" type="image/svg+xml">`,
  `<link rel="icon" href="${bust['/favicon-32.png']}" sizes="32x32">`,
].join('')

function injectPwa(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) {
      injectPwa(path)
      continue
    }
    if (!entry.name.endsWith('.html')) continue
    const html = readFileSync(path, 'utf8')
    if (!html.includes('rel="manifest"')) {
      writeFileSync(path, html.replace('</head>', `${pwaHead}</head>`))
    }
  }
}

walkRewrite(staticDir)
injectPwa(staticDir)
restoreHashedAssets(staticDir)
stashHashedAssets()

await cleanBuildOutputDir(root)
const bundleDir = getWorkerBundleDir(root)
mkdirSync(bundleDir, { recursive: true })
await esbuild.build({
  absWorkingDir: root,
  entryPoints: ['src/worker.ts'],
  outfile: join(bundleDir, 'index.js'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  conditions: ['workerd', 'worker', 'browser'],
  mainFields: ['module', 'main'],
})

const parsed = await loadAndParseConfig(join(root, 'cloudflare.config.ts'), { isPreview: false })
if (!parsed.config.worker) {
  throw new Error('cloudflare.config.ts is missing worker')
}

await writeWorkerConfig({
  root,
  config: parsed.config.worker,
  manifest: {
    type: 'complete',
    mainModule: 'index.js',
    modules: {
      'index.js': { type: 'esm' },
    },
  },
})
await writeAssets({ root, sourceDirectory: staticDir })
await writeRootConfig({
  root,
  settings: {
    accountId: parsed.config.accountId,
    complianceRegion: parsed.config.complianceRegion,
  },
  buildContext: { isPreview: false },
  producer: { name: 'receipts-build', version: '1.0.0' },
})
