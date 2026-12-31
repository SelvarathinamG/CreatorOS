import { memo, useState, useRef, useEffect } from 'react'
import { library, effect, Effect, applyFX, bundles, animated } from './fx'
import { Range, Field, Btn, image, clamp } from './shared'
import {
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  X,
  Layers,
  Save,
  Trash2,
} from 'lucide-react'

const Thumbnail = memo(function Thumbnail({ name }: { name: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const img = image('surf')!
    const draw = () => {
      if (!ref.current) return
      const b = ref.current.getContext('2d')!
      b.drawImage(img, 0, 0, 168, 108)
      const items = (bundles[name] || [name]).map(effect)
      b.drawImage(applyFX(b.canvas, { stack: items }, 0.42), 0, 0)
    }
    if (img.naturalWidth) draw()
    else img.addEventListener('load', draw)
    return () => img.removeEventListener('load', draw)
  }, [name])
  return <canvas width={168} height={108} ref={ref} />
})
function presets(): Record<string, Effect[]> {
  try {
    return JSON.parse(localStorage.getItem('creatoros.fx') || '{}')
  } catch {
    return {}
  }
}
function savePresets(data: Record<string, Effect[]>) {
  localStorage.setItem('creatoros.fx', JSON.stringify(data))
  window.dispatchEvent(new Event('fxsaved'))
}
export function Gallery({ l, edit, toast }: any) {
  const [query, search] = useState(''),
    [cat, select] = useState('All')
  const [saved, refresh] = useState(presets)
  useEffect(() => {
    const read = () => refresh(presets())
    window.addEventListener('fxsaved', read)
    return () => window.removeEventListener('fxsaved', read)
  }, [])
  const items = (
    cat === 'Packs'
      ? Object.keys(bundles)
      : cat === 'All'
        ? Object.values(library).flat()
        : library[cat]
  ).filter((n) => n.toLowerCase().includes(query.toLowerCase()))
  const enabled = l && !l.locked
  function add(items: Effect[]) {
    const stack = [...(l.stack || []), ...items]
    if (stack.length > 8)
      return toast('Up to eight effects per layer. Remove one to make room.')
    edit({ stack, bypass: false })
  }
  return (
    <>
      <div className="row">
        <h3>Effects</h3>
        <small>{l?.stack?.length || 0} / 8</small>
      </div>
      {!enabled && (
        <p className="hint">Select an unlocked visual layer first.</p>
      )}
      {Object.keys(saved).map((n) => (
        <div key={n} className="lineitem">
          <button
            className="name"
            disabled={!enabled}
            onClick={() => add(saved[n])}
          >
            {n} · {saved[n].length}
          </button>
          <Btn
            title={'Delete preset ' + n}
            icon={Trash2}
            onClick={() => {
              const next = { ...saved }
              delete next[n]
              savePresets(next)
            }}
          />
        </div>
      ))}
      <input
        className="fxsearch"
        type="search"
        placeholder="Search effects"
        aria-label="Search effects"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      <div className="chips">
        {['All', 'Packs', ...Object.keys(library)].map((n) => (
          <button
            key={n}
            className={cat === n ? 'active' : ''}
            onClick={() => {
              select(n)
              search('')
            }}
          >
            {n === 'Motion' ? 'Moving' : n}
          </button>
        ))}
      </div>
      <div className="fxgrid">
        {items.map((name) => (
          <button
            key={name}
            disabled={!enabled}
            aria-label={'Add ' + name}
            onClick={() => add((bundles[name] || [name]).map(effect))}
          >
            <Thumbnail name={name} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      {!items.length && <small>No matches here. Try All.</small>}
    </>
  )
}
export function Stack({ l, edit, toast }: any) {
  const stack: Effect[] = l.stack || []
  const [name, type] = useState(''),
    [saving, toggle] = useState(false)
  const patch = (i: number, attrs: Partial<Effect>) =>
    edit({ stack: stack.map((e, j) => (i === j ? { ...e, ...attrs } : e)) })
  const swap = (i: number, j: number) => {
    const next = stack.slice()
    ;[next[i], next[j]] = [next[j], next[i]]
    edit({ stack: next })
  }
  const save = () => {
    if (!name.trim()) return toast('Enter a preset name')
    const title = name.trim()
    if (Object.hasOwn(presets(), title)) return toast('Choose another name')
    try {
      savePresets({
        ...presets(),
        [title]: stack.map(({ from, to, fade, elapsed, ...rest }) => rest),
      })
      type('')
      toggle(false)
      toast('Preset saved on this device')
    } catch {
      toast('Local preset storage is full')
    }
  }
  return (
    <>
      <div className="row">
        <h3>FX stack</h3>
        <div className="tools">
          <Btn
            icon={Save}
            disabled={!stack.length}
            title="Save FX preset"
            onClick={() => toggle(!saving)}
          />
          <Btn
            icon={l.bypass ? EyeOff : Eye}
            disabled={!stack.length}
            title={l.bypass ? 'Enable stack' : 'Bypass stack'}
            onClick={() => edit({ bypass: !l.bypass })}
          />
        </div>
      </div>
      {saving && (
        <>
          <Field
            name="Preset name"
            maxLength={32}
            value={name}
            onChange={type}
          />
          <button className="outline wide" onClick={save}>
            Save preset
          </button>
        </>
      )}
      {!stack.length ? (
        <p className="hint">
          Choose effects on the left to build a stack. Packs add several in one
          click.
        </p>
      ) : (
        <p className="hint">
          {l.bypass ? 'Effects bypassed' : 'Applied from top to bottom'}
        </p>
      )}
      {stack.map((f, i) => {
        const from = clamp(f.from ?? 0, 0, l.len || 0),
          to = clamp(f.to ?? l.len, 0, l.len || 0)
        return (
          <div className="fxcard" key={i}>
            <div className="row">
              <b>
                {i + 1} · {f.name}
              </b>
              <Btn
                icon={f.hidden ? EyeOff : Eye}
                title={(f.hidden ? 'Enable ' : 'Disable ') + f.name}
                onClick={() => patch(i, { hidden: !f.hidden })}
              />
            </div>
            {!f.hidden && (
              <>
                <Range
                  name={f.name + ' mix'}
                  value={f.amount}
                  onChange={(amount: number) => patch(i, { amount })}
                />
                {f.color && (
                  <Field
                    type="color"
                    name="Effect color"
                    value={f.color}
                    onChange={(color: string) => patch(i, { color })}
                  />
                )}
                {l.len && (
                  <>
                    {animated.includes(f.name) && (
                      <Range
                        name="Animation speed"
                        min={0}
                        max={4}
                        step={0.1}
                        value={f.speed ?? 1}
                        onChange={(speed: number) => patch(i, { speed })}
                      />
                    )}
                    <details>
                      <summary>
                        Timing · {from.toFixed(2)} – {to.toFixed(2)}s
                      </summary>
                      <Range
                        name="FX in"
                        max={Math.max(0, to - 0.01)}
                        value={from}
                        step={0.01}
                        onChange={(from: number) => patch(i, { from })}
                      />
                      <Range
                        name="FX out"
                        min={from + 0.01}
                        max={l.len}
                        value={to}
                        step={0.01}
                        onChange={(to: number) => patch(i, { to })}
                      />
                      <Range
                        name="Fade FX"
                        value={f.fade || 0}
                        max={Math.min(5, (to - from) / 2)}
                        step={0.01}
                        onChange={(fade: number) => patch(i, { fade })}
                      />
                      <button
                        onClick={() =>
                          patch(i, { from: undefined, to: undefined, fade: 0 })
                        }
                      >
                        Full duration
                      </button>
                    </details>
                  </>
                )}
                <button
                  className={'wide outline ' + (f.local ? 'active' : '')}
                  onClick={() => patch(i, { local: !f.local })}
                >
                  Selective area
                </button>
                {f.local && (
                  <>
                    <Range
                      name="Area X"
                      value={f.x ?? 50}
                      onChange={(x: number) => patch(i, { x })}
                    />
                    <Range
                      name="Area Y"
                      value={f.y ?? 50}
                      onChange={(y: number) => patch(i, { y })}
                    />
                    <Range
                      name="Radius"
                      min={1}
                      max={140}
                      value={f.radius ?? 40}
                      onChange={(radius: number) => patch(i, { radius })}
                    />
                    <button
                      className={f.inverse ? 'active' : ''}
                      onClick={() => patch(i, { inverse: !f.inverse })}
                    >
                      Invert area
                    </button>
                  </>
                )}
              </>
            )}
            <div className="row">
              <Btn
                icon={ArrowUp}
                title={'Move ' + f.name + ' up'}
                disabled={!i}
                onClick={() => swap(i, i - 1)}
              />
              <Btn
                icon={ArrowDown}
                title={'Move ' + f.name + ' down'}
                disabled={i === stack.length - 1}
                onClick={() => swap(i, i + 1)}
              />
              <Btn
                icon={X}
                title={'Remove ' + f.name}
                onClick={() => edit({ stack: stack.filter((e, j) => i !== j) })}
              />
            </div>
          </div>
        )
      })}
      {!!stack.length && (
        <Btn
          className="wide outline"
          icon={Layers}
          text="Clear stack"
          onClick={() => edit({ stack: [] })}
        />
      )}
    </>
  )
}
