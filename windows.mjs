import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import path from 'node:path'
const { version } = JSON.parse(
  fs.readFileSync('node_modules/electron/package.json'),
)
const name = 'electron-v' + version + '-win32-x64.zip'
const file = path.resolve(process.env.ELECTRON_ZIP || 'release/' + name)
const folder = 'release/CreatorOS'
fs.mkdirSync(folder, { recursive: true })
if (!fs.existsSync(file))
  execFileSync('curl', [
    '-fL',
    'https://github.com/electron/electron/releases/download/v' +
      version +
      '/' +
      name,
    '-o',
    file,
  ])
if (
  createHash('sha256').update(fs.readFileSync(file)).digest('hex') !==
  JSON.parse(fs.readFileSync('node_modules/electron/checksums.json'))[name]
)
  throw Error('Unexpected Electron checksum')
execFileSync('unzip', ['-oq', file, '-d', folder])
fs.renameSync(folder + '/electron.exe', folder + '/CreatorOS.exe')
const contents = folder + '/resources/app'
fs.mkdirSync(contents, { recursive: true })
for (const dir of ['desktop', 'dist', 'package.json'])
  fs.cpSync(dir, contents + '/' + dir, { recursive: true })
execFileSync('makensis', ['-V2', 'desktop/setup.nsi'], { stdio: 'inherit' })
