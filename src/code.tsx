import React, { useState, useRef, useEffect } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { html } from '@codemirror/lang-html'
import { css } from '@codemirror/lang-css'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { cpp } from '@codemirror/lang-cpp'
import { java } from '@codemirror/lang-java'
import { undo, redo } from '@codemirror/commands'
import { openSearchPanel } from '@codemirror/search'
import { transform } from 'sucrase'
import { zipSync, strToU8 } from 'fflate'
import { Btn, Split, Modal, native, pick, download, uid } from './shared'
import {
  FilePlus,
  FolderPlus,
  FolderOpen,
  FileCode,
  Play,
  X,
  Pencil,
  Trash2,
  GitBranch,
  Terminal,
  Search,
  Upload,
  Bug,
  Save,
  Download,
  Square,
} from 'lucide-react'
const templates: any = {
  py: 'print("Hello, CreatorOS!")',
  java: 'public class Main { public static void main(String[] args) { System.out.println("Hello"); } }',
  c: '#include <stdio.h>\nint main(void){ puts("Hello"); }',
  cpp: '#include <iostream>\nint main(){std::cout<<"Hello";}',
  ts: 'const n: number = 42;\nconsole.log(n)',
  js: 'console.log("Hello")',
}
const ext = (s: string) => s.split('.').at(-1)?.toLowerCase() || ''
const valid = (f: string) =>
  f
    .split('/')
    .every(
      (a) =>
        /^[a-zA-Z0-9_][a-zA-Z0-9_ .-]*$/.test(a) &&
        !/[. ]$/.test(a) &&
        !['__proto__', 'constructor', 'prototype'].includes(a),
    )
const lang: any = {
  html: html(),
  css: css(),
  js: javascript(),
  ts: javascript({ typescript: true }),
  java: java(),
  py: python(),
  cpp: cpp(),
  c: cpp(),
  h: cpp(),
}
export function CodeStudio({
  p,
  update,
  toast,
  commands,
  light,
  publish,
}: any) {
  const files = p.files,
    names = Object.keys(files),
    [current, focus] = useState(names[0] || ''),
    [tabs, setTabs] = useState(names.slice(0, 4)),
    [logs, log] = useState(''),
    [cmd, setCmd] = useState(''),
    [panel, view] = useState('Console'),
    [src, preview] = useState(''),
    [active, runState] = useState(false),
    [auto, live] = useState(false),
    [visible, display] = useState(true)
  const editor = useRef<any>(null),
    iframe = useRef<HTMLIFrameElement>(null)
  const [question, ask] = useState<any>(null)
  function request(title: string, value = ''): Promise<string | null> {
    return new Promise((resolve) => ask({ title, value, resolve }))
  }
  function answer(v: string | null) {
    question.resolve(v)
    ask(null)
  }
  const write = (s: string) => log((v) => (v + '\n' + s).slice(-30000))
  function open(f: string) {
    focus(f)
    if (!tabs.includes(f)) setTabs([...tabs, f])
  }
  async function create(folder = false, name = '', body = '') {
    const f =
      name ||
      (await request(folder ? 'Folder path' : 'File path, e.g. src/Main.java'))
    if (!f) return
    if (!valid(f) || Object.hasOwn(files, f) || p.folders.includes(f))
      return toast('Use a new, valid relative path')
    if (folder) return update({ folders: [...p.folders, f] })
    update({ files: { ...files, [f]: name ? body : templates[ext(f)] || '' } })
    open(f)
  }
  const modify = async (remove: boolean) => {
    if (!current) return
    const next = remove ? '' : await request('Rename path', current)
    if (remove ? !confirm('Delete ' + current + '?') : !next) return
    if (next && (!valid(next) || Object.hasOwn(files, next)))
      return toast('Invalid or duplicate file')
    const copy = { ...files }
    if (next) copy[next] = files[current]
    delete copy[current]
    const nextTabs = tabs.filter((t) => t !== current)
    if (next) nextTabs.push(next)
    setTabs(nextTabs)
    focus(next || nextTabs[0] || '')
    update({ files: copy })
  }
  function web() {
    display(true)
    view('Console')
    log('')
    try {
      const js =
        ext(current) === 'ts'
          ? transform(files[current], { transforms: ['typescript'] }).code
          : ext(current) === 'js'
            ? files[current]
            : files['app.js'] || ''
      const start =
        ext(current) === 'html' ? files[current] : files['index.html'] || ''
      const doc = new DOMParser().parseFromString(start, 'text/html')
      const inline = Array.from(
        doc.querySelectorAll('script[src],link[rel=stylesheet]'),
      )
      const included = new Set()
      for (const el of inline) {
        const key = (
          el.getAttribute('src') ||
          el.getAttribute('href') ||
          ''
        ).replace(/^\.\//, '')
        if (Object.hasOwn(files, key)) {
          const e = doc.createElement(
            el.tagName === 'LINK' ? 'style' : 'script',
          )
          e.textContent = files[key]
          el.replaceWith(e)
          included.add(key)
        }
      }
      const style = doc.createElement('style')
      style.textContent =
        files[ext(current) === 'css' ? current : 'style.css'] || ''
      doc.head.append(style)
      const source = JSON.stringify(js).replaceAll('<', '\\u003c')
      preview(`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';script-src 'unsafe-inline';img-src data:;base-uri 'none';form-action 'none'"><script>
 const report=(...args)=>parent.postMessage({output:args.map(a=>typeof a==='object'?JSON.stringify(a):String(a)).join(' ')},'*');
 console.log=console.warn=console.error=report;onerror=(m,u,r)=>report(m+' at line '+r);onunhandledrejection=e=>report(String(e.reason));
 </script>${doc.head.innerHTML}<body>${doc.body.innerHTML}<script>const __run=document.createElement('script');__run.textContent=${included.has(['js', 'ts'].includes(ext(current)) ? current : 'app.js') ? '""' : source};document.body.append(__run)</script><!--${uid()}-->`)
    } catch (e) {
      write(String(e))
    }
  }
  useEffect(() => {
    const listener = (e: MessageEvent) => {
      if (
        e.source === iframe.current?.contentWindow &&
        typeof e.data?.output === 'string'
      )
        write(e.data.output)
    }
    window.addEventListener('message', listener)
    return () => window.removeEventListener('message', listener)
  }, [])
  useEffect(() => {
    if (auto && ['html', 'css', 'js', 'ts'].includes(ext(current))) {
      const t = setTimeout(web, 500)
      return () => clearTimeout(t)
    }
  }, [files, current, auto])
  useEffect(() => native?.onLog((v: string) => write(v)), [])
  commands.current.history = (forward: boolean) => {
    if (editor.current) (forward ? redo : undo)(editor.current)
  }
  commands.current.export = () => {
    const zip: any = Object.create(null)
    for (const name of names) {
      if (!valid(name)) return toast('Invalid path in project')
      zip[name] = strToU8(files[name])
    }
    download(p.name + '-code.zip', zipSync(zip))
  }
  async function execute(action = 'run', command = '') {
    if (!native) return toast('Install CreatorOS desktop to run local tools.')
    view(action === 'git' ? 'Git' : 'Terminal')
    runState(true)
    try {
      write('> ' + (command || action + ' ' + current))
      const result = await native.run({
        action,
        command,
        current,
        files,
        id: p.id,
      })
      write(result)
    } catch (e) {
      write(String(e))
    } finally {
      runState(false)
    }
  }
  const pathFolders = Array.from(
    new Set<string>([
      ...p.folders,
      ...names
        .filter((n) => n.includes('/'))
        .map((n) => n.slice(0, n.lastIndexOf('/'))),
    ]),
  )
  return (
    <div className="workrow">
      {question && (
        <Modal title={question.title} close={() => answer(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              answer(question.value)
            }}
          >
            <input
              autoFocus
              aria-label={question.title}
              value={question.value}
              onChange={(e) => ask({ ...question, value: e.target.value })}
            />
            <button className="primary wide">Continue</button>
          </form>
        </Modal>
      )}
      <div className="column">
        <div className="inside">
          <h3>Explorer</h3>
          <div className="tools" style={{ margin: '15px 0' }}>
            <Btn icon={FilePlus} title="New file" onClick={() => create()} />
            <Btn
              icon={FolderPlus}
              title="New folder"
              onClick={() => create(true)}
            />
            <Btn
              icon={Upload}
              title="Import source"
              onClick={() =>
                pick(
                  '.html,.css,.js,.ts,.py,.java,.c,.cpp,.h,.json,.txt',
                  async (f: File) => create(false, f.name, await f.text()),
                )
              }
            />
          </div>
          {['', ...pathFolders].map((d) => (
            <div key={d}>
              {d && (
                <Btn
                  icon={FolderOpen}
                  text={d}
                  onClick={async () => {
                    const n = await request('New file in ' + d)
                    if (n) create(false, d + '/' + n)
                  }}
                />
              )}
              {names
                .filter(
                  (f) => f.slice(0, Math.max(0, f.lastIndexOf('/'))) === d,
                )
                .map((f) => (
                  <Btn
                    key={f}
                    icon={FileCode}
                    text={f.split('/').at(-1)}
                    title={f}
                    className={'left wide ' + (f === current ? 'active' : '')}
                    style={{ margin: 0, paddingLeft: d ? 24 : 6 }}
                    onClick={() => open(f)}
                  />
                ))}
            </div>
          ))}
          <hr />
          <div className="tools">
            <Btn
              icon={Pencil}
              title="Rename file"
              onClick={() => modify(false)}
            />
            <Btn
              icon={Trash2}
              title="Delete file"
              onClick={() => modify(true)}
            />
            <Btn
              icon={Download}
              title="Save file"
              disabled={!current}
              onClick={() => download(current, files[current])}
            />
          </div>
          <p className="hint">
            Use relative paths for folders. Desktop runs use your local
            compilers and shell. Only run trusted projects.
          </p>
        </div>
        <Split />
      </div>
      <div className="workspace">
        <div className="tabs">
          {tabs.map((f) => (
            <div className={'flex ' + (current === f ? 'active' : '')} key={f}>
              <button onClick={() => focus(f)}>{f}</button>
              <Btn
                icon={X}
                title={'Close ' + f}
                onClick={() => {
                  const t = tabs.filter((n) => n !== f)
                  setTabs(t)
                  if (current === f) focus(t.at(-1) || '')
                }}
              />
            </div>
          ))}
        </div>
        <div className="tabs">
          <Btn
            className="primary"
            icon={Play}
            text="Run"
            disabled={!current || active}
            onClick={() =>
              ['js', 'html', 'css', 'ts'].includes(ext(current))
                ? web()
                : execute()
            }
          />
          <button className={auto ? 'active' : ''} onClick={() => live(!auto)}>
            Live {auto ? 'on' : 'off'}
          </button>
          <button onClick={() => display(!visible)}>Preview</button>
          <Btn
            icon={Search}
            title="Find and replace"
            onClick={() => editor.current && openSearchPanel(editor.current)}
          />
          <Btn
            icon={Bug}
            title="Developer tools"
            onClick={() =>
              native
                ? native.debug()
                : toast('Open browser DevTools with F12 to debug the preview.')
            }
          />
        </div>
        <div className="body">
          {current ? (
            <div className="fill">
              <CodeMirror
                key={current}
                value={files[current]}
                theme={light ? 'light' : 'dark'}
                height="100%"
                style={{ height: '100%', fontSize: 14 }}
                extensions={lang[ext(current)] ? [lang[ext(current)]] : []}
                onCreateEditor={(v) => (editor.current = v)}
                onChange={(v) => update({ files: { ...files, [current]: v } })}
              />
            </div>
          ) : (
            <div className="fill pad">Choose or create a file.</div>
          )}
          {visible && (
            <div className="column end" style={{ width: '42%' }}>
              <Split side="right" />
              {src ? (
                <iframe
                  ref={iframe}
                  sandbox="allow-scripts"
                  title="Preview"
                  style={{
                    width: '100%',
                    height: '100%',
                    border: 0,
                    background: 'white',
                  }}
                  srcDoc={src}
                />
              ) : (
                <p className="pad">
                  Press Run to preview web code. Live preview is opt-in for
                  imported projects.
                </p>
              )}
            </div>
          )}
        </div>
        <div className="console">
          <div className="tabs">
            {['Console', 'Terminal', 'Git'].map((k) => (
              <button
                key={k}
                className={k === panel ? 'active' : ''}
                onClick={() => view(k)}
              >
                {k}
              </button>
            ))}
            <div className="spacer" />
            {active && (
              <Btn icon={Square} title="Stop" onClick={() => native.stop()} />
            )}
            <button onClick={() => log('')}>Clear</button>
          </div>
          {panel !== 'Console' && !native ? (
            <p className="pad">
              Desktop required. Install Git and your compiler or interpreter
              locally. Use Export for a source ZIP.
            </p>
          ) : (
            <>
              {panel === 'Git' && (
                <div className="tools">
                  {['init', 'status', 'commit', 'remote', 'push'].map((k) => (
                    <button
                      disabled={active}
                      key={k}
                      onClick={async () => {
                        const value =
                          k === 'remote'
                            ? await request('GitHub HTTPS repository URL')
                            : k === 'commit'
                              ? await request('Commit message')
                              : ''
                        if (value !== null) execute('git', k + ' ' + value)
                      }}
                    >
                      {k}
                    </button>
                  ))}
                </div>
              )}
              <pre
                ref={(el) => {
                  if (el) el.scrollTop = el.scrollHeight
                }}
              >
                {logs || 'Ready.'}
              </pre>
              {panel === 'Terminal' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (cmd && !active) {
                      execute('shell', cmd)
                      setCmd('')
                    }
                  }}
                >
                  <input
                    value={cmd}
                    onChange={(e) => setCmd(e.target.value)}
                    placeholder="$ Run a local command…"
                  />
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
