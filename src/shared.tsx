import {
  CodeXml,
  Clapperboard,
  Image as Pic,
  PenTool,
  Send,
  X,
  Upload,
  Music,
  File,
  ChevronDown,
} from 'lucide-react'
import { get, set, del, keys, setMany } from 'idb-keyval'
import { zipSync, strToU8, strFromU8 } from 'fflate'
import city from '../art/city.jpg'
import peaks from '../art/peaks.jpg'
import desert from '../art/desert.jpg'
import surf from '../art/surf.jpg'
import coast from '../art/coast.jpg'
import React, { useEffect, useState } from 'react'
export const art = { city, peaks, desert, surf, coast }
export const studios = ['Code', 'Video', 'Photo', 'Design', 'Social']
export const icons = [CodeXml, Clapperboard, Pic, PenTool, Send]
export const colors = ['#66abff', '#c08aff', '#52dab6', '#ff9368', '#f4c25d']
export const studio = (i: number) => studios[i] + (i === 4 ? ' Hub' : ' Studio')
export const uid = () => crypto.randomUUID()
export const native = (window as any).creator
export const media = new Map<string, string>(Object.entries(art))
export const imgCache = new Map<string, HTMLImageElement>()
export const image = (id: string) => {
  if (!media.get(id)) return
  if (!imgCache.has(id)) {
    const im = new Image()
    im.src = media.get(id)!
    imgCache.set(id, im)
  }
  return imgCache.get(id)
}
export const download = (
  name: string,
  data: any,
  type = 'application/octet-stream',
) => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export const pick = (accept: string, fn: any, multiple = false) => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = accept
  input.multiple = multiple
  input.onchange = () => {
    if (input.files?.length)
      fn(multiple ? Array.from(input.files) : input.files[0])
  }
  input.click()
}
export const defaults = {
  'index.html':
    '<main>\n  <span>CREATIVE DEVELOPER</span>\n  <h1>Hello, world.</h1>\n  <button>Say hello ↗</button>\n</main>',
  'style.css':
    'body { margin:0; background: #141124; color: white; display:grid; place-items:center; min-height:100vh; font:16px system-ui }\nh1 { font-size:clamp(32px,9vw,96px);letter-spacing:-.07em;margin:18px 0 }\nspan { color:#ae91ff;letter-spacing:3px;font-size:11px }\nbutton {background:#9870ff;color:white;padding:14px 24px;border:none;border-radius:30px;cursor:pointer}',
  'app.js':
    "document.querySelector('button').onclick = () => {\n  document.querySelector('h1').textContent = 'Hello, Selva!';\n  console.log('Welcome to CreatorOS');\n};",
}
export function layer(type = 'rect', props: any = {}) {
  return {
    id: uid(),
    type,
    name: type,
    x: 100,
    y: 100,
    w: 360,
    h: 220,
    angle: 0,
    opacity: 1,
    color: '#9267ff',
    size: 90,
    font: 'Space Grotesk',
    bold: true,
    brightness: 100,
    contrast: 100,
    saturate: 100,
    hue: 0,
    blur: 0,
    sharp: 0,
    mask: [],
    ...props,
  }
}
export const scene = (
  layers: any[] = [],
  bg = '#171629',
  w = 1280,
  h = 720,
) => ({ layers, bg, w, h })
export const photoLayer = (asset: string, w = 1280, h = 720) =>
  layer('image', { asset, w, h, x: 0, y: 0, name: 'Photograph' })
export function clip(
  asset = '',
  type = 'image',
  start = 0,
  len = 4,
  track = 0,
) {
  return {
    id: uid(),
    asset,
    type,
    start,
    len,
    track,
    offset: 0,
    speed: 1,
    volume: 1,
    fade: 0,
    transition: 0,
    brightness: 100,
    saturate: 100,
    contrast: 100,
    blur: 0,
    zoom: 100,
    x: 50,
    y: 50,
    scale: 100,
    color: '#ffffff',
    size: 10,
    text: 'Your title',
    fit: 'Cover',
  }
}
export function project(name: string, mode = 0, sample = '') {
  const design = scene(),
    photo = scene([], '#00000000'),
    video = { w: 1280, h: 720, clips: [] as any[] }
  if (sample === 'city') {
    video.clips = [
      clip('city'),
      clip('coast', 'image', 4),
      {
        ...clip('', 'text', 0, 4, 2),
        text: 'NEON NIGHTS',
        size: 11,
        transition: 0.4,
      },
    ]
  }
  if (sample === 'desert') {
    design.layers = [
      photoLayer('desert'),
      layer('text', {
        name: 'Headline',
        x: 54,
        y: 30,
        w: 1180,
        h: 260,
        text: 'MOTION',
        size: 252,
        color: '#fff5de',
      }),
      layer('text', {
        name: 'Edition',
        x: 73,
        y: 620,
        w: 1060,
        h: 58,
        text: 'VISUAL JOURNAL      /      VOL. 01                                    ARIZONA',
        size: 32,
        color: '#ffffff',
      }),
    ]
  }
  if (sample === 'surf') photo.layers = [photoLayer('surf')]
  return {
    id: uid(),
    name,
    mode,
    sample,
    design,
    photo,
    video,
    files: { ...defaults },
    assets: [],
    folders: [],
    star: false,
    updated: Date.now(),
    social: {
      platforms: ['YouTube'],
      body: '',
      tags: '',
      history: [],
      asset: '',
      url: '',
    },
  } as any
}
export const stock = Object.keys(art).map((id) => ({
  id,
  name: id + '.jpg',
  type: 'image/jpeg',
}))
export const bytes = (n: number) =>
  n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.ceil(n / 1024) + ' KB'
export async function register(a: any, b: Blob) {
  if (!media.has(a.id)) media.set(a.id, URL.createObjectURL(b))
  if (/\.(ttf|otf|woff2?)$/i.test(a.name)) {
    try {
      const face = new FontFace(a.name, 'url(' + media.get(a.id) + ')')
      document.fonts.add(await face.load())
    } catch {}
  }
}
export async function init() {
  let list: any[] = (await get('projects')) || []
  if (!(await get('created')) && !list.length) {
    list = [
      project('Neon Nights', 1, 'city'),
      project('Motion Journal', 3, 'desert'),
      project('Into the Blue', 2, 'surf'),
    ]
    await setMany([
      ['projects', list],
      ['created', true],
    ])
  }
  for (const p of list)
    for (const a of p.assets) {
      const blob = await get(a.id)
      if (blob) await register(a, blob)
    }
  return list
}
export async function archive(p: any) {
  const files: any = { 'project.json': strToU8(JSON.stringify(p)) }
  for (const a of p.assets) {
    const b = await get(a.id)
    if (!b) throw Error('Missing ' + a.name)
    files[a.id] = new Uint8Array(await b.arrayBuffer())
  }
  download(p.name + '.creatoros', zipSync(files, { level: 0 }))
}
export async function restore(file: File) {
  if (file.size > 1024 ** 3) throw Error('Archive larger than 1 GiB')
  const buf = await file.arrayBuffer(),
    view = new DataView(buf),
    contents = new Map()
  let i = 0
  while (i + 30 < buf.byteLength && view.getUint32(i, true) === 0x04034b50) {
    const n = view.getUint16(i + 26, true),
      start = i + 30 + n + view.getUint16(i + 28, true),
      end = start + view.getUint32(i + 18, true)
    if (view.getUint16(i + 8, true) || end > buf.byteLength)
      throw Error('Invalid project archive')
    contents.set(
      strFromU8(new Uint8Array(buf, i + 30, n)),
      new Uint8Array(buf, start, end - start),
    )
    i = end
  }
  let p = JSON.parse(strFromU8(contents.get('project.json')))
  if (
    !p.id ||
    !p.files ||
    !p.social ||
    !Array.isArray(p.assets) ||
    !Array.isArray(p.video.clips) ||
    ![p.design, p.photo, p.video].every(
      (s) => s.w > 0 && s.w <= 8192 && s.h > 0 && s.h <= 8192,
    ) ||
    !Array.isArray(p.photo.layers) ||
    !Array.isArray(p.design.layers) ||
    !studios[p.mode]
  )
    throw Error('Invalid project data')
  const ok = (v: any, max = 8192) => Number.isFinite(v) && v > 0 && v <= max
  if (
    typeof p.name !== 'string' ||
    !Array.isArray(p.folders) ||
    !Array.isArray(p.social.history) ||
    !Array.isArray(p.social.platforms) ||
    ![p.photo, p.design, p.video].every(
      (x) => ok(x.w, 4096) && ok(x.h, 4096),
    ) ||
    Object.entries(p.files).some(
      ([k, v]) =>
        typeof v !== 'string' ||
        ['__proto__', 'constructor', 'prototype'].includes(k),
    )
  )
    throw Error('Invalid project structure')
  for (const a of [...p.photo.layers, ...p.design.layers, ...p.video.clips]) {
    if (
      a.stack &&
      (!Array.isArray(a.stack) ||
        a.stack.length > 8 ||
        a.stack.some(
          (e: any) =>
            !e ||
            typeof e.name !== 'string' ||
            !Number.isFinite(e.amount) ||
            (e.radius != null && !(e.radius > 0 && e.radius <= 140)),
        ))
    )
      throw Error('Invalid effect stack')
    if (
      a.refine &&
      (!Array.isArray(a.refine) ||
        a.refine.some(
          (r: any) =>
            !r ||
            !Array.isArray(r.points) ||
            !r.points.length ||
            r.points.some(
              (xy: any) =>
                !Array.isArray(xy) ||
                xy.length !== 2 ||
                !xy.every(Number.isFinite),
            ),
        ))
    )
      throw Error('Invalid cutout strokes')
  }
  for (const l of [...p.photo.layers, ...p.design.layers])
    if (
      !ok(l.w) ||
      !ok(l.h) ||
      !Array.isArray(l.mask) ||
      l.mask.some((m: any) => !Array.isArray(m.points)) ||
      (l.type === 'text' && typeof l.text !== 'string')
    )
      throw Error('Invalid layer data')
  if (
    p.video.clips.some(
      (c: any) =>
        !ok(c.len, 86400) ||
        !ok(c.speed, 4) ||
        !Number.isFinite(c.start) ||
        c.start < 0 ||
        c.start > 86400 ||
        !['audio', 'video', 'image', 'text'].includes(c.type),
    )
  )
    throw Error('Invalid timeline')
  for (const a of p.assets) {
    const old = a.id,
      id = uid()
    if (
      typeof a.type !== 'string' ||
      typeof a.name !== 'string' ||
      !/^[0-9a-f-]{36}$/.test(old) ||
      !contents.has(old)
    )
      throw Error('Invalid asset')
    const b = new Blob([contents.get(old)], { type: a.type })
    a.id = id
    for (const l of [
      ...p.design.layers,
      ...p.photo.layers,
      ...p.video.clips,
      p.social,
    ]) {
      if (l.asset === old) l.asset = id
      if (l.bgAsset === old) l.bgAsset = id
    }
    await set(id, b)
    await register(a, b)
  }
  p.id = uid()
  p.name += ' (imported)'
  p.updated = Date.now()
  return p
}
export function Btn({ icon: Icon, text, onClick, ...props }: any) {
  return (
    <button
      title={props.title || text}
      aria-label={props.title || text}
      onClick={onClick}
      {...props}
    >
      {Icon && <Icon size={17} strokeWidth={1.8} />}
      {text}
    </button>
  )
}
export function Modal({ children, title, close }: any) {
  return (
    <div
      className="veil"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="modal">
        <div className="row">
          <h2>{title}</h2>
          <Btn icon={X} title="Close" onClick={close} />
        </div>
        {children}
      </div>
    </div>
  )
}
export function Field({ name, value, onChange, type = 'text', ...rest }: any) {
  return (
    <label>
      {name}
      <input
        type={type}
        value={value ?? ''}
        onChange={(e) =>
          onChange(
            ['number', 'range'].includes(type)
              ? Number(e.target.value)
              : e.target.value,
          )
        }
        {...rest}
      />
    </label>
  )
}
export function Range({
  name,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
}: any) {
  return (
    <label>
      <div className="row">
        {name}
        <span>{Math.round(value * 100) / 100}</span>
      </div>
      <input
        aria-label={name}
        type="range"
        {...{ value, min, max, step }}
        onChange={(e) => onChange(+e.target.value)}
      />
    </label>
  )
}
export function Thumb({ a }: any) {
  const u = media.get(a?.id)
  if (!u) return <File />
  return a.type.startsWith('image') ? (
    <img src={u} />
  ) : a.type.startsWith('video') ? (
    <video src={u} muted preload="metadata" />
  ) : a.type.startsWith('audio') ? (
    <Music />
  ) : (
    <File />
  )
}
export function Assets({ p, add, upload, types = 'image', built = true }: any) {
  const items = [...p.assets, ...(built ? stock : [])].filter((a) =>
    types.includes(a.type.split('/')[0]),
  )
  return (
    <>
      <Btn
        className="outline wide"
        icon={Upload}
        text="Import media"
        onClick={() => upload()}
      />
      <div className="assetgrid">
        {items.map((a) => (
          <button
            key={a.id}
            title={a.name}
            onClick={() => add(a)}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('asset', a.id)}
          >
            <Thumb a={a} />
            <span>{a.name}</span>
          </button>
        ))}
      </div>
    </>
  )
}
export const clamp = (x: number, a: number, b: number) =>
  Math.min(b, Math.max(a, x))
export function Split({ side = 'left' }) {
  return (
    <div
      className={'split ' + side}
      onPointerDown={(e) => {
        const start = e.clientX,
          el = e.currentTarget.parentElement!,
          size = el.offsetWidth
        document.onpointermove = (ev) =>
          (el.style.width =
            clamp(
              size + (ev.clientX - start) * (side === 'left' ? 1 : -1),
              155,
              520,
            ) + 'px')
        document.onpointerup = () => {
          document.onpointermove = null
          document.onpointerup = null
        }
      }}
    />
  )
}
