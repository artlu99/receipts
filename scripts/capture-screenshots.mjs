import { spawn, spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const env = {
  ...process.env,
  PATH: `${join(homedir(), '.local/bin')}:${process.env.PATH ?? ''}`,
}

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', env })
  if (result.status !== 0) throw new Error(`${command} ${args.join(' ')} failed`)
}

function capture(path) {
  let lastError = ''
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = spawnSync('one', ['capture', path, '--url', 'http://127.0.0.1:4173', '--json'], {
      cwd: root,
      encoding: 'utf8',
      env,
    })
    if (result.status === 0) {
      const jsonStart = result.stdout.lastIndexOf('{')
      const payload = JSON.parse(result.stdout.slice(jsonStart))
      if (payload.screenshot) return payload.screenshot
      lastError = `No screenshot path for ${path}`
    } else {
      lastError = result.stderr || result.stdout || `one capture ${path} failed`
    }
  }
  throw new Error(lastError)
}

run(process.execPath, [join(root, 'scripts/make-icons.mjs')])
run(process.execPath, [join(root, 'scripts/make-receipt-photos.mjs')])
if (!existsSync(join(root, 'public/screenshots/timeline.png'))) {
  run(process.execPath, [join(root, 'scripts/placeholder-screenshots.mjs')])
}
run(process.execPath, [join(root, 'scripts/build.mjs')])

const server = spawn(process.execPath, [join(root, 'scripts/preview-server.mjs')], {
  cwd: root,
  env,
  stdio: 'inherit',
})

await new Promise((resolve) => setTimeout(resolve, 800))
mkdirSync(join(root, 'public/screenshots'), { recursive: true })

try {
  const shots = [
    ['/?screenshots=1', 'timeline.png'],
    ['/new', 'new.png'],
    ['/receipt/22222222-2222-4222-8222-222222222222?screenshots=1', 'detail.png'],
  ]
  for (const [path, file] of shots) {
    copyFileSync(capture(path), join(root, 'public/screenshots', file))
  }
  run(process.execPath, [join(root, 'scripts/build.mjs')])
  copyFileSync(capture('/welcome'), join(root, 'public/screenshots/welcome.png'))
} finally {
  server.kill('SIGTERM')
}
