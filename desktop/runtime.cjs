const fs = require('node:fs'),
  path = require('node:path'),
  { spawn } = require('node:child_process')
const valid = (f) =>
  typeof f === 'string' &&
  f.length <= 220 &&
  f
    .split('/')
    .every(
      (n) =>
        /^[A-Za-z0-9_][A-Za-z0-9_ .-]*$/.test(n) &&
        !/[. ]$/.test(n) &&
        !/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n),
    )
let proc
function stop() {
  if (proc && !proc.killed) {
    if (process.platform === 'win32')
      spawn('taskkill.exe', ['/T', '/F', '/PID', String(proc.pid)], {
        windowsHide: true,
      })
    else proc.kill()
  }
}
function ensure(dir) {
  if (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink())
    throw Error('Linked project paths are not allowed')
  fs.mkdirSync(dir, { recursive: true })
}
async function run(root, { id, action, current, command = '', files }, print) {
  if (proc) throw Error('Another command is running')
  if (!/^[a-f0-9-]{36}$/.test(id) || !Object.keys(files).every(valid))
    throw Error('Invalid project path')
  const cwd = path.join(root, id),
    dir = path.join(cwd, 'source'),
    manifest = path.join(cwd, 'files.json')
  ensure(root)
  ensure(cwd)
  ensure(dir)
  function file(f) {
    if (!valid(f)) throw Error('Invalid file')
    let at = dir
    for (const part of f.split('/').slice(0, -1)) {
      at = path.join(at, part)
      ensure(at)
    }
    const target = path.join(dir, f)
    try {
      const s = fs.lstatSync(target)
      if (!s.isFile() || s.nlink > 1) throw Error('Not a regular file')
    } catch (e) {
      if (e.code !== 'ENOENT') throw e
    }
    return target
  }
  for (const f of fs.existsSync(manifest)
    ? JSON.parse(fs.readFileSync(manifest, 'utf8'))
    : [])
    if (!Object.hasOwn(files, f)) fs.rmSync(file(f), { force: true })
  for (const [f, body] of Object.entries(files)) fs.writeFileSync(file(f), body)
  fs.writeFileSync(manifest, JSON.stringify(Object.keys(files)))
  function exec(bin, args = [], shell = false) {
    return new Promise((ok, no) => {
      const child = (proc = spawn(bin, args, {
        cwd: dir,
        windowsHide: true,
        shell,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
        stdio: ['ignore', 'pipe', 'pipe'],
      }))
      let total = 0
      for (const s of [child.stdout, child.stderr])
        s.on('data', (data) => {
          total += data.length
          if (total < 1024 * 1024) print(data.toString())
        })
      const timer = setTimeout(() => {
        if (proc === child) stop()
      }, 180000)
      child.on('error', (e) => {
        clearTimeout(timer)
        proc = null
        no(
          Error(
            e.code === 'ENOENT'
              ? 'Install ' +
                  bin +
                  ' and add it to PATH, then restart CreatorOS.'
              : e.message,
          ),
        )
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        if (proc === child) proc = null
        code === 0
          ? ok('Finished · exit 0')
          : no(Error('Process exited with code ' + code))
      })
    })
  }
  if (action === 'shell') return exec(command, [], true)
  if (action === 'git') {
    const [k, ...rest] = command.split(' '),
      arg = rest.join(' ')
    if (k === 'init') return exec('git', ['init', '-b', 'main'])
    if (k === 'status') return exec('git', ['status', '--short', '--branch'])
    if (k === 'commit') {
      await exec('git', ['add', '-A'])
      return exec('git', ['commit', '-m', arg])
    }
    if (k === 'remote' && /^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(arg))
      return exec('git', ['remote', 'add', 'origin', arg])
    if (k === 'push') return exec('git', ['push', '-u', 'origin', 'HEAD'])
    throw Error('Use an HTTPS GitHub repository URL.')
  }
  if (!Object.hasOwn(files, current) || !valid(current))
    throw Error('Choose a file to run')
  const ext = path.extname(current),
    out = path.join(
      cwd,
      'program' + (process.platform === 'win32' ? '.exe' : ''),
    )
  if (ext === '.py')
    return exec(process.platform === 'win32' ? 'python' : 'python3', [current])
  if (ext === '.java') {
    await exec('javac', ['-d', cwd, current])
    return exec('java', ['-cp', cwd, path.basename(current, '.java')])
  }
  if (['.c', '.cpp'].includes(ext)) {
    await exec(ext === '.c' ? 'gcc' : 'g++', [current, '-o', out])
    return exec(out)
  }
  throw Error('Select Python, Java, C or C++. Web files use browser preview.')
}
module.exports = { run, stop, valid }
