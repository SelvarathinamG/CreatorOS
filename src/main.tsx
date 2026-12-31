import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  House,
  PanelsTopLeft,
  FolderOpen,
  Star,
  Settings,
  Plus,
  Search,
  Clock3,
  LayoutGrid,
  List,
  ArrowUpRight,
  Ellipsis,
  Sun,
  Moon,
  HardDrive,
  ChevronRight,
  Save,
  Download,
  Undo2,
  Redo2,
  Check,
  CloudOff,
  CircleHelp,
  ChevronDown,
  ChevronLeft,
  PanelLeft,
  File,
  Trash2,
  Upload,
  X,
  Video,
  Copy,
  ArrowRight,
  Boxes,
  MousePointer2,
} from 'lucide-react'
import { set, get, del } from 'idb-keyval'
import {
  Btn,
  Modal,
  Field,
  project,
  studios,
  studio,
  colors,
  icons,
  media,
  uid,
  bytes,
  Thumb,
  art,
  register,
  archive,
  restore,
  init,
  native,
  download,
  pick,
} from './shared'
import { CanvasStudio } from './paint'
import { VideoStudio } from './video'
import { CodeStudio } from './code'
import { Social } from './social'
import './style.css'

function Logo() {
  return (
    <div className="logo">
      <svg width="34" height="34" viewBox="0 0 40 40">
        <defs>
          <linearGradient id="lg" x1="0" x2="1" y1="0" y2="1">
            <stop stopColor="#dfa5ff" />
            <stop offset="1" stopColor="#7347fa" />
          </linearGradient>
        </defs>
        <g fill="url(#lg)">
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path
              key={a}
              transform={'rotate(' + a + ' 20 20)'}
              d="M17 18L11 6Q11 4 14 3L20 1L23 17L20 21Z"
            />
          ))}
        </g>
        <circle cx="20" cy="20" r="5" fill="#21172f" />
      </svg>
      Creator<span>OS</span>
    </div>
  )
}
function Illustration({ i }: { i: number }) {
  const c = colors[i],
    glyph = [
      <g>
        <rect width="99" height="76" x="19" y="27" rx="13" />
        <path d="M21 43H116" strokeWidth="1" />
        <path d="M31 35h.5m7 0h.5m7 0h.5" strokeWidth="4" />
        <path
          d="M54 57 40 70l14 12m28-25 14 13-14 12m-9-31L62 89"
          fill="none"
          strokeWidth="6"
        />
      </g>,
      <g>
        <rect x="23" y="48" width="94" height="57" rx="12" />
        <path d="M23 50V35L114 17l3 17Z" />
        <path
          d="M37 33 50 44m9-16 13 12m9-16 13 11M42 50 32 63m34-13L56 63m34-13L80 63m34-13-10 13"
          strokeWidth="6"
        />
        <path d="M62 69V93L84 81Z" fill="#fff" strokeWidth="3" />
      </g>,
      <g>
        <rect
          width="93"
          height="72"
          x="33"
          y="24"
          rx="10"
          transform="rotate(19 78 61)"
        />
        <rect width="93" height="72" x="15" y="32" rx="10" />
        <circle cx="82" cy="51" r="7" fill="#d9fff8" />
        <path
          d="M16 86 44 58Q46 55 51 59L71 82 85 69Q88 67 91 70L107 88V95Q106 103 98 103H25Q15 102 16 94Z"
          fill="#adffed"
          opacity=".9"
        />
      </g>,
      <g>
        <path d="M36 19 104 38 111 79 81 105 44 92Z" />
        <path d="M38 22 69 58" strokeWidth="5" />
        <circle cx="74" cy="65" r="10" fill="#6d2821" strokeWidth="5" />
        <rect
          x="77"
          y="86"
          width="55"
          height="18"
          rx="6"
          transform="rotate(-42 104 95)"
        />
        <path d="M17 61Q34 107 69 111" strokeDasharray="4 5" fill="none" />
      </g>,
      <g>
        <path d="M12 53 124 16 88 110 62 78 43 99 42 72Z" />
        <path d="M43 98 42 72 121 18 61 78Z" fill="#97571f" />
        <path d="M61 78 122 18" strokeWidth="3" />
      </g>,
    ][i]
  return (
    <svg className="object" viewBox="0 0 146 130">
      <defs>
        <linearGradient id={'face' + i} x1="0" y1="0" x2=".75" y2="1">
          <stop stopColor="white" />
          <stop offset=".28" stopColor={c} />
          <stop
            offset="1"
            stopColor={
              ['#1346bc', '#6426bc', '#087b6f', '#c63313', '#cf770b'][i]
            }
          />
        </linearGradient>
      </defs>
      <g
        transform={'rotate(' + [-11, -9, -10, 8, 6][i] + ' 70 65)'}
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeWidth="2"
      >
        <g
          transform="translate(-4 6)"
          fill={c}
          stroke={c}
          style={{ filter: 'brightness(.55)' }}
        >
          {glyph}
        </g>
        <g fill={'url(#face' + i + ')'} stroke="#ffffffc9">
          {glyph}
        </g>
      </g>
    </svg>
  )
}
function App() {
  const [projects, list] = useState<any[]>([]),
    [ready, started] = useState(false),
    [page, go] = useState('Home'),
    [id, select] = useState(''),
    [modal, show] = useState(''),
    [query, search] = useState(''),
    [grid, layout] = useState(true),
    [light, theme] = useState(localStorage.light === 'yes'),
    [status, state] = useState('Saved locally'),
    [notice, msg] = useState(''),
    [busy, progress] = useState(''),
    [usage, storage] = useState(0),
    [name, rename] = useState(localStorage.displayName || 'Selva'),
    [menu, toggle] = useState(false),
    [mode, setMode] = useState(3),
    [draft, type] = useState(''),
    [chosen, target] = useState<any>(),
    [filter, sort] = useState('-1')
  const stack = useRef<any[]>([]),
    future = useRef<any[]>([]),
    current = useRef<any>(null),
    commands = useRef<any>({}),
    last = useRef(0),
    timer = useRef<any>(0)
  const p = projects.find((x) => x.id === id),
    editing = page === 'Edit' && p
  current.current = { projects, id, p }
  const toast = (s: any) => {
    msg(String(s.message || s))
    clearTimeout(timer.current)
    timer.current = setTimeout(() => msg(''), 4200)
  }
  const size = () =>
    navigator.storage
      ?.estimate()
      .then((x) => storage(x.usage || 0))
      .catch(() => {})
  useEffect(() => {
    init()
      .then((all) => {
        list(all)
        started(true)
        size()
      })
      .catch(toast)
    const error = (e: any) => toast(e.reason || e.message)
    window.addEventListener('unhandledrejection', error)
  }, [])
  useEffect(() => {
    document.body.classList.toggle('light', light)
    localStorage.light = light ? 'yes' : 'no'
  }, [light])
  const save = async (items = current.current.projects) => {
    try {
      await set('projects', items)
      state('Saved locally')
      size()
    } catch (e) {
      state('Save failed · Export a backup')
      toast(e)
    }
  }
  useEffect(() => {
    if (!ready) return
    state('Saving…')
    const t = setTimeout(() => save(projects), 180)
    return () => clearTimeout(t)
  }, [projects, ready])
  useEffect(() => {
    const fn = () => {
      if (document.visibilityState === 'hidden' && ready) save()
    }
    document.addEventListener('visibilitychange', fn)
    return () => document.removeEventListener('visibilitychange', fn)
  }, [ready])
  useEffect(() => {
    const close = (e: BeforeUnloadEvent) => {
      if (status === 'Saving…' || busy) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    window.addEventListener('beforeunload', close)
    return () => window.removeEventListener('beforeunload', close)
  }, [status, busy])
  const reset = () => {
    stack.current = []
    future.current = []
    last.current = 0
  }
  const change = (key: string, patch: any) => {
    const c = current.current
    const a = c.projects.map((x) => (x.id === key ? { ...x, ...patch } : x))
    c.projects = a
    c.p = a.find((x) => x.id === c.id)
    list(a)
  }
  const update = (patch: any, record = true) => {
    const prev = current.current.p
    if (!prev || prev.id !== id) return
    if (record) {
      if (Date.now() - last.current > 300 || !stack.current.length) {
        stack.current = [...stack.current.slice(-49), prev]
        set('prev-' + id, prev).catch(toast)
      }
      future.current = []
      last.current = Date.now()
    }
    change(id, { ...patch, updated: Date.now() })
  }
  const history = (redo = false) => {
    if (p.mode === 0 && commands.current.history)
      return commands.current.history(redo)
    const a = redo ? future : stack,
      b = redo ? stack : future
    if (!a.current.length) return toast('No more changes')
    b.current.push(p)
    last.current = 0
    change(id, a.current.pop())
  }
  const open = (item: any, m = item.mode) => {
    reset()
    change(item.id, { mode: m, updated: Date.now() })
    select(item.id)
    go('Edit')
    show('')
    toggle(false)
    commands.current = {}
  }
  const add = (x: any) => {
    reset()
    list([x, ...current.current.projects])
    select(x.id)
    go('Edit')
    show('')
    toggle(false)
  }
  const fresh = (m = 3) => {
    type('')
    setMode(m)
    show('New project')
  }
  const nav = (x: string) => {
    go(x)
    toggle(false)
    search('')
    sort('-1')
    show('')
  }
  const importProject = () =>
    pick('.creatoros', async (f: File) => {
      try {
        add(await restore(f))
      } catch (e) {
        toast(e)
      }
    })
  const store = async (file: Blob, label: string) => {
    if (!file) throw Error('Empty export')
    const a = {
      id: uid(),
      type: file.type || 'application/octet-stream',
      name: label,
      size: file.size,
    }
    await set(a.id, file)
    await register(a, file)
    const owner = current.current.projects.find((x) => x.id === id)
    if (owner) change(id, { assets: [a, ...owner.assets], updated: Date.now() })
    return a
  }
  const upload = (callback?: any) =>
    pick(
      'image/*,audio/*,video/*,.ttf,.woff,.woff2,.otf',
      async (files: File[]) => {
        for (const f of files) {
          const a = await store(f, f.name)
          if (typeof callback === 'function') callback(a)
        }
        toast('Added to project assets')
      },
      true,
    )
  const publish = async (file: Blob, label: string) => {
    const a = await store(file, label)
    download(label, file)
    toast('Exported and added to assets')
    return a
  }
  const ctx = {
    p,
    update,
    upload,
    toast,
    commands,
    publish,
    progress,
    light,
    busy,
    open,
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        show('')
        toggle(false)
      }
      if (!(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k === 'k') {
        e.preventDefault()
        nav('Projects')
        setTimeout(() =>
          document.querySelector<HTMLInputElement>('#search')?.focus(),
        )
      }
      if (!editing) return
      if (k === 's') {
        e.preventDefault()
        save()
        toast('Saving project')
      }
      if (k === 'e') {
        e.preventDefault()
        commands.current.export?.()
      }
      if (
        ['z', 'y'].includes(k) &&
        !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName) &&
        p.mode !== 0
      ) {
        e.preventDefault()
        history(k === 'y' || e.shiftKey)
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  })
  const options = (x: any) => {
    target(x)
    type(x.name)
    show('Project settings')
  }
  const results = [...projects]
    .sort((a, b) => b.updated - a.updated)
    .filter(
      (x) =>
        (page !== 'Starred' || x.star) &&
        x.name.toLowerCase().includes(query.toLowerCase()) &&
        (filter === '-1' || x.mode === +filter),
    )
  const close = () => show('')
  const appearance = (
    <Btn
      title="Switch theme"
      icon={light ? Moon : Sun}
      onClick={() => theme(!light)}
    />
  )
  const avatar = (
    <button className="avatar" onClick={() => show('Settings')}>
      {name.slice(0, 1).toUpperCase()}
    </button>
  )
  const home = page === 'Home' && !query
  const pickStudio = (i: number) => (editing ? open(p, i) : fresh(i))
  const renderModal = () => (
    <Modal title={modal} close={close}>
      {modal === 'New project' ? (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            add(project(draft.trim() || 'Untitled project', mode))
          }}
        >
          <Field
            name="Project name"
            value={draft}
            autoFocus
            placeholder="Untitled project"
            onChange={type}
          />
          <label>Start in</label>
          <div className="choose">
            {studios.map((x, i) => (
              <Btn
                key={i}
                icon={icons[i]}
                text={studio(i)}
                className={mode === i ? 'active' : ''}
                type="button"
                onClick={() => setMode(i)}
              />
            ))}
          </div>
          <button className="primary wide">
            Create project <ArrowRight />
          </button>
        </form>
      ) : modal === 'Settings' ? (
        <>
          <Field
            name="Display name"
            value={name}
            onChange={(v: string) => {
              localStorage.displayName = v
              rename(v)
            }}
          />
          <div className="row">
            <span>{light ? 'Light' : 'Dark'} theme</span>
            {appearance}
          </div>
          <p>
            Projects are stored on this device. Export a project backup before
            clearing browser data.
          </p>
          <p>
            {native
              ? 'Windows desktop · Local tools enabled'
              : 'Web edition · Install the desktop app for compilers, Git, terminal and OAuth.'}
          </p>
          <p>
            Ctrl K · Search projects
            <br />
            Ctrl S · Save &nbsp; Ctrl E · Export
            <br />
            Ctrl Z / Y · Undo / redo
          </p>
          <small>CreatorOS 1.0</small>
        </>
      ) : modal === 'Open project' ? (
        <>
          <Btn
            className="outline wide"
            icon={Upload}
            text="Import .creatoros file"
            onClick={importProject}
          />
          {projects.map((x) => (
            <Btn
              key={x.id}
              icon={icons[x.mode]}
              text={x.name}
              className="wide left"
              onClick={() => open(x)}
            />
          ))}
        </>
      ) : modal === 'Project settings' ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (draft.trim()) change(chosen.id, { name: draft.trim() })
              close()
            }}
          >
            <Field name="Project name" value={draft} onChange={type} />
            <button className="primary wide">Save name</button>
          </form>
          <Btn
            icon={Download}
            text="Export project backup"
            className="wide left"
            onClick={() => archive(chosen)}
          />
          <Btn
            icon={Undo2}
            text="Recover previous snapshot"
            className="wide left"
            onClick={async () => {
              const old = await get('prev-' + chosen.id)
              if (!old) return toast('No earlier snapshot yet')
              add({
                ...old,
                id: uid(),
                name: old.name + ' recovered',
                updated: Date.now(),
              })
            }}
          />
          <Btn
            className="danger wide left"
            icon={Trash2}
            text="Delete project"
            onClick={async () => {
              if (confirm('Delete ' + chosen.name + ' from this device?')) {
                const rest = projects.filter((x) => x.id !== chosen.id)
                list(rest)
                if (chosen.id === id) nav('Home')
                close()
                await del('prev-' + chosen.id)
                for (const a of chosen.assets)
                  if (
                    !rest.some((x) => x.assets.some((b: any) => b.id === a.id))
                  )
                    await del(a.id)
              }
            }}
          />
        </>
      ) : null}
    </Modal>
  )
  return (
    <>
      {!editing ? (
        <div className="dashboard">
          <aside className={'sidebar ' + (menu ? 'mobile' : '')}>
            <Logo />
            <section>
              {[
                ['Home', House],
                ['Projects', PanelsTopLeft],
                ['Assets', Boxes],
                ['Starred', Star],
              ].map(([x, I]: any) => (
                <Btn
                  key={x}
                  icon={I}
                  text={x}
                  className={page === x ? 'active' : ''}
                  onClick={() => nav(x)}
                />
              ))}
            </section>
            <section>
              <h5>Studios</h5>
              {studios.map((x, i) => (
                <button key={x} onClick={() => fresh(i)}>
                  {React.createElement(icons[i], { color: colors[i] })}
                  {studio(i)}
                </button>
              ))}
            </section>
            <div className="spacer" />
            <div className="disk">
              <HardDrive />
              <div>
                Local storage<small>{bytes(usage)} used</small>
              </div>
            </div>
            <section>
              <Btn
                text="Settings"
                icon={Settings}
                onClick={() => show('Settings')}
              />
            </section>
          </aside>
          <div className="hub">
            <header>
              <Btn
                icon={PanelLeft}
                title="Menu"
                className="hamb"
                onClick={() => toggle(!menu)}
              />
              <div className="search">
                <Search />
                <input
                  id="search"
                  placeholder="Search projects..."
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
                <kbd>Ctrl K</kbd>
              </div>
              <div className="spacer" />
              <div className="saved">
                <i />
                Local workspace
              </div>
              {appearance}
              {avatar}
            </header>
            <main className="dashmain">
              <div className="row welcome">
                <div>
                  <h1>
                    {home ? (
                      <>
                        Welcome back, <em>{name || 'Creator'}</em>
                      </>
                    ) : page === 'Home' ? (
                      'Projects'
                    ) : (
                      page
                    )}
                  </h1>
                  <p>
                    {home
                      ? 'What would you like to create today?'
                      : page === 'Assets'
                        ? 'Media from your local projects.'
                        : 'Your creative workspace, saved locally.'}
                  </p>
                </div>
                <div className="flex">
                  <Btn
                    icon={FolderOpen}
                    className="outline"
                    text="Open project"
                    onClick={() => show('Open project')}
                  />
                  <Btn
                    icon={Plus}
                    className="primary"
                    text="New project"
                    onClick={() => fresh()}
                  />
                </div>
              </div>
              {!ready ? (
                <p>Opening local workspace…</p>
              ) : page === 'Assets' ? (
                <div className="cards">
                  {results.some((x) => x.assets.length) ? (
                    results.flatMap((x) =>
                      x.assets.map((a: any) => (
                        <div key={x.id + a.id} className="card">
                          <div className="cover">
                            <Thumb a={a} />
                          </div>
                          <div className="row pad">
                            <button onClick={() => open(x)}>
                              {a.name}
                              <small>{x.name}</small>
                            </button>
                            <Btn
                              icon={Download}
                              title="Download"
                              onClick={async () =>
                                download(a.name, await get(a.id))
                              }
                            />
                          </div>
                        </div>
                      )),
                    )
                  ) : (
                    <p>Import media in a studio to see it here.</p>
                  )}
                </div>
              ) : (
                <>
                  {home && (
                    <>
                      <div className="row">
                        <h2>Start creating</h2>
                      </div>
                      <div className="launch">
                        {studios.map((x, i) => (
                          <button
                            key={x}
                            style={{ '--c': colors[i] } as any}
                            onClick={() => fresh(i)}
                          >
                            <ArrowUpRight className="arrow" />
                            <Illustration i={i} />
                            <strong>{studio(i)}</strong>
                            <span>
                              {
                                [
                                  'Build & run code',
                                  'Edit your footage',
                                  'Retouch images',
                                  'Create graphics',
                                  'Plan & publish',
                                ][i]
                              }
                            </span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="row recent">
                    <h2>{home ? 'Recent projects' : 'All projects'}</h2>
                    <div className="flex">
                      {home ? (
                        <button
                          className="link"
                          onClick={() => nav('Projects')}
                        >
                          View all <ChevronRight />
                        </button>
                      ) : (
                        <select
                          value={filter}
                          onChange={(e) => sort(e.target.value)}
                        >
                          <option value="-1">All studios</option>
                          {studios.map((x, i) => (
                            <option key={x} value={i}>
                              {studio(i)}
                            </option>
                          ))}
                        </select>
                      )}
                      <div className="segment">
                        <Btn
                          title="Grid"
                          icon={LayoutGrid}
                          className={grid ? 'on' : ''}
                          onClick={() => layout(true)}
                        />
                        <Btn
                          title="List"
                          icon={List}
                          className={!grid ? 'on' : ''}
                          onClick={() => layout(false)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className={grid ? 'cards' : 'list'}>
                    {results.slice(0, home ? 6 : undefined).map((x) => {
                      const I = icons[x.mode],
                        a = x.assets.find((a: any) =>
                          a.type.startsWith('image'),
                        )
                      return (
                        <div key={x.id} className="card">
                          <button className="cover" onClick={() => open(x)}>
                            {a ? (
                              <Thumb a={a} />
                            ) : x.sample ? (
                              <>
                                <img src={art[x.sample]} />
                                {x.sample !== 'surf' && (
                                  <b className={x.sample}>
                                    {x.sample === 'city'
                                      ? 'NEON NIGHTS'
                                      : 'MOTION'}
                                  </b>
                                )}
                              </>
                            ) : (
                              <Illustration i={x.mode} />
                            )}
                            <div className="pill">
                              <I size={14} color={colors[x.mode]} />
                              {studios[x.mode]}
                            </div>
                          </button>
                          <div className="row pad">
                            <button className="title" onClick={() => open(x)}>
                              {x.name}
                              <small>
                                {new Date(x.updated).toLocaleDateString(
                                  undefined,
                                  {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  },
                                )}
                              </small>
                            </button>
                            <Btn
                              title="Star project"
                              icon={Star}
                              className={x.star ? 'gold' : ''}
                              onClick={() => change(x.id, { star: !x.star })}
                            />
                            <Btn
                              icon={Ellipsis}
                              title="Project settings"
                              onClick={() => options(x)}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  {!results.length && <p>No matching projects.</p>}
                </>
              )}
            </main>
          </div>
        </div>
      ) : (
        <div className="editor">
          <header>
            <Btn title="Home" icon={House} onClick={() => nav('Home')} />
            <span className="divider" />
            <button className="projectTitle" onClick={() => options(p)}>
              {p.name} <ChevronDown />
            </button>
            <select
              aria-label="Switch studio"
              value={p.mode}
              onChange={(e) => pickStudio(+e.target.value)}
            >
              {studios.map((x, i) => (
                <option value={i} key={x}>
                  {studio(i)}
                </option>
              ))}
            </select>
            <div className="spacer" />
            <Btn icon={Undo2} title="Undo" onClick={() => history()} />
            <Btn icon={Redo2} title="Redo" onClick={() => history(true)} />
            <Btn
              icon={Save}
              title="Save"
              onClick={() => {
                save()
                toast('Saving project')
              }}
            />
            {appearance}
            <Btn
              className="primary"
              icon={Download}
              text="Export"
              onClick={() => commands.current.export?.()}
            />
          </header>
          <div className="body">
            <div className="rail">
              {studios.map((x, i) => (
                <button
                  key={i}
                  className={i === p.mode ? 'active' : ''}
                  onClick={() => i !== p.mode && pickStudio(i)}
                >
                  {React.createElement(icons[i], { color: colors[i] })}
                  {x}
                </button>
              ))}
            </div>
            <React.Fragment key={id + p.mode}>
              {p.mode === 0 ? (
                <CodeStudio {...ctx} />
              ) : p.mode === 1 ? (
                <VideoStudio {...ctx} />
              ) : p.mode === 4 ? (
                <Social {...ctx} />
              ) : (
                <CanvasStudio {...ctx} />
              )}
            </React.Fragment>
          </div>
          <footer>
            <i />
            {status}
            <div className="spacer" />
            {busy || studio(p.mode)} · {native ? 'Desktop' : 'Web'}
          </footer>
        </div>
      )}
      {modal && renderModal()}
      {(notice || busy) && <div className="toast">{notice || busy}</div>}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
