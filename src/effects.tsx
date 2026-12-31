import React from 'react'
import { Range, Field, Btn, media, clamp } from './shared'
import {
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
} from 'lucide-react'
export const looks: Record<string, string> = {
  Original: 'none',
  Cinema: 'contrast(122%) saturate(126%) hue-rotate(-9deg)',
  Noir: 'grayscale(1) contrast(142%)',
  Golden: 'sepia(.4) saturate(145%) contrast(107%)',
  Frost: 'hue-rotate(23deg) saturate(85%) brightness(111%)',
  Matte: 'contrast(82%) saturate(80%) brightness(110%)',
  Punch: 'contrast(135%) saturate(170%)',
  Vintage: 'sepia(.68) contrast(92%) brightness(105%)',
  Dream: 'brightness(116%) saturate(120%) contrast(83%)',
}
export const blends = [
  'source-over',
  'multiply',
  'screen',
  'overlay',
  'soft-light',
  'hard-light',
  'color-dodge',
  'color-burn',
  'darken',
  'lighten',
  'difference',
  'exclusion',
  'hue',
  'saturation',
  'color',
  'luminosity',
]
export function filter(l: any) {
  const look = looks[l.look]
  return (
    'brightness(' +
    l.brightness +
    '%) contrast(' +
    l.contrast +
    '%) saturate(' +
    l.saturate +
    '%) hue-rotate(' +
    (l.hue || 0) +
    'deg) blur(' +
    l.blur +
    'px)' +
    (look && look !== 'none' ? ' ' + look : '')
  )
}
export function Looks({ l, edit }: any) {
  const src = media.get(l.type === 'image' ? l.asset : 'desert')
  return (
    <div className="looks">
      {Object.entries(looks).map(([name, f]) => (
        <button
          key={name}
          className={(l.look || 'Original') === name ? 'chosen' : ''}
          onClick={() => edit({ look: name })}
        >
          <img src={src} style={{ filter: f }} />
          {name}
        </button>
      ))}
    </div>
  )
}
export function Select({ name, value, options, onChange }: any) {
  return (
    <label className="choice">
      {name}
      <select
        aria-label={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((v: string) => (
          <option key={v} value={v}>
            {v === 'source-over' ? 'Normal' : v}
          </option>
        ))}
      </select>
    </label>
  )
}
export function BrushStyle({ l, edit }: any) {
  const range = (
    name: string,
    k: string,
    val: number,
    min: number,
    max: number,
    step = 1,
  ) => (
    <Range
      {...{
        name,
        value: l[k] ?? val,
        min,
        max,
        step,
        onChange: (v: number) => edit({ [k]: v }),
      }}
    />
  )
  return (
    <>
      <Select
        name="Blend mode"
        options={blends}
        value={l.blend || 'source-over'}
        onChange={(blend: string) => edit({ blend })}
      />
      {l.type === 'text' && (
        <>
          <div className="tools">
            <button
              className={l.italic ? 'active' : ''}
              onClick={() => edit({ italic: !l.italic })}
            >
              <i
                style={{
                  background: 'none',
                  boxShadow: 'none',
                  width: 'auto',
                  height: 'auto',
                }}
              >
                Italic
              </i>
            </button>
            <button
              className={l.upper ? 'active' : ''}
              onClick={() => edit({ upper: !l.upper })}
            >
              ALL CAPS
            </button>
          </div>
          {range('Letter spacing', 'tracking', 0, -10, 50)}
          {range('Line height', 'leading', 1.15, 0.5, 2.5, 0.05)}
        </>
      )}
      {!['image', 'drawing'].includes(l.type) && (
        <>
          <Select
            name="Fill"
            options={['Solid', 'Linear gradient', 'Radial gradient']}
            value={l.fill || 'Solid'}
            onChange={(fill: string) => edit({ fill })}
          />
          <div className="twocol">
            <Field
              name="Base color"
              type="color"
              value={l.color}
              onChange={(color: string) => edit({ color })}
            />
            {l.fill && l.fill !== 'Solid' && (
              <Field
                name="Second color"
                type="color"
                value={l.second || '#ff9368'}
                onChange={(second: string) => edit({ second })}
              />
            )}
          </div>
          {l.fill === 'Linear gradient' &&
            range('Direction', 'direction', 30, 0, 360)}
          {range('Outline', 'stroke', 0, 0, 50)}
          {l.stroke > 0 && (
            <Field
              name="Outline color"
              type="color"
              value={l.strokeColor || '#111111'}
              onChange={(strokeColor: string) => edit({ strokeColor })}
            />
          )}
          {l.type === 'rect' &&
            range(
              'Corner radius',
              'radius',
              0,
              0,
              Math.floor(Math.min(l.w, l.h) / 2),
            )}
        </>
      )}
      <button
        className={'wide outline ' + (l.shadow ? 'active' : '')}
        onClick={() => edit({ shadow: !l.shadow })}
      >
        {l.shadow ? 'Disable shadow' : 'Add shadow'}
      </button>
      {l.shadow && (
        <>
          <Field
            name="Shadow color"
            value={l.shadowColor || '#080410'}
            type="color"
            onChange={(shadowColor: string) => edit({ shadowColor })}
          />
          {range('Softness', 'softness', 18, 0, 120)}
          {range('Offset X', 'sx', 8, -150, 150)}
          {range('Offset Y', 'sy', 12, -150, 150)}
        </>
      )}
    </>
  )
}
export function Arrange({ s, l, edit }: any) {
  const w = s.w - l.w,
    h = s.h - l.h
  return (
    <div className="tools arrange">
      {[
        AlignStartVertical,
        AlignCenterVertical,
        AlignEndVertical,
        AlignStartHorizontal,
        AlignCenterHorizontal,
        AlignEndHorizontal,
      ].map((I, i) => (
        <Btn
          key={i}
          title={
            [
              'Align left',
              'Center horizontally',
              'Align right',
              'Align top',
              'Center vertically',
              'Align bottom',
            ][i]
          }
          icon={I}
          onClick={() =>
            edit(i < 3 ? { x: (w * i) / 2 } : { y: (h * (i - 3)) / 2 })
          }
        />
      ))}
    </div>
  )
}
export function shape(b: CanvasRenderingContext2D, l: any) {
  const { w, h } = l
  if (l.fill && l.fill !== 'Solid') {
    const theta = ((l.direction ?? 30) * Math.PI) / 180,
      dx = (w * Math.cos(theta)) / 2,
      dy = (h * Math.sin(theta)) / 2
    const g =
      l.fill === 'Radial gradient'
        ? b.createRadialGradient(
            w / 2,
            h / 2,
            0,
            w / 2,
            h / 2,
            Math.max(w, h) * 0.6,
          )
        : b.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy)
    g.addColorStop(0, l.color)
    g.addColorStop(1, l.second || '#ff9368')
    b.fillStyle = g
  }
  b.lineWidth = l.stroke || 1
  b.strokeStyle = l.strokeColor || '#111111'
  b.lineJoin = 'round'
  if (l.type === 'text') {
    b.font =
      (l.italic ? 'italic ' : '') +
      (l.bold ? 'bold ' : '') +
      l.size +
      'px "' +
      l.font +
      '",sans-serif'
    b.letterSpacing = (l.tracking || 0) + 'px'
    b.textBaseline = 'middle'
    b.textAlign = l.align || 'left'
    const lines = (l.upper ? l.text.toUpperCase() : l.text).split('\n'),
      pad = (l.stroke || 0) / 2
    lines.forEach((t: string, i: number) => {
      const x =
          l.align === 'center' ? w / 2 : l.align === 'right' ? w - pad : pad,
        y = h / 2 + (i - (lines.length - 1) / 2) * l.size * (l.leading || 1.15)
      if (l.stroke) b.strokeText(t, x, y, w - 2 * pad)
      b.fillText(t, x, y, w - 2 * pad)
    })
    return
  }
  if (l.type === 'drawing') return
  b.beginPath()
  const inset = Math.min(w / 2, h / 2, (l.stroke || 0) / 2)
  if (l.type === 'ellipse')
    b.ellipse(w / 2, h / 2, w / 2 - inset, h / 2 - inset, 0, 0, Math.PI * 2)
  else if (l.type === 'rect')
    b.roundRect(inset, inset, w - 2 * inset, h - 2 * inset, l.radius || 0)
  else {
    const n =
      ({ triangle: 3, star: 10, hexagon: 6, diamond: 4 } as any)[l.type] || 3
    for (let i = 0; i < n; i++) {
      const r = l.type === 'star' && i % 2 ? 0.45 : 1,
        a = (i * 2 * Math.PI) / n
      const x = w / 2 + Math.sin(a) * r * (w / 2 - inset),
        y = h / 2 - Math.cos(a) * r * (h / 2 - inset)
      if (i === 0) b.moveTo(x, y)
      else b.lineTo(x, y)
    }
    b.closePath()
  }
  b.fill()
  if (l.stroke) b.stroke()
}
const baseCurve = [0, 64, 128, 192, 255]
export const resetTone = {
  curve: baseCurve,
  temperature: 0,
  tint: 0,
  shadows: 0,
  highlights: 0,
  exposure: 0,
  vignette: 0,
  grain: 0,
  look: 'Original',
  brightness: 100,
  contrast: 100,
  saturate: 100,
  hue: 0,
  blur: 0,
  sharp: 0,
}
export function Tone({ l, edit }: any) {
  const curve = l.curve || baseCurve
  const adjust = (e: any) => {
    const r = e.currentTarget.getBoundingClientRect(),
      i = clamp(Math.round(((e.clientX - r.left) / r.width) * 4), 0, 4)
    const next = curve.slice()
    next[i] = clamp(
      Math.round(255 * (1 - (e.clientY - r.top) / r.height)),
      0,
      255,
    )
    edit({ curve: next })
  }
  return (
    <>
      <div className="row">
        RGB curve
        <button onClick={() => edit({ curve: baseCurve })}>Linear</button>
      </div>
      <svg
        className="curve"
        viewBox="0 0 256 144"
        preserveAspectRatio="none"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          adjust(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) adjust(e)
        }}
      >
        <path d="M0 144L256 0" stroke="#767383" strokeDasharray="5 6" />
        <polyline
          points={curve
            .map((v: number, i: number) =>
              [i * 64, 144 - (v * 144) / 255].join(','),
            )
            .join(' ')}
          stroke="#b39aff"
          strokeWidth="2.5"
          fill="none"
        />
        {curve.map((v: number, i: number) => (
          <circle
            key={i}
            cx={i * 64}
            cy={144 - (v * 144) / 255}
            r="5"
            fill="#f1ebff"
          />
        ))}
      </svg>
      {[
        'exposure',
        'temperature',
        'tint',
        'shadows',
        'highlights',
        'vignette',
        'grain',
      ].map((k, i) => (
        <Range
          name={k}
          key={k}
          value={l[k] || 0}
          min={i >= 5 ? 0 : i === 0 ? -3 : -100}
          max={i === 0 ? 3 : 100}
          step={i === 0 ? 0.1 : 1}
          onChange={(n: number) => edit({ [k]: n })}
        />
      ))}
      <Btn
        className="wide outline"
        text="Reset grading"
        onClick={() => edit(resetTone)}
      />
    </>
  )
}
export function tonePixels(d: Uint8ClampedArray, w: number, h: number, l: any) {
  const a = l.curve || baseCurve
  const lut = Array.from({ length: 256 }, (_, i) => {
    const n = Math.floor(i / 64),
      t = (i - n * 64) / (n === 3 ? 63 : 64)
    return (a[n] + (a[n + 1] - a[n]) * t) * Math.pow(2, l.exposure || 0)
  })
  let seed = 1
  for (let i = 0; i < d.length; i += 4) {
    const lum = (d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722) / 255
    let add = (l.shadows || 0) * (1 - lum) ** 2 + (l.highlights || 0) * lum ** 2
    if (l.grain) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      add += l.grain * (seed / 4294967296 - 0.5)
    }
    const k = l.vignette
      ? 1 -
        (Math.min(
          1,
          (((i / 4) % w) / w - 0.5) ** 2 * 2 +
            (Math.floor(i / 4 / w) / h - 0.5) ** 2 * 2,
        ) *
          l.vignette) /
          100
      : 1
    d[i] = (lut[d[i]] + add + (l.temperature || 0) * 0.55) * k
    d[i + 1] = (lut[d[i + 1]] + add - (l.tint || 0) * 0.5) * k
    d[i + 2] = (lut[d[i + 2]] + add - (l.temperature || 0) * 0.55) * k
  }
}
// Flood only pixels connected to the point. Store normalized seeds so resizing remains editable.
export function knockOut(
  d: Uint8ClampedArray,
  w: number,
  h: number,
  seed: any,
) {
  const start =
    clamp(Math.floor(seed[1] * h), 0, h - 1) * w +
    clamp(Math.floor(seed[0] * w), 0, w - 1)
  const [r, g, b] = d.slice(4 * start, 4 * start + 3),
    stack = new Int32Array(w * h)
  let count = 0
  function visit(idx: number) {
    const i = idx * 4
    if (
      !d[i + 3] ||
      (d[i] - r) ** 2 + (d[i + 1] - g) ** 2 + (d[i + 2] - b) ** 2 > seed[2] ** 2
    )
      return
    d[i + 3] = 0
    stack[count++] = idx
  }
  visit(start)
  while (count) {
    const n = stack[--count]
    if (n % w) visit(n - 1)
    if ((n + 1) % w) visit(n + 1)
    if (n >= w) visit(n - w)
    if (n + w < w * h) visit(n + w)
  }
}
