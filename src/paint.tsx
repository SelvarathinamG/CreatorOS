import { CutPanel, masked } from './CutPanel'
import { cutSource, prepareLayers, useBackgrounds, useAI } from './cutout'
import { applyFX } from './fx'
import { Gallery, Stack } from './FXLibrary'
import { layout } from './layouts'
import { Stamp } from 'lucide-react'
import {
  Looks,
  BrushStyle,
  Arrange,
  Tone,
  shape,
  filter,
  tonePixels,
  knockOut,
  resetTone,
} from './effects'
import {
  Lock,
  Unlock,
  Star,
  Hexagon,
  Diamond,
  Pipette,
  WandSparkles,
  Grid3x3,
  SplitSquareHorizontal,
} from 'lucide-react'
import React, { useState, useEffect, useRef } from 'react'
import {
  Assets,
  Field,
  Range,
  Btn,
  Modal,
  Split,
  image,
  media,
  stock,
  scene,
  layer,
  photoLayer,
  uid,
  clamp,
} from './shared'
import {
  Eye,
  EyeOff,
  ChevronUp,
  ChevronDown,
  Trash2,
  Plus,
  Minus,
  Type,
  Brush,
  Eraser,
  Hand,
  MousePointer2,
  Square,
  Circle,
  Triangle,
  Copy,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  Crop,
  Maximize,
  Scissors,
  Paintbrush,
  Sun,
} from 'lucide-react'
const presets: any = {
  'YouTube thumbnail': [1280, 720],
  'Instagram post': [1080, 1080],
  'Instagram story': [1080, 1920],
  Poster: [1080, 1440],
  Logo: [800, 800],
  'LinkedIn banner': [1584, 396],
  Presentation: [1920, 1080],
}
const path = (c: any, s: any, w: number, h: number) => {
  c.globalCompositeOperation = s.erase ? 'destination-out' : 'source-over'
  c.globalAlpha = s.flow ?? 1
  c.strokeStyle = s.color
  c.lineWidth = s.size * w
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.beginPath()
  s.points.forEach(([x, y]: any, i: number) =>
    i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h),
  )
  if (s.clone) {
    const copy = scratch(w, h)
    copy.drawImage(c.canvas, 0, 0)
    const brush = scratch(w, h)
    path(brush, { ...s, clone: undefined, color: '#fff', flow: 1 }, w, h)
    brush.globalCompositeOperation = 'source-in'
    brush.drawImage(
      copy.canvas,
      (s.points[0][0] - s.clone[0]) * w,
      (s.points[0][1] - s.clone[1]) * h,
    )
    c.drawImage(brush.canvas, 0, 0)
  } else if (
    s.points.every(
      ([x, y]: any) => x === s.points[0][0] && y === s.points[0][1],
    )
  ) {
    c.beginPath()
    c.arc(
      s.points[0][0] * w,
      s.points[0][1] * h,
      (s.size * w) / 2,
      0,
      Math.PI * 2,
    )
    c.fillStyle = s.color
    c.fill()
  } else c.stroke()
}
function scratch(w: number, h: number) {
  const a = document.createElement('canvas')
  a.width = w
  a.height = h
  return a.getContext('2d', { willReadFrequently: true })!
}
function process(c: CanvasRenderingContext2D, l: any) {
  const { width: w, height: h } = c.canvas
  const im = c.getImageData(0, 0, w, h),
    d = im.data,
    src = d.slice()
  for (let i = 0; i < d.length; i += 4) {
    if (
      l.cutout &&
      Math.hypot(src[i] - src[0], src[i + 1] - src[1], src[i + 2] - src[2]) <
        l.cutout
    )
      d[i + 3] = 0
    if (l.sharp && i >= w * 4 && i < d.length - w * 4)
      for (let j = i; j < i + 3; j++)
        d[j] =
          src[j] +
          (l.sharp / 100) *
            (src[j] * 4 -
              src[j - 4] -
              src[j + 4] -
              src[j - w * 4] -
              src[j + w * 4])
  }
  for (const seed of l.wand || []) knockOut(d, w, h, seed)
  tonePixels(d, w, h, l)
  c.putImageData(im, 0, 0)
}
function draw(c: CanvasRenderingContext2D, s: any, sel?: string, temp?: any) {
  c.clearRect(0, 0, s.w, s.h)
  c.fillStyle = s.bg
  c.fillRect(0, 0, s.w, s.h)
  for (const l of s.layers) {
    if (l.hidden) continue
    const { w, h } = l,
      b = scratch(w, h)
    b.fillStyle = l.color
    if (l.type === 'image') {
      const im = image(l.asset)
      if (im?.naturalWidth) {
        const k =
          l.fit === 'contain'
            ? Math.min(w / im.width, h / im.height)
            : Math.max(w / im.width, h / im.height)
        b.drawImage(
          cutSource(im, l),
          (w - im.width * k) / 2,
          (h - im.height * k) / 2,
          im.width * k,
          im.height * k,
        )
        if (
          l.sharp ||
          l.cutout ||
          l.wand?.length ||
          l.curve ||
          l.temperature ||
          l.exposure ||
          l.shadows ||
          l.highlights ||
          l.tint ||
          l.grain ||
          l.vignette
        )
          process(b, l)
      }
    } else shape(b, l)
    if (l.frameShape) {
      b.globalCompositeOperation = 'destination-in'
      b.fillStyle = 'black'
      b.beginPath()
      if (l.frameShape === 'Oval')
        b.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2)
      else
        b.roundRect(
          0,
          0,
          w,
          h,
          l.frameShape === 'Rounded' ? Math.min(w, h) * 0.16 : 0,
        )
      b.fill()
      b.globalCompositeOperation = 'source-over'
    }
    for (const stroke of l.mask) path(b, stroke, w, h)
    if (temp && sel === l.id) path(b, temp, w, h)
    c.save()
    c.translate(l.x + w / 2, l.y + h / 2)
    c.rotate((l.angle * Math.PI) / 180)
    c.scale(l.fx ? -1 : 1, l.fy ? -1 : 1)
    c.globalAlpha = l.opacity
    c.filter = filter(l)
    c.globalCompositeOperation = l.blend || 'source-over'
    if (l.shadow) {
      c.shadowColor = l.shadowColor || '#080410'
      c.shadowBlur = l.softness ?? 18
      c.shadowOffsetX = l.sx ?? 8
      c.shadowOffsetY = l.sy ?? 12
    }
    c.drawImage(masked(applyFX(b.canvas, l), l), -w / 2, -h / 2, w, h)
    if (sel === l.id && !l.locked) {
      c.globalCompositeOperation = 'source-over'
      c.shadowColor = 'transparent'
      c.filter = 'none'
      c.globalAlpha = 1
      c.strokeStyle = '#ac7aff'
      c.lineWidth = Math.max(2, s.w / 520)
      c.strokeRect(-w / 2, -h / 2, w, h)
      c.fillStyle = 'white'
      const r = s.w / 145
      for (const x of [-w / 2, w / 2])
        for (const y of [-h / 2, h / 2]) c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    c.restore()
  }
}
function local(l: any, x: number, y: number) {
  const a = (-l.angle * Math.PI) / 180,
    dx = x - l.x - l.w / 2,
    dy = y - l.y - l.h / 2
  return [
    0.5 + ((dx * Math.cos(a) - dy * Math.sin(a)) * (l.fx ? -1 : 1)) / l.w,
    0.5 + ((dy * Math.cos(a) + dx * Math.sin(a)) * (l.fy ? -1 : 1)) / l.h,
  ]
}
export function CanvasStudio({
  p,
  update,
  upload,
  publish,
  commands,
  toast,
}: any) {
  const key = p.mode === 2 ? 'photo' : 'design',
    s = p[key],
    ls = s.layers
  const [sel, choose] = useState(ls.at(-1)?.id),
    [tool, useTool] = useState('Move'),
    [zoom, scale] = useState(1),
    [pan, move] = useState([0, 0]),
    [color, tint] = useState('#ff625d'),
    [size, weight] = useState(34),
    [modal, show] = useState(''),
    [dims, setDims] = useState([s.w, s.h]),
    [crop, cut] = useState([0, 0]),
    [snap, snapping] = useState(true),
    [guide, setGuide] = useState(false),
    [compare, setCompare] = useState(false),
    [flow, setFlow] = useState(1),
    [tolerance, setTolerance] = useState(55),
    [tab, setTab] = useState('Layer')
  const aiStatus = useAI(ls, toast),
    backgrounds = useBackgrounds(ls)
  const [origin, sample] = useState<any>(null)
  const ref = useRef<HTMLCanvasElement>(null),
    drag = useRef<any>(null)
  const l = ls.find((v: any) => v.id === sel)
  const change = (a: any) => update({ [key]: { ...s, ...a } })
  const edit = (a: any, id = sel) =>
    change({ layers: ls.map((v: any) => (v.id === id ? { ...v, ...a } : v)) })
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (
        modal ||
        !l ||
        l.locked ||
        ['INPUT', 'SELECT', 'TEXTAREA'].includes(
          (e.target as HTMLElement).tagName,
        )
      )
        return
      const step = e.shiftKey ? 10 : 1
      const diff: any = {
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
      }
      if (diff[e.key]) {
        e.preventDefault()
        edit({ x: l.x + diff[e.key][0], y: l.y + diff[e.key][1] })
      }
      if (e.key === 'Delete') {
        change({ layers: ls.filter((v: any) => v !== l) })
        choose(null)
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault()
        add({ ...l, id: uid(), x: l.x + 20, y: l.y + 20 })
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  const add = (v: any) => {
    setTab('Layer')
    change({ layers: [...ls, v] })
    choose(v.id)
    useTool('Move')
  }
  const asset = (a: any) => {
    if (!a.type.startsWith('image')) return
    const im = image(a.id)!
    const place = () => {
      if (!im.width) return toast('Image could not be decoded')
      const first = !ls.length && key === 'photo'
      const ratio = Math.min(
        (first ? 4096 : s.w) / im.width,
        (first ? 4096 : s.h) / im.height,
        first ? 1 : Infinity,
      )
      const w = Math.round(im.width * ratio),
        h = Math.round(im.height * ratio),
        v = {
          ...photoLayer(a.id, w, h),
          name: a.name,
          x: first ? 0 : (s.w - w) / 2,
          y: first ? 0 : (s.h - h) / 2,
        }
      if (first) {
        change({ w, h, layers: [v] })
        choose(v.id)
      } else add(v)
    }
    if (im.complete) place()
    else im.onload = place
  }
  function render(temp?: any) {
    if (!ref.current) return
    const ctx = ref.current.getContext('2d')!
    draw(
      ctx,
      compare
        ? {
            ...s,
            layers: ls.map((v: any) =>
              v === l
                ? {
                    ...v,
                    ...resetTone,
                    person: false,
                    keyed: false,
                    refine: [],
                    backdrop: '',
                    stack: [],
                    maskShape: 'None',
                    cutout: 0,
                    wand: [],
                    mask: [],
                    shadow: false,
                    blend: 'source-over',
                    frameShape: '',
                  }
                : v,
            ),
          }
        : s,
      compare ? undefined : sel,
      temp,
    )
    if (guide) {
      ctx.save()
      ctx.strokeStyle = '#ffffffaf'
      ctx.lineWidth = s.w / 1000
      ctx.beginPath()
      for (const n of [1, 2]) {
        ctx.moveTo((s.w * n) / 3, 0)
        ctx.lineTo((s.w * n) / 3, s.h)
        ctx.moveTo(0, (s.h * n) / 3)
        ctx.lineTo(s.w, (s.h * n) / 3)
      }
      ctx.stroke()
      ctx.restore()
    }
  }
  useEffect(() => {
    let live = true
    render()
    if (!ls.some((v: any) => v.asset && !image(v.asset)?.complete)) return
    Promise.allSettled(
      ls
        .filter((v: any) => v.asset && !image(v.asset)?.complete)
        .map((v: any) => image(v.asset)?.decode()),
    ).then(() => {
      if (live) render()
    })
    return () => {
      live = false
    }
  }, [s, sel, guide, compare, aiStatus, backgrounds])
  commands.current.export = () => show('Export artwork')
  const output = async (fmt: string) => {
    await prepareLayers(ls)
    await Promise.all(
      ls
        .filter((v: any) => v.asset && !v.hidden)
        .map((v: any) => image(v.asset)?.decode()),
    )
    const c = scratch(s.w, s.h)
    if (fmt === 'svg') {
      draw(c, s)
      const layers = [
        '<image width="' +
          s.w +
          '" height="' +
          s.h +
          '" href="' +
          c.canvas.toDataURL() +
          '"/>',
      ]
      await publish(
        new Blob(
          [
            '<svg xmlns="http://www.w3.org/2000/svg" width="' +
              s.w +
              '" height="' +
              s.h +
              '">' +
              layers.join('') +
              '</svg>',
          ],
          { type: 'image/svg+xml' },
        ),
        p.name + '.svg',
      )
    } else {
      draw(c, s)
      const file = await new Promise((resolve) =>
        c.canvas.toBlob(
          resolve,
          'image/' + (fmt === 'jpg' ? 'jpeg' : fmt),
          0.94,
        ),
      )
      await publish(file, p.name + '.' + fmt)
    }
    show('')
  }
  const point = (e: any) => {
    const b = ref.current!.getBoundingClientRect()
    return [
      ((e.clientX - b.left) * s.w) / b.width,
      ((e.clientY - b.top) * s.h) / b.height,
    ]
  }
  const down = (e: any) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = point(e)
    if (tool === 'Pan') {
      drag.current = { x: e.clientX, y: e.clientY, pan }
      return
    }
    if (tool === 'Sample color') {
      const sample = scratch(s.w, s.h)
      draw(sample, s)
      const rgb = sample.getImageData(x, y, 1, 1).data
      const value =
        '#' +
        Array.from(rgb.slice(0, 3), (v) =>
          v.toString(16).padStart(2, '0'),
        ).join('')
      tint(value)
      if (l && !l.locked && l.type !== 'image') edit({ color: value })
      toast('Sampled ' + value)
      useTool('Move')
      return
    }
    if (tool === 'Remove region') {
      if (!l || l.type !== 'image' || l.locked)
        return toast('Select an unlocked photo layer')
      const pt = local(l, x, y)
      if (pt.every((v) => v >= 0 && v <= 1))
        edit({ wand: [...(l.wand || []), [...pt, tolerance]] })
      return
    }
    if (tool === 'Clone stamp' || tool === 'Erase mask' || tool === 'Brush') {
      if (l?.locked) return toast('Unlock this layer to paint')
      if (!l) return toast('Select a layer or add a drawing layer')
      const pt = local(l, x, y)
      if (tool === 'Clone stamp' && (e.altKey || origin?.id !== l.id)) {
        if (pt.some((v) => v < 0 || v > 1))
          return toast('Select a source inside the layer')
        sample({ id: l.id, pt })
        toast('Source set. Paint the destination.')
        return
      }
      drag.current = {
        stroke: {
          clone: tool === 'Clone stamp' ? origin.pt : undefined,
          flow,
          erase: tool === 'Erase mask',
          points: [pt, pt],
          size: size / l.w,
          color,
        },
      }
      render(drag.current.stroke)
      return
    }
    if (l && !l.locked && !l.hidden) {
      const [u, v] = local(l, x, y),
        tol = (13 * s.w) / ref.current!.getBoundingClientRect().width
      if (
        Math.abs(u - Math.round(u)) * l.w < tol &&
        Math.abs(v - Math.round(v)) * l.h < tol &&
        u >= -tol / l.w &&
        u <= 1 + tol / l.w &&
        v >= -tol / l.h &&
        v <= 1 + tol / l.h
      ) {
        drag.current = {
          corner: true,
          v: l,
          ux: (u > 0.5 ? 1 : -1) * (l.fx ? -1 : 1),
          uy: (v > 0.5 ? 1 : -1) * (l.fy ? -1 : 1),
          x,
          y,
        }
        return
      }
    }
    const hit = [...ls]
      .reverse()
      .find(
        (v) =>
          !v.hidden &&
          !v.locked &&
          local(v, x, y).every((z) => z >= 0 && z <= 1),
      )
    choose(hit?.id)
    if (hit) drag.current = { x, y, v: hit }
  }
  const motion = (e: any) => {
    const d = drag.current
    if (!d) return
    if (d.pan)
      return move([d.pan[0] + e.clientX - d.x, d.pan[1] + e.clientY - d.y])
    const [x, y] = point(e)
    if (d.stroke) {
      d.stroke.points.push(local(l, x, y))
      render(d.stroke)
      return
    }
    if (d.corner) {
      const a = (d.v.angle * Math.PI) / 180,
        cos = Math.cos(a),
        sin = Math.sin(a)
      let w = clamp(
        Math.round(d.v.w + d.ux * ((x - d.x) * cos + (y - d.y) * sin)),
        4,
        8192,
      )
      let h = clamp(
        Math.round(d.v.h + d.uy * ((y - d.y) * cos - (x - d.x) * sin)),
        4,
        8192,
      )
      if (e.shiftKey) h = clamp(Math.round((w * d.v.h) / d.v.w), 4, 8192)
      const dx = ((w - d.v.w) * d.ux) / 2,
        dy = ((h - d.v.h) * d.uy) / 2
      edit(
        {
          x: d.v.x + (d.v.w - w) / 2 + dx * cos - dy * sin,
          y: d.v.y + (d.v.h - h) / 2 + dx * sin + dy * cos,
          w,
          h,
          ...(d.v.type === 'text' ? { size: (d.v.size * h) / d.v.h } : {}),
        },
        d.v.id,
      )
      return
    }
    let nx = Math.round(d.v.x + x - d.x),
      ny = Math.round(d.v.y + y - d.y)
    const cx = (s.w - d.v.w) / 2,
      cy = (s.h - d.v.h) / 2
    if (snap && Math.abs(nx - cx) < s.w * 0.01) nx = cx
    if (snap && Math.abs(ny - cy) < s.h * 0.01) ny = cy
    edit({ x: nx, y: ny }, d.v.id)
  }
  function resize(isCrop: boolean) {
    const [w, h] = dims.map((n: number) => clamp(Math.round(n), 1, 4096))
    change({
      w,
      h,
      layers: ls.map((v: any) =>
        isCrop
          ? { ...v, x: v.x - crop[0], y: v.y - crop[1] }
          : {
              ...v,
              x: (v.x * w) / s.w,
              y: (v.y * h) / s.h,
              w: clamp(Math.round((v.w * w) / s.w), 1, 8192),
              h: clamp(Math.round((v.h * h) / s.h), 1, 8192),
              size: (v.size * w) / s.w,
            },
      ),
    })
    show('')
  }
  const text = (t = 'New text') =>
    layer('text', {
      name: 'Text',
      text: t,
      x: s.w * 0.1,
      y: s.h * 0.35,
      w: s.w * 0.8,
      h: s.h * 0.3,
      color: '#ffffff',
      size: Math.round(s.w * 0.105),
      align: 'center',
    })
  const apply = (id: string, title: string) => {
    if (ls.length && !confirm('Replace this canvas? Undo restores it.')) return
    const layers = layout(id, title, s.w, s.h)
    change({ layers })
    choose(layers.at(-1).id)
    setTab('Layer')
    useTool('Move')
  }
  const order = (i: number, n: number) => {
    const layers = [...ls]
    layers.splice(n, 0, layers.splice(i, 1)[0])
    change({ layers })
  }
  return (
    <div className="workrow">
      <div className="column">
        <div className="inside">
          <div className="modes dock">
            <button
              className={tab !== 'FX' ? 'active' : ''}
              onClick={() => setTab('Layer')}
            >
              Tools
            </button>
            <button
              className={tab === 'FX' ? 'active' : ''}
              onClick={() => setTab('FX')}
            >
              FX library
            </button>
          </div>
          {tab === 'FX' ? (
            <Gallery l={l} edit={edit} toast={toast} />
          ) : (
            <>
              <button
                className={
                  'wide outline cutbtn ' + (tab === 'Cutout' ? 'active' : '')
                }
                disabled={!l || l.locked || l.type !== 'image'}
                onClick={() => {
                  setTab('Cutout')
                  useTool('Move')
                }}
              >
                <Scissors />
                Cutout & masks
              </button>
              <h3>Tools</h3>
              <div className="tools" style={{ marginTop: 12 }}>
                {[
                  ['Move', MousePointer2],
                  ['Pan', Hand],
                  ['Brush', Brush],
                  ['Erase mask', Eraser],
                  ['Sample color', Pipette],
                  ['Remove region', WandSparkles],
                  ['Clone stamp', Stamp],
                ].map(([t, I]: any) => (
                  <Btn
                    key={t}
                    icon={I}
                    title={t}
                    className={tool === t ? 'active' : ''}
                    onClick={() => useTool(t)}
                  />
                ))}
              </div>
              <small className="toolhint">
                {tool === 'Move'
                  ? 'Drag corners to resize · Shift locks ratio'
                  : tool}
              </small>
              {tool === 'Remove region' && (
                <>
                  <p className="hint">
                    Click a connected color region to erase it.
                  </p>
                  <Range
                    name="Tolerance"
                    value={tolerance}
                    max={240}
                    onChange={setTolerance}
                  />
                  {l?.wand?.length > 0 && (
                    <button onClick={() => edit({ wand: [] })}>
                      Restore regions
                    </button>
                  )}
                </>
              )}
              {tool === 'Clone stamp' && (
                <p className="hint">
                  {origin?.id === l?.id && origin
                    ? 'Paint to copy. Alt-click to replace the source.'
                    : 'Click once to sample, then paint on the same layer.'}
                </p>
              )}
              {['Brush', 'Erase mask', 'Clone stamp'].includes(tool) && (
                <>
                  <Range
                    name="Flow"
                    value={flow}
                    step={0.01}
                    max={1}
                    onChange={setFlow}
                  />{' '}
                  <Range
                    name="Brush size"
                    value={size}
                    min={1}
                    max={240}
                    onChange={weight}
                  />
                  <input
                    aria-label="Brush color"
                    type="color"
                    value={color}
                    onChange={(e) => tint(e.target.value)}
                  />
                  <Btn
                    className="wide"
                    text="New drawing layer"
                    icon={Plus}
                    onClick={() => {
                      const a = layer('drawing', { x: 0, y: 0, w: s.w, h: s.h })
                      add(a)
                      useTool('Brush')
                    }}
                  />
                  {l && (
                    <Btn
                      text="Clear strokes"
                      onClick={() => edit({ mask: [] })}
                    />
                  )}
                </>
              )}
              <hr />
              <h3>Elements</h3>
              <Btn
                icon={Type}
                text="Add text"
                className="wide outline"
                onClick={() => add(text())}
              />
              <div className="tools" style={{ marginTop: 10 }}>
                {[
                  ['rect', Square],
                  ['ellipse', Circle],
                  ['triangle', Triangle],
                  ['star', Star],
                  ['hexagon', Hexagon],
                  ['diamond', Diamond],
                ].map(([type, I]: any) => (
                  <Btn
                    key={type}
                    icon={I}
                    title={type}
                    onClick={() =>
                      add(
                        layer(type, {
                          x: s.w * 0.25,
                          y: s.h * 0.25,
                          w: s.w * 0.4,
                          h: s.h * 0.4,
                        }),
                      )
                    }
                  />
                ))}
                {['★', '♥', '✦', '⚡', '➜', '✿'].map((t) => (
                  <button key={t} onClick={() => add(text(t))}>
                    {t}
                  </button>
                ))}
              </div>
              <hr />
              <h3>Project assets</h3>
              <Assets {...{ p, upload, add: asset }} />
              <hr />
              <h3>Templates</h3>
              {[
                ['desert', 'MOTION'],
                ['peaks', 'ASCEND'],
                ['city', 'MIDNIGHT'],
                ['surf', 'FLOW'],
              ].map(([id, t]) => (
                <button
                  key={id}
                  className="wide"
                  style={{
                    background:
                      'linear-gradient(#0004,#0005),url(' +
                      media.get(id) +
                      ') center/cover',
                    color: 'white',
                    fontWeight: 800,
                    height: 63,
                  }}
                  onClick={() => apply(id, t)}
                >
                  {t}
                </button>
              ))}
            </>
          )}{' '}
        </div>
        <Split />
      </div>
      <div className="workspace">
        <div className="tabs">
          {['Resize', 'Crop'].map((m, i) => (
            <Btn
              key={m}
              icon={i ? Crop : Maximize}
              text={m}
              onClick={() => {
                setDims([s.w, s.h])
                cut([0, 0])
                show(m)
              }}
            />
          ))}
          <Btn
            title="Thirds grid"
            icon={Grid3x3}
            className={guide ? 'active' : ''}
            onClick={() => setGuide(!guide)}
          />
          <Btn
            title="Hold to compare"
            icon={SplitSquareHorizontal}
            onPointerDown={(e: any) => {
              e.currentTarget.setPointerCapture(e.pointerId)
              setCompare(true)
            }}
            onLostPointerCapture={() => setCompare(false)}
          />
          <div className="spacer" />
          <Btn
            icon={Minus}
            title="Zoom out"
            onClick={() => scale(Math.max(0.2, zoom - 0.2))}
          />
          <button
            onClick={() => {
              scale(1)
              move([0, 0])
            }}
          >
            {Math.round(zoom * 100)}%
          </button>
          <Btn
            icon={Plus}
            title="Zoom in"
            onClick={() => scale(Math.min(5, zoom + 0.2))}
          />
        </div>
        <div
          className="stage"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            const a = [...stock, ...p.assets].find(
              (x) => x.id === e.dataTransfer.getData('asset'),
            )
            if (a) asset(a)
          }}
        >
          <canvas
            width={s.w}
            height={s.h}
            ref={ref}
            style={{
              width: 'min(90cqw,' + (90 * s.w) / s.h + 'cqh)',
              transform:
                'translate(' +
                pan[0] +
                'px,' +
                pan[1] +
                'px) scale(' +
                zoom +
                ')',
              cursor:
                tool === 'Pan'
                  ? 'grab'
                  : tool === 'Move'
                    ? 'move'
                    : 'crosshair',
              background:
                'repeating-conic-gradient(#999 0 25%,#bbb 0 50%) 0/20px 20px',
            }}
            onPointerDown={down}
            onPointerMove={motion}
            onPointerCancel={() => {
              drag.current = null
              render()
            }}
            onPointerUp={() => {
              if (drag.current?.stroke)
                edit({ mask: [...l.mask, drag.current.stroke] })
              drag.current = null
            }}
          />
        </div>
        <div className="tabs">
          {s.w} × {s.h} px
          <div className="spacer" />
          <button onClick={() => snapping(!snap)}>
            Snap {snap ? 'on' : 'off'}
          </button>
        </div>
      </div>
      <div className="column end">
        <Split side="right" />
        <div className="inside">
          <div className="row">
            <h3>Layers</h3>
            <Btn
              icon={Plus}
              title="Add blank layer"
              onClick={() =>
                add(
                  layer('drawing', {
                    name: 'Drawing',
                    w: s.w,
                    h: s.h,
                    x: 0,
                    y: 0,
                  }),
                )
              }
            />
          </div>
          {[...ls].reverse().map((v: any, j: number) => {
            const i = ls.length - 1 - j
            return (
              <div
                key={v.id}
                className={'lineitem ' + (v.id === sel ? 'active' : '')}
              >
                <Btn
                  icon={v.hidden ? EyeOff : Eye}
                  title="Show or hide"
                  onClick={() => edit({ hidden: !v.hidden }, v.id)}
                />
                <Btn
                  title={v.locked ? 'Unlock layer' : 'Lock layer'}
                  icon={v.locked ? Lock : Unlock}
                  onClick={() => edit({ locked: !v.locked }, v.id)}
                />
                <button
                  className="name"
                  onClick={() => {
                    choose(v.id)
                    setTab('Layer')
                  }}
                >
                  {v.text || v.name}
                </button>
                <Btn
                  icon={ChevronUp}
                  title="Raise"
                  disabled={!j}
                  onClick={() => order(i, i + 1)}
                />
                <Btn
                  icon={ChevronDown}
                  title="Lower"
                  disabled={!i}
                  onClick={() => order(i, i - 1)}
                />
              </div>
            )
          })}
          <div className="row">
            Background
            <input
              style={{ width: 52 }}
              type="color"
              value={s.bg.slice(0, 7)}
              onChange={(e) => change({ bg: e.target.value })}
            />
            <button onClick={() => change({ bg: '#00000000' })}>Clear</button>
          </div>
          <hr />
          {l && l.locked ? (
            <p>Unlock this layer to edit.</p>
          ) : l ? (
            <>
              {l.type === 'image' && (
                <button
                  className={
                    'wide outline keyToggle ' +
                    (tab === 'Cutout' ? 'active' : '')
                  }
                  onClick={() => {
                    setTab('Cutout')
                    useTool('Move')
                  }}
                >
                  <Scissors />
                  Remove BG
                </button>
              )}
              <div className="modes">
                {['Layer', 'Style', 'Color', 'FX'].map((x) => (
                  <button
                    key={x}
                    className={tab === x ? 'active' : ''}
                    onClick={() => setTab(x)}
                  >
                    {x}
                  </button>
                ))}
              </div>
              {tab === 'Cutout' && l.type === 'image' ? (
                <CutPanel
                  assets={p.assets}
                  key={l.id}
                  c={l}
                  edit={edit}
                  source={() => image(l.asset)}
                  status={aiStatus}
                />
              ) : tab === 'FX' ? (
                <Stack l={l} edit={edit} toast={toast} />
              ) : tab === 'Style' ? (
                <>
                  <BrushStyle l={l} edit={edit} />
                  {l.type === 'image' && (
                    <>
                      <label>Frame</label>
                      <div className="tools">
                        {['None', 'Rounded', 'Oval'].map((frameShape) => (
                          <button
                            key={frameShape}
                            onClick={() => edit({ frameShape })}
                          >
                            {frameShape}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : tab === 'Color' ? (
                <>
                  <Looks l={l} edit={edit} />
                  {l.type === 'image' && <Tone l={l} edit={edit} />}
                </>
              ) : (
                <>
                  <div className="row">
                    <h3>Properties</h3>
                    <Btn
                      icon={Copy}
                      title="Duplicate layer"
                      onClick={() =>
                        add({ ...l, id: uid(), x: l.x + 20, y: l.y + 20 })
                      }
                    />
                    <Btn
                      icon={Trash2}
                      title="Delete layer"
                      onClick={() => {
                        change({ layers: ls.filter((x: any) => x !== l) })
                        choose(null)
                      }}
                    />
                  </div>
                  <Arrange l={l} s={s} edit={edit} />
                  {l.type === 'text' && (
                    <>
                      <textarea
                        aria-label="Text"
                        value={l.text}
                        onChange={(e) => edit({ text: e.target.value })}
                      />
                      <select
                        value={l.font}
                        aria-label="Font"
                        onChange={(e) => edit({ font: e.target.value })}
                      >
                        {[
                          'Space Grotesk',
                          'Inter',
                          'Georgia',
                          'Arial',
                          'monospace',
                          'Impact',
                          ...p.assets
                            .filter((a: any) =>
                              /\.(ttf|otf|woff2?)$/i.test(a.name),
                            )
                            .map((a: any) => a.name),
                        ].map((f) => (
                          <option key={f}>{f}</option>
                        ))}
                      </select>
                      <Field
                        name="Font size"
                        type="number"
                        value={l.size}
                        onChange={(n: number) =>
                          edit({ size: clamp(n, 1, 2000) })
                        }
                      />
                      <div className="tools">
                        <button
                          className={l.bold ? 'active' : ''}
                          onClick={() => edit({ bold: !l.bold })}
                        >
                          Bold
                        </button>
                        {['left', 'center', 'right'].map((a) => (
                          <button key={a} onClick={() => edit({ align: a })}>
                            {a}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  {l.type !== 'image' && (
                    <Field
                      name="Color"
                      type="color"
                      value={l.color}
                      onChange={(color: string) => edit({ color })}
                    />
                  )}
                  <div className="twocol">
                    {['x', 'y', 'w', 'h'].map((k) => (
                      <Field
                        key={k}
                        name={k.toUpperCase()}
                        type="number"
                        value={Math.round(l[k])}
                        onChange={(v: number) =>
                          edit({
                            [k]: clamp(v, 'wh'.includes(k) ? 1 : -8192, 8192),
                          })
                        }
                      />
                    ))}
                  </div>
                  <div className="tools">
                    <Btn
                      icon={RotateCw}
                      title="Rotate"
                      onClick={() => edit({ angle: (l.angle + 90) % 360 })}
                    />
                    <Btn
                      icon={FlipHorizontal}
                      title="Flip horizontal"
                      onClick={() => edit({ fx: !l.fx })}
                    />
                    <Btn
                      icon={FlipVertical}
                      title="Flip vertical"
                      onClick={() => edit({ fy: !l.fy })}
                    />
                    <Btn
                      text="Center"
                      onClick={() =>
                        edit({ x: (s.w - l.w) / 2, y: (s.h - l.h) / 2 })
                      }
                    />
                  </div>
                  {l.type === 'image' && (
                    <>
                      <Btn
                        text="Fill background"
                        className="wide"
                        onClick={() => {
                          const v = { ...l, x: 0, y: 0, w: s.w, h: s.h }
                          change({
                            layers: [v, ...ls.filter((t: any) => t !== l)],
                          })
                        }}
                      />
                      <Range
                        name="Remove corner color"
                        max={250}
                        value={l.cutout || 0}
                        onChange={(cutout: number) => edit({ cutout })}
                      />
                    </>
                  )}
                  {Object.entries({
                    opacity: 1,
                    angle: 360,
                    brightness: 200,
                    contrast: 200,
                    saturate: 250,
                    hue: 360,
                    blur: 20,
                    sharp: 100,
                  }).map(([k, max]) => (
                    <Range
                      name={k}
                      key={k}
                      value={l[k]}
                      max={max}
                      step={max === 1 ? 0.01 : 1}
                      onChange={(v: number) => edit({ [k]: v })}
                    />
                  ))}
                </>
              )}{' '}
            </>
          ) : (
            <p>Import a photo, choose a template or add elements to start.</p>
          )}
        </div>
      </div>
      {modal && (
        <Modal title={modal} close={() => show('')}>
          {modal === 'Export artwork' ? (
            <>
              <p>
                Download and add a copy to your shared assets. SVG embeds the
                composited raster image.
              </p>
              {['png', 'jpg', 'webp', 'svg'].map((fmt) => (
                <Btn
                  className="wide outline"
                  key={fmt}
                  text={fmt.toUpperCase()}
                  onClick={() => output(fmt).catch(toast)}
                />
              ))}
            </>
          ) : (
            <>
              <select
                className="wide"
                defaultValue=""
                onChange={(e) => setDims(presets[e.target.value] || dims)}
              >
                <option value="">Custom size</option>
                {Object.keys(presets).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {modal === 'Crop' &&
                ['Left', 'Top'].map((k, i) => (
                  <Field
                    key={k}
                    type="number"
                    name={k}
                    value={crop[i]}
                    onChange={(v: number) =>
                      cut(crop.map((n, j) => (i === j ? v : n)))
                    }
                  />
                ))}
              {['Width', 'Height'].map((k, i) => (
                <Field
                  key={k}
                  type="number"
                  name={k}
                  value={dims[i]}
                  onChange={(v: number) =>
                    setDims(dims.map((n, j) => (i === j ? v : n)))
                  }
                />
              ))}
              <Btn
                className="primary wide"
                text="Apply"
                onClick={() => resize(modal === 'Crop')}
              />
            </>
          )}
        </Modal>
      )}
    </div>
  )
}
