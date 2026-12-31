import { KeyControls, ShapeControls, masked } from './CutPanel'
import { buffer, cutSource } from './cutout'
import { applyFX, trimFX } from './fx'
import React, { useEffect, useRef } from 'react'
import { clip, media, clamp, Range, Btn, Field } from './shared'
import { Select, blends, Looks, filter } from './effects'
import {
  DiamondPlus,
  DiamondMinus,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
} from 'lucide-react'

export const base = (c: any) => ({
  x: c.x,
  y: c.y,
  zoom: c.zoom,
  angle: c.angle ?? 0,
  opacity: c.opacity ?? 100,
})
export function tween(c: any, pos: number) {
  const keys = c.keys || []
  if (!keys.length) return base(c)
  const i = keys.findIndex((k: any) => k.at >= pos)
  if (i === 0) return base(keys[0])
  if (i < 0) return base(keys.at(-1))
  const a = keys[i - 1],
    b = keys[i]
  let t = (pos - a.at) / (b.at - a.at)
  if (c.ease === 'Smooth') t = t * t * (3 - 2 * t)
  if (c.ease === 'Ease in') t = t * t
  if (c.ease === 'Ease out') t = t * (2 - t)
  const val: any = base(c)
  for (const k of Object.keys(val)) val[k] = a[k] + (b[k] - a[k]) * t
  return val
}
export function trimmed(c: any, from: number, to: number) {
  const pos = (n: number) => n / c.len
  const keys = c.keys?.length
    ? [
        { ...tween(c, pos(from)), at: 0 },
        ...c.keys
          .filter((k: any) => k.at > pos(from) && k.at < pos(to))
          .map((k: any) => ({ ...k, at: (k.at * c.len - from) / (to - from) })),
        { ...tween(c, pos(to)), at: 1 },
      ]
    : []
  return {
    ...c,
    keys,
    ...trimFX(c, from, to),
    start: c.start + from,
    offset: c.offset + from * c.speed,
    len: to - from,
  }
}
export function parseSrt(src: string) {
  const toSec = (s: string) =>
    s
      .replace(',', '.')
      .split(':')
      .reduce((v, n) => v * 60 + Number(n), 0)
  const items = []
  for (const block of src.trim().split(/\r?\n\s*\r?\n/)) {
    const match = block.match(
      /(\d+:\d{2}:\d{2}[.,]\d+)\s*-->\s*(\d+:\d{2}:\d{2}[.,]\d+)[^\n]*\n([\s\S]*)/,
    )
    if (!match) continue
    const start = toSec(match[1]),
      len = toSec(match[2]) - start
    if (len > 0 && start + len <= 600)
      items.push({
        ...clip('', 'text', start, len, 2),
        text: match[3].trim().replace(/<[^>]+>/g, ''),
        size: 5,
        y: 85,
        label: true,
      })
  }
  return items
}
export function toSrt(items: any[]) {
  const stamp = (s: number) =>
    new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ',')
  return items
    .filter((c) => c.type === 'text')
    .sort((a, b) => a.start - b.start)
    .map((c, i) =>
      [i + 1, stamp(c.start) + ' --> ' + stamp(c.start + c.len), c.text].join(
        '\n',
      ),
    )
    .join('\n\n')
}
export function Keyframes({ c, edit, time, jump }: any) {
  const at = clamp((time - c.start) / c.len, 0, 1),
    val = tween(c, at),
    keys = c.keys || [],
    exists = keys.find((k: any) => Math.abs(k.at - at) < 0.0005)
  function apply(a: any, force = false) {
    if (!keys.length && !force) return edit(a)
    edit({
      keys: [
        ...keys.filter((k: any) => k !== exists),
        { ...val, ...a, at },
      ].sort((a, b) => a.at - b.at),
    })
  }
  const range = (name: string, key: string, min: number, max: number) => (
    <Range
      name={name}
      min={min}
      max={max}
      value={val[key]}
      onChange={(v: number) => apply({ [key]: v })}
    />
  )
  return (
    <>
      <div className="row">
        <b>Keyframes</b>
        <Btn
          icon={exists ? DiamondMinus : DiamondPlus}
          title={exists ? 'Remove keyframe' : 'Add keyframe'}
          className="active"
          onClick={() =>
            exists
              ? edit({ keys: keys.filter((k: any) => k !== exists), ...val })
              : apply({}, true)
          }
        />
      </div>
      <small>
        {keys.length
          ? 'Move the playhead, then adjust a slider to add a key.'
          : 'Add a key to animate position, zoom, rotation and opacity.'}
      </small>
      <div className="tools">
        {keys.map((k: any) => (
          <button
            key={k.at}
            className={exists === k ? 'active' : ''}
            onClick={() => jump(c.start + c.len * k.at)}
          >
            ◆ {(k.at * c.len).toFixed(2)}s
          </button>
        ))}
      </div>
      <Select
        name="Easing"
        value={c.ease || 'Linear'}
        options={['Linear', 'Smooth', 'Ease in', 'Ease out']}
        onChange={(ease: string) => edit({ ease })}
      />
      {range('Horizontal', 'x', -50, 150)}
      {range('Vertical', 'y', -50, 150)}
      {range('Scale', 'zoom', 5, 400)}
      {range('Rotation', 'angle', -360, 360)}
      {range('Opacity', 'opacity', 0, 100)}
      <div className="tools">
        <Btn
          icon={FlipHorizontal}
          title="Mirror X"
          onClick={() => edit({ fx: !c.fx })}
        />
        <Btn
          icon={FlipVertical}
          title="Mirror Y"
          onClick={() => edit({ fy: !c.fy })}
        />
        <Btn
          icon={RotateCw}
          title="Rotate 90°"
          onClick={() => apply({ angle: (val.angle + 90) % 360 })}
        />
        <button
          onClick={() =>
            edit({
              x: 50,
              y: 50,
              zoom: 100,
              angle: 0,
              opacity: 100,
              fx: false,
              fy: false,
              keys: [],
            })
          }
        >
          Reset
        </button>
      </div>
      <hr />
      <h3>Transition</h3>
      <Select
        name="Style"
        value={c.transitionType || 'Fade'}
        options={[
          'Fade',
          'Wipe',
          'Slide',
          'Zoom',
          'Iris',
          'Spin',
          'Blinds',
          'Clock',
          'Bounce',
          'Flip',
          'Rise',
          'Diagonal',
        ]}
        onChange={(transitionType: string) =>
          edit({ transitionType, transition: c.transition || 0.4 })
        }
      />
      <Select
        name="Apply to"
        options={['Both ends', 'Entrance', 'Exit']}
        value={c.edges || 'Both ends'}
        onChange={(edges: string) => edit({ edges })}
      />
      <Range
        name="Transition (s)"
        max={4}
        step={0.05}
        value={c.transition}
        onChange={(transition: number) => edit({ transition })}
      />
    </>
  )
}
export function Effects({ c, edit }: any) {
  return (
    <>
      <Select
        name="Blend mode"
        value={c.blend || 'source-over'}
        options={blends}
        onChange={(blend: string) => edit({ blend })}
      />
      {c.type === 'text' ? (
        <>
          <Range
            name="Typewriter (s)"
            max={Math.min(10, c.len)}
            step={0.05}
            value={c.typing || 0}
            onChange={(typing: number) => edit({ typing })}
          />
          <Select
            name="Typeface"
            value={c.font || 'Inter'}
            options={[
              'Inter',
              'Space Grotesk',
              'Georgia',
              'Arial',
              'Impact',
              'monospace',
            ]}
            onChange={(font: string) => edit({ font })}
          />
          <button
            className={'wide outline ' + (c.label ? 'active' : '')}
            onClick={() => edit({ label: !c.label })}
          >
            Caption background
          </button>
          {c.label && (
            <Field
              name="Background color"
              type="color"
              value={c.box || '#101014'}
              onChange={(box: string) => edit({ box })}
            />
          )}
          <Range
            name="Outline"
            max={16}
            value={c.stroke || 0}
            onChange={(stroke: number) => edit({ stroke })}
          />
        </>
      ) : (
        <>
          <Looks l={c} edit={edit} />
          <Range
            name="Hue"
            max={360}
            value={c.hue || 0}
            onChange={(hue: number) => edit({ hue })}
          />
          <ShapeControls c={c} edit={edit} />
          <button
            className={'wide outline ' + (c.keyed ? 'active' : '')}
            onClick={() => edit({ keyed: !c.keyed, person: false })}
          >
            Chroma key
          </button>
          {c.keyed && <KeyControls c={c} edit={edit} />}
        </>
      )}
    </>
  )
}
export function renderClip(
  ctx: CanvasRenderingContext2D,
  c: any,
  el: any,
  t: number,
  w: number,
  h: number,
) {
  const pose = tween(c, t / c.len),
    edge = Math.min(
      c.transition,
      c.len / (c.edges && c.edges !== 'Both ends' ? 1 : 2),
    )
  const phase = edge
    ? clamp(
        Math.min(
          c.edges === 'Exit' ? Infinity : t,
          c.edges === 'Entrance' ? Infinity : c.len - t,
        ) / edge,
        0,
        1,
      )
    : 1
  ctx.save()
  ctx.globalCompositeOperation = c.blend || 'source-over'
  ctx.globalAlpha = pose.opacity / 100
  let zoom = pose.zoom / 100
  switch (c.transitionType) {
    case 'Blinds':
      ctx.beginPath()
      for (let j = 0; j < 9; j++) ctx.rect(0, (h * j) / 9, w, (h * phase) / 9)
      ctx.clip()
      break
    case 'Diagonal':
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(w * 2 * phase, 0)
      ctx.lineTo(0, h * 2 * phase)
      ctx.clip()
      break
    case 'Clock':
      ctx.beginPath()
      ctx.moveTo(w / 2, h / 2)
      ctx.arc(
        w / 2,
        h / 2,
        Math.hypot(w, h),
        -Math.PI / 2,
        Math.PI * (2 * phase - 0.5),
      )
      ctx.clip()
      break
    case 'Rise':
      ctx.translate(0, (1 - phase) ** 2 * h)
      break
    case 'Spin':
      zoom *= phase
      break
    case 'Bounce':
      zoom *= 1 + 2.7 * (phase - 1) ** 3 + 1.7 * (phase - 1) ** 2
      break
    case 'Slide':
      ctx.translate((1 - phase) * w * (t < c.len / 2 ? -1 : 1), 0)
      break
    case 'Wipe':
      ctx.beginPath()
      ctx.rect(0, 0, w * phase, h)
      ctx.clip()
      break
    case 'Iris':
      ctx.beginPath()
      ctx.arc(w / 2, h / 2, Math.hypot(w, h) * 0.5 * phase, 0, Math.PI * 2)
      ctx.clip()
      break
    case 'Zoom':
      zoom *= phase
      break
    default:
      ctx.globalAlpha *= phase
  }
  ctx.translate((pose.x * w) / 100, (pose.y * h) / 100)
  if (c.transitionType === 'Spin') ctx.rotate((1 - phase) * Math.PI)
  if (c.transitionType === 'Flip') ctx.scale(Math.sin((phase * Math.PI) / 2), 1)
  ctx.rotate((pose.angle * Math.PI) / 180)
  ctx.scale(zoom * (c.fx ? -1 : 1), zoom * (c.fy ? -1 : 1))
  if (c.type === 'text') {
    const size = (c.size * h) / 100
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + size + 'px "' + (c.font || 'Inter') + '",sans-serif'
    let text = c.text
    if (c.typing) {
      const letters = Array.from(
        new Intl.Segmenter().segment(text),
        (v) => v.segment,
      )
      text = letters
        .slice(0, Math.ceil((letters.length * t) / c.typing))
        .join('')
    }
    const lines = text.split('\n')
    for (const [i, line] of lines.entries()) {
      const y = (i - (lines.length - 1) / 2) * size * 1.25
      if (c.label) {
        const width =
          Math.min(w * 0.93, ctx.measureText(line).width) + size * 0.65
        ctx.fillStyle = c.box || '#101014'
        ctx.beginPath()
        ctx.roundRect(
          -width / 2,
          y - size * 0.62,
          width,
          size * 1.24,
          size * 0.13,
        )
        ctx.fill()
      }
      ctx.shadowColor = '#0008'
      ctx.shadowBlur = 6
      if (c.stroke) {
        ctx.lineJoin = 'round'
        ctx.lineWidth = (c.stroke * h) / 720
        ctx.strokeStyle = '#111'
        ctx.strokeText(line, 0, y, w * 0.93)
      }
      ctx.fillStyle = c.color
      ctx.fillText(line, 0, y, w * 0.93)
      ctx.shadowBlur = 0
    }
  } else if (el) {
    const iw = el.videoWidth || el.naturalWidth,
      ih = el.videoHeight || el.naturalHeight
    if (iw && ih && (c.type !== 'video' || el.readyState >= 2)) {
      const x = (iw * (c.cropLeft || 0)) / 100,
        y = (ih * (c.cropTop || 0)) / 100
      const sw = Math.max(1, iw * (1 - (c.cropRight || 0) / 100) - x),
        sh = Math.max(1, ih * (1 - (c.cropBottom || 0) / 100) - y)
      const k = (c.fit === 'Cover' ? Math.max : Math.min)(w / sw, h / sh)
      const rw = sw * k,
        rh = sh * k
      let surface = cutSource(el, c)
      if (
        x ||
        y ||
        sw !== iw ||
        sh !== ih ||
        c.stack?.length ||
        (c.maskShape && c.maskShape !== 'None')
      ) {
        const ratio = Math.min(1, Math.max(w, h) / Math.max(sw, sh))
        const b = buffer(
          'layer',
          Math.max(1, Math.round(sw * ratio)),
          Math.max(1, Math.round(sh * ratio)),
        )
        const scaleX = surface === el ? 1 : surface.width / iw,
          scaleY = surface === el ? 1 : surface.height / ih
        b.drawImage(
          surface,
          x * scaleX,
          y * scaleY,
          sw * scaleX,
          sh * scaleY,
          0,
          0,
          b.canvas.width,
          b.canvas.height,
        )
        surface = masked(
          applyFX(b.canvas, c, c.freezeAt == null ? t : 0),
          c,
          (w * ratio) / k,
          (h * ratio) / k,
        )
      }
      ctx.filter = filter(c)
      ctx.drawImage(surface, -rw / 2, -rh / 2, rw, rh)
    }
  }
  ctx.restore()
}
export function Strip({ c }: any) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let done = false
    const node = ref.current!,
      ctx = node.getContext('2d')!
    const src = media.get(c.asset)
    if (!src) return
    if (c.type === 'audio') {
      const audio = new OfflineAudioContext(1, 1, 16000)
      fetch(src)
        .then((r) => r.arrayBuffer())
        .then((b) => audio.decodeAudioData(b))
        .then((buf) => {
          if (done) return
          const data = buf.getChannelData(0)
          ctx.fillStyle = '#92ccff'
          for (let x = 0; x < node.width; x += 3) {
            let amp = 0
            const at =
              (c.offset + (c.speed * c.len * x) / node.width) * buf.sampleRate
            for (let i = 0; i < 250; i += 5)
              amp = Math.max(amp, Math.abs(data[Math.floor(at) + i] || 0))
            ctx.fillRect(x, 20 - 18 * amp, 2, 1 + 36 * amp)
          }
        })
        .catch(() => {})
      return () => {
        done = true
      }
    }
    const el =
      c.type === 'image' ? new Image() : document.createElement('video')
    if (el instanceof HTMLVideoElement) {
      el.muted = true
      let i = 0
      const next = () => {
        if (!done)
          el.currentTime = Math.min(
            el.duration - 0.001,
            c.freezeAt ?? c.offset + (c.len * c.speed * (i + 0.5)) / 8,
          )
      }
      el.onloadedmetadata = next
      el.onseeked = () => {
        ctx.drawImage(el, i * 80, 0, 80, 40)
        if (++i < 8) next()
      }
    } else
      el.onload = () => {
        for (let i = 0; i < 8; i++) ctx.drawImage(el, i * 80, 0, 80, 40)
      }
    el.src = src
    return () => {
      done = true
      el.removeAttribute('src')
      if (el instanceof HTMLVideoElement) el.load()
    }
  }, [c.asset, c.len, c.speed, c.offset, c.freezeAt])
  return <canvas ref={ref} width="640" height="40" className="film" />
}
