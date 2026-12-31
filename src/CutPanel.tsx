import React, { useState, useEffect, useRef } from 'react'
import { Scissors, Pipette, Eraser, Brush, Undo2, X } from 'lucide-react'
import { stock, Thumb, Range, Field, Btn, clamp } from './shared'
import { Select } from './effects'
import { buffer, paintRefine } from './cutout'

export const shapes = [
  'None',
  'Circle',
  'Rounded rectangle',
  'Diamond',
  'Split',
  'Band',
  'Star',
  'Heart',
  'Triangle',
]
export function masked(
  src: HTMLCanvasElement,
  c: any,
  frameW = src.width,
  frameH = src.height,
) {
  if (!c.maskShape || c.maskShape === 'None') return src
  const w = src.width,
    h = src.height,
    mw = Math.min(w, frameW),
    mh = Math.min(h, frameH)
  const m = buffer('shape', w, h)
  const r = Math.min(mw, mh) / 2
  m.translate((w * (c.maskX ?? 50)) / 100, (h * (c.maskY ?? 50)) / 100)
  m.rotate(((c.maskAngle || 0) * Math.PI) / 180)
  m.scale(
    (c.maskSize || 100) / 100,
    (((c.maskSize || 100) / 100) * (c.maskAspect || 100)) / 100,
  )
  if (c.maskBlur) m.filter = 'blur(' + (c.maskBlur * r) / 100 + 'px)'
  m.beginPath()
  switch (c.maskShape) {
    case 'Circle':
      m.arc(0, 0, r, 0, 2 * Math.PI)
      break
    case 'Rounded rectangle':
      m.roundRect(-mw / 2, -mh / 2, mw, mh, r * 0.2)
      break
    case 'Split':
      m.rect(-10 * (w + h), -10 * (w + h), 10 * (w + h), 20 * (w + h))
      break
    case 'Band':
      m.rect(-10 * (w + h), -r * 0.46, 20 * (w + h), r * 0.92)
      break
    case 'Heart':
      m.moveTo(0, r * 0.91)
      m.bezierCurveTo(-2 * r, -r * 0.55, -0.47 * r, -1.28 * r, 0, -0.55 * r)
      m.bezierCurveTo(0.47 * r, -1.28 * r, 2 * r, -r * 0.55, 0, r * 0.91)
      break
    default: {
      const n = c.maskShape === 'Star' ? 10 : c.maskShape === 'Triangle' ? 3 : 4
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n,
          d = n === 10 && i % 2 ? r * 0.46 : r
        m.lineTo(Math.sin(a) * d, -Math.cos(a) * d)
      }
    }
  }
  m.closePath()
  m.fill()
  const out = buffer('masked', w, h)
  out.drawImage(src, 0, 0)
  out.globalCompositeOperation = c.invertShape
    ? 'destination-out'
    : 'destination-in'
  out.drawImage(m.canvas, 0, 0)
  return out.canvas
}
export function ShapeControls({ c, edit }: any) {
  return (
    <>
      <Select
        name="Mask"
        options={shapes}
        value={c.maskShape || 'None'}
        onChange={(maskShape: string) => edit({ maskShape })}
      />
      {c.maskShape && c.maskShape !== 'None' && (
        <>
          <Range
            name="Mask size"
            min={5}
            max={240}
            value={c.maskSize ?? 100}
            onChange={(maskSize: number) => edit({ maskSize })}
          />
          <Range
            name="Mask height"
            min={5}
            max={300}
            value={c.maskAspect ?? 100}
            onChange={(maskAspect: number) => edit({ maskAspect })}
          />
          <Range
            name="Mask X"
            value={c.maskX ?? 50}
            onChange={(maskX: number) => edit({ maskX })}
          />
          <Range
            name="Mask Y"
            value={c.maskY ?? 50}
            onChange={(maskY: number) => edit({ maskY })}
          />
          <Range
            name="Mask rotation"
            min={-180}
            max={180}
            value={c.maskAngle || 0}
            onChange={(maskAngle: number) => edit({ maskAngle })}
          />
          <Range
            name="Feather"
            max={50}
            value={c.maskBlur || 0}
            onChange={(maskBlur: number) => edit({ maskBlur })}
          />
          <button
            className={'wide outline ' + (c.invertShape ? 'active' : '')}
            onClick={() => edit({ invertShape: !c.invertShape })}
          >
            Invert mask
          </button>
        </>
      )}
    </>
  )
}
export function KeyControls({ c, edit }: any) {
  return (
    <>
      <Field
        name="Key color"
        type="color"
        value={c.keyColor || '#00ff00'}
        onChange={(keyColor: string) => edit({ keyColor })}
      />
      <Range
        name="Tolerance"
        max={300}
        value={c.threshold ?? 105}
        onChange={(threshold: number) => edit({ threshold })}
      />
      <Range
        name="Edge softness"
        min={1}
        max={120}
        value={c.feather || 30}
        onChange={(feather: number) => edit({ feather })}
      />
      <Range
        name="Spill reduction"
        value={c.spill || 0}
        onChange={(spill: number) => edit({ spill })}
      />
    </>
  )
}
export function CutPanel({ c, edit, source, status, time, assets }: any) {
  const [tool, set] = useState('Erase'),
    [size, weight] = useState(9),
    ref = useRef<HTMLCanvasElement>(null),
    drag = useRef<any>(null)
  const strokes = c.refine || []
  const paint = (preview?: any) => {
    const el = source(),
      node = ref.current
    if (!node || !(el?.naturalWidth || el?.videoWidth) || el.readyState < 2)
      return false
    const b = node.getContext('2d', { willReadFrequently: true })!
    node.width = 440
    node.height = clamp(
      Math.round(
        (440 * (el.videoHeight || el.naturalHeight)) /
          (el.videoWidth || el.naturalWidth),
      ),
      1,
      1800,
    )
    b.drawImage(el, 0, 0, node.width, node.height)
    b.lineJoin = b.lineCap = 'round'
    if (tool !== 'Pick')
      for (const stroke of preview ? [...strokes, preview] : strokes) {
        b.strokeStyle = stroke.restore ? '#24ebac9a' : '#fa416899'
        paintRefine(b, stroke)
      }
    return true
  }
  useEffect(() => {
    const el = source()
    const draw = () => {
      paint()
    }
    paint()
    el?.addEventListener('load', draw)
    el?.addEventListener('loadeddata', draw)
    el?.addEventListener('seeked', draw)
    const id = setTimeout(draw, 120)
    return () => {
      clearTimeout(id)
      for (const type of ['load', 'loadeddata', 'seeked'])
        el?.removeEventListener(type, draw)
    }
  }, [time, c, tool])
  const point = (e: any) => {
    const r = e.currentTarget.getBoundingClientRect()
    return [
      clamp((e.clientX - r.left) / r.width, 0, 0.99999),
      clamp((e.clientY - r.top) / r.height, 0, 0.99999),
    ]
  }
  return (
    <>
      <h3>Remove background</h3>
      <button
        className={'wide ' + (c.person ? 'active outline' : 'primary')}
        onClick={() => edit({ person: !c.person, keyed: false })}
      >
        <Scissors />
        {c.person ? 'Disable auto cutout' : 'Auto cutout · People'}
      </button>
      {status && <p role="status">{status}</p>}
      {c.person && (
        <>
          <Range
            name="Person threshold"
            min={1}
            max={99}
            value={c.personEdge ?? 50}
            onChange={(personEdge: number) => edit({ personEdge })}
          />
          <Range
            name="Hair softness"
            min={1}
            value={c.personSoft ?? 42}
            onChange={(personSoft: number) => edit({ personSoft })}
          />
          <button
            className={'wide outline ' + (c.invertPerson ? 'active' : '')}
            onClick={() => edit({ invertPerson: !c.invertPerson })}
          >
            Invert subject
          </button>
        </>
      )}
      <button
        className={'wide outline keyToggle ' + (c.keyed ? 'active' : '')}
        onClick={() => {
          edit({ keyed: !c.keyed, person: false })
          set(c.keyed ? 'Erase' : 'Pick')
        }}
      >
        <Pipette />
        Chroma key
      </button>
      <div className="modes">
        {['Pick', 'Erase', 'Restore'].map((t, i) => (
          <Btn
            key={t}
            title={t + ' on source'}
            text={t}
            icon={[Pipette, Eraser, Brush][i]}
            className={tool === t ? 'active' : ''}
            onClick={() => set(t)}
          />
        ))}
      </div>
      <canvas
        className="refine"
        ref={ref}
        aria-label="Cutout source"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          const [x, y] = point(e)
          if (tool === 'Pick') {
            const n = e.currentTarget,
              b = n.getContext('2d')!
            const rgb = b.getImageData(
              Math.floor(n.width * x),
              Math.floor(n.height * y),
              1,
              1,
            ).data
            edit({
              keyed: true,
              person: false,
              keyColor:
                '#' +
                Array.from(rgb.slice(0, 3))
                  .map((n) => n.toString(16).padStart(2, '0'))
                  .join(''),
            })
          } else {
            drag.current = {
              size,
              restore: tool === 'Restore',
              points: [
                [x, y],
                [x, y],
              ],
            }
            paint(drag.current)
          }
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            drag.current.points.push(point(e))
            paint(drag.current)
          }
        }}
        onPointerCancel={() => {
          drag.current = null
          paint()
        }}
        onPointerUp={() => {
          if (drag.current) edit({ refine: [...strokes, drag.current] })
          drag.current = null
        }}
      />
      <p className="hint">
        {tool === 'Pick'
          ? 'Tap the background above to remove its color.'
          : 'Paint above to ' + tool.toLowerCase() + ' areas.'}
        {c.len ? ' Strokes stay fixed on all frames.' : ''}
      </p>
      {tool !== 'Pick' && (
        <Range
          name="Refine brush"
          min={1}
          max={45}
          value={size}
          onChange={weight}
        />
      )}
      {!!strokes.length && (
        <div className="tools">
          <Btn
            text="Undo stroke"
            icon={Undo2}
            onClick={() => edit({ refine: strokes.slice(0, -1) })}
          />
          <Btn
            title="Clear refinements"
            icon={X}
            onClick={() => edit({ refine: [] })}
          />
        </div>
      )}
      {c.keyed && <KeyControls c={c} edit={edit} />}
      <Select
        name="Background"
        options={['Transparent', 'Blur', 'Solid', 'Image']}
        value={c.backdrop || 'Transparent'}
        onChange={(v: string) =>
          edit({
            backdrop: v === 'Transparent' ? '' : v,
            bgAsset: c.bgAsset || 'peaks',
          })
        }
      />
      {c.backdrop === 'Image' && (
        <div className="assetgrid">
          {[...assets, ...stock]
            .filter((a) => a.type.startsWith('image'))
            .map((a) => (
              <button
                key={a.id}
                aria-label={'Background ' + a.name}
                className={c.bgAsset === a.id ? 'active' : ''}
                onClick={() => edit({ bgAsset: a.id })}
              >
                <Thumb a={a} />
                <span>{a.name}</span>
              </button>
            ))}
        </div>
      )}
      {c.backdrop === 'Solid' && (
        <Field
          type="color"
          name="Replacement color"
          value={c.bgColor || '#20202d'}
          onChange={(bgColor: string) => edit({ bgColor })}
        />
      )}
      {c.backdrop === 'Blur' && (
        <Range
          name="Background blur"
          min={1}
          max={9}
          value={c.bgBlur || 3}
          onChange={(bgBlur: number) => edit({ bgBlur })}
        />
      )}
      <p className="hint">
        Transparent reveals lower layers. Add an image or video underneath to
        swap the scene.
      </p>
      <ShapeControls c={c} edit={edit} />
      <button
        className="outline wide"
        onClick={() =>
          edit({
            person: false,
            refine: [],
            keyed: false,
            maskShape: 'None',
            backdrop: '',
          })
        }
      >
        Reset cutout
      </button>
    </>
  )
}
