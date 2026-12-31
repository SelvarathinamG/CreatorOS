import React, { useRef, useState, useEffect } from 'react'
import {
  Assets,
  Btn,
  Split,
  Field,
  Range,
  media,
  stock,
  clip,
  uid,
  clamp,
  Modal,
} from './shared'
import {
  Play,
  Pause,
  Scissors,
  Trash2,
  Type,
  ArrowLeft,
  ArrowRight,
  Layers,
  SkipBack,
  Merge,
} from 'lucide-react'
import {
  Output,
  BufferTarget,
  Mp4OutputFormat,
  CanvasSource,
  AudioBufferSource,
  canEncodeAudio,
  canEncodeVideo,
} from 'mediabunny'
import { registerAacEncoder } from '@mediabunny/aac-encoder'
import { get } from 'idb-keyval'
const presets: any = {
  'YouTube landscape': [1920, 1080],
  'Instagram Reels': [1080, 1920],
  'YouTube Shorts': [1080, 1920],
  'Square post': [1080, 1080],
  'Facebook video': [1280, 720],
}
const end = (c: any) => c.start + c.len
function element(c: any) {
  if (c.type === 'text') return
  const el: any =
    c.type === 'image' ? new Image() : document.createElement(c.type)
  if (!media.has(c.asset)) throw Error('Missing clip media')
  el.src = media.get(c.asset)
  el.preload = 'auto'
  el.playsInline = true
  return el
}
function until(el: any, type: string) {
  return new Promise<void>((ok, no) => {
    const done = () => {
      clearTimeout(timer)
      el.removeEventListener(type, loaded)
      el.removeEventListener('error', bad)
    }
    function loaded() {
      done()
      ok()
    }
    function bad() {
      done()
      no(Error('Media could not load. Try H.264 MP4, MP3 or PNG.'))
    }
    const timer = setTimeout(bad, 15000)
    el.addEventListener(type, loaded)
    el.addEventListener('error', bad)
  })
}
const envelope = (s: number, len: number, d: number) =>
  d ? clamp(Math.min(s, len - s) / Math.min(d, len / 2), 0, 1) : 1
function frame(
  canvas: HTMLCanvasElement,
  clips: any[],
  els: Map<string, any>,
  time: number,
) {
  const ctx = canvas.getContext('2d')!,
    w = canvas.width,
    h = canvas.height
  ctx.fillStyle = 'black'
  ctx.fillRect(0, 0, w, h)
  for (const c of [...clips].sort(
    (a, b) => a.track - b.track || a.start - b.start,
  )) {
    if (time < c.start || time >= end(c) || c.type === 'audio') continue
    ctx.save()
    ctx.globalAlpha = envelope(time - c.start, c.len, c.transition)
    const x = (c.x * w) / 100,
      y = (c.y * h) / 100
    if (c.type === 'text') {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'bold ' + (c.size * h) / 100 + 'px Inter'
      ctx.fillStyle = c.color
      ctx.shadowColor = '#0008'
      ctx.shadowBlur = 10
      ctx.fillText(c.text, x, y, w * 0.97)
    } else {
      const el = els.get(c.id)
      if (el) {
        const iw = el.videoWidth || el.naturalWidth,
          ih = el.videoHeight || el.naturalHeight
        if (iw && ih && (c.type !== 'video' || el.readyState >= 2)) {
          const ratio =
            ((c.fit === 'Cover' ? Math.max : Math.min)(w / iw, h / ih) *
              c.zoom) /
            100
          ctx.filter =
            'brightness(' +
            c.brightness +
            '%) contrast(' +
            c.contrast +
            '%) saturate(' +
            c.saturate +
            '%) blur(' +
            c.blur +
            'px)'
          ctx.drawImage(
            el,
            x - (iw * ratio) / 2,
            y - (ih * ratio) / 2,
            iw * ratio,
            ih * ratio,
          )
        }
      }
    }
    ctx.restore()
  }
}
async function renderMovie(
  v: any,
  duration: number,
  progress: any,
  abort: any,
) {
  const { w, h, clips } = v,
    fps = 24
  if (duration > 600)
    throw Error('Split projects longer than 10 minutes before rendering.')
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const codec = (await canEncodeVideo('avc', { width: w, height: h }))
    ? 'avc'
    : 'vp9'
  if (!(await canEncodeVideo(codec, { width: w, height: h })))
    throw Error(
      'No MP4-compatible video encoder. Use current Chrome on localhost or desktop.',
    )
  const els = new Map(),
    tracks = clips.filter(
      (c: any) => ['audio', 'video'].includes(c.type) && c.volume,
    )
  const mix = tracks.length
    ? new OfflineAudioContext(2, Math.ceil(duration * 44100), 44100)
    : null
  for (const c of clips) {
    if (c.type === 'text') continue
    const el = element(c)
    els.set(c.id, el)
    if (c.type === 'image') await el.decode()
    if (c.type === 'video' && el.readyState < 2) await until(el, 'loadeddata')
    if (tracks.includes(c) && mix) {
      const f = await get(c.asset)
      let audio
      try {
        audio = await mix.decodeAudioData(await f.arrayBuffer())
      } catch {
        if (
          c.type === 'video' &&
          !(el.webkitAudioDecodedByteCount || el.mozHasAudio)
        )
          continue
        throw Error('Unable to decode clip audio. Use MP3 or WAV.')
      }
      const node = mix.createBufferSource(),
        g = mix.createGain()
      node.buffer = audio
      node.playbackRate.value = c.speed
      node.connect(g).connect(mix.destination)
      const fade = Math.min(c.fade, c.len / 2)
      if (fade) {
        g.gain.setValueAtTime(0, c.start)
        g.gain.linearRampToValueAtTime(c.volume, c.start + fade)
        g.gain.setValueAtTime(c.volume, end(c) - fade)
        g.gain.linearRampToValueAtTime(0, end(c))
      } else g.gain.value = c.volume
      node.start(c.start, c.offset)
      node.stop(end(c))
    }
  }
  const target = new BufferTarget(),
    output = new Output({
      format: new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target,
    })
  const video = new CanvasSource(canvas, { codec, bitrate: 5e6 })
  output.addVideoTrack(video, { frameRate: fps })
  let audio
  if (mix) {
    if (!(await canEncodeAudio('aac'))) registerAacEncoder()
    audio = new AudioBufferSource({ codec: 'aac', bitrate: 128000 })
    output.addAudioTrack(audio)
  }
  await output.start()
  try {
    if (mix && audio) {
      await audio.add(await mix.startRendering())
      audio.close()
    }
    for (let n = 0; n < Math.ceil(duration * fps); n++) {
      if (abort.current) throw Error('Export cancelled')
      const t = n / fps
      for (const c of clips.filter(
        (c: any) => c.type === 'video' && c.start <= t && t < end(c),
      )) {
        const el = els.get(c.id),
          pos = Math.min(
            el.duration - 0.001,
            c.offset + (t - c.start) * c.speed,
          )
        if (Math.abs(el.currentTime - pos) > 0.0005) {
          const ready = until(el, 'seeked')
          el.currentTime = pos
          await ready
        }
      }
      frame(canvas, clips, els, t)
      await video.add(t, 1 / fps)
      if (!(n % 5)) {
        progress('Rendering MP4 · ' + Math.floor((t / duration) * 100) + '%')
        await new Promise((r) => setTimeout(r, 0))
      }
    }
    video.close()
    await output.finalize()
    return new Blob([target.buffer!], { type: 'video/mp4' })
  } catch (e) {
    await output.cancel().catch(() => {})
    throw e
  }
}
export function VideoStudio({
  p,
  update,
  upload,
  toast,
  commands,
  publish,
  progress,
  busy,
}: any) {
  const v = p.video,
    ls = v.clips,
    [sel, setSel] = useState(ls[0]?.id),
    [t, seek] = useState(0),
    [play, playing] = useState(false),
    [modal, show] = useState(false),
    [zoom, setZoom] = useState(54)
  const canvas = useRef<HTMLCanvasElement>(null),
    els = useRef(new Map()),
    abort = useRef(false)
  const c = ls.find((x: any) => x.id === sel),
    duration = Math.max(0, ...ls.map(end))
  const patch = (a: any) => update({ video: { ...v, ...a } })
  const change = (clips: any) => patch({ clips })
  const edit = (a: any) =>
    change(ls.map((x: any) => (x === c ? { ...x, ...a } : x)))
  const add = async (a: any) => {
    const type = a.type.split('/')[0],
      track = type === 'audio' ? 3 : 0,
      start = Math.max(0, ...ls.filter((x: any) => x.track === track).map(end))
    const item: any = clip(a.id, type, start, 4, track)
    if (type !== 'image') {
      const el = element(item)
      await until(el, 'loadedmetadata')
      if (!Number.isFinite(el.duration)) return toast('Unsupported duration')
      item.len = item.source = el.duration
    }
    change([...ls, item])
    setSel(item.id)
    seek(start)
  }
  const jump = (n: number) => {
    playing(false)
    seek(clamp(n, 0, duration))
  }
  useEffect(() => {
    const cache = els.current
    for (const [k, el] of cache)
      if (!ls.some((a: any) => a.id === k)) {
        el.pause?.()
        cache.delete(k)
      }
    const draw = () => canvas.current && frame(canvas.current, ls, cache, t)
    for (const item of ls) {
      if (item.type === 'text') continue
      if (!cache.has(item.id)) cache.set(item.id, element(item))
      const el = cache.get(item.id)
      el.onload = el.onseeked = el.onloadeddata = draw
      if (item.type === 'image') continue
      const active = t >= item.start && t < end(item)
      if (!play || !active) el.pause()
      if (!active) continue
      const pos = item.offset + (t - item.start) * item.speed
      if (Math.abs(el.currentTime - pos) > (play ? 0.18 : 0.015))
        el.currentTime = pos
      el.playbackRate = item.speed
      el.preservesPitch = false
      el.volume = clamp(
        item.volume * envelope(t - item.start, item.len, item.fade),
        0,
        1,
      )
      if (play && el.paused) el.play().catch(() => {})
    }
    draw()
  }, [ls, t, play, v.w, v.h])
  useEffect(() => () => els.current.forEach((el) => el.pause?.()), [])
  useEffect(() => {
    if (!play) return
    const base = performance.now() - t * 1000
    let id = 0
    const tick = () => {
      const next = (performance.now() - base) / 1000
      if (next >= duration) {
        seek(0)
        playing(false)
      } else {
        seek(next)
        id = requestAnimationFrame(tick)
      }
    }
    tick()
    return () => cancelAnimationFrame(id)
  }, [play, duration])
  commands.current.export = () => {
    if (!duration) return toast('Add clips first')
    show(true)
  }
  const render = async () => {
    playing(false)
    show(false)
    abort.current = false
    progress('Preparing MP4…')
    try {
      await publish(
        await renderMovie(v, duration, progress, abort),
        p.name + '.mp4',
      )
    } catch (e) {
      toast(e)
    } finally {
      progress('')
    }
  }
  function reorder(dir: number) {
    const seq = ls
        .filter((x: any) => x.track === c.track)
        .sort((a: any, b: any) => a.start - b.start),
      i = seq.indexOf(c),
      other = seq[i + dir]
    if (!other) return
    const start = Math.min(other.start, c.start)
    change(
      ls.map((x: any) =>
        x === c
          ? { ...x, start: dir < 0 ? start : start + other.len }
          : x === other
            ? { ...x, start: dir < 0 ? start + c.len : start }
            : x,
      ),
    )
  }
  function split() {
    if (!c || t <= c.start + 0.03 || t >= end(c) - 0.03)
      return toast('Move the playhead inside the selected clip')
    const next = {
      ...c,
      id: uid(),
      offset: c.offset + (t - c.start) * c.speed,
      len: end(c) - t,
      start: t,
    }
    change([
      ...ls.map((x: any) => (x === c ? { ...x, len: t - c.start } : x)),
      next,
    ])
    setSel(next.id)
  }
  const join = () => {
    const sorted = ls
      .filter((x: any) => x.track === c.track)
      .sort((a: any, b: any) => a.start - b.start)
    let start = 0
    change([
      ...ls.filter((x: any) => x.track !== c.track),
      ...sorted.map((a: any) => {
        const n = { ...a, start }
        start += a.len
        return n
      }),
    ])
    toast('Track joined. Export to merge into one MP4.')
  }
  const prop = (
    name: string,
    k: string,
    min: number,
    max: number,
    step = 1,
  ) => (
    <Range
      {...{
        name,
        value: c[k],
        min,
        max,
        step,
        onChange: (n: number) => edit({ [k]: n }),
      }}
    />
  )
  return (
    <div className="workspace" style={{ minWidth: 830 }}>
      <div className="workrow">
        <div className="column">
          <div className="inside">
            <h3>Media bin</h3>
            <Assets p={p} types="image video audio" add={add} upload={upload} />
            <Btn
              icon={Type}
              className="wide outline"
              text="Text / subtitle"
              onClick={() => {
                const a = clip('', 'text', t, 3, 2)
                change([...ls, a])
                setSel(a.id)
              }}
            />
            <p className="hint">
              Click media to append it. Select a clip and change its track to
              overlay it.
            </p>
          </div>
          <Split />
        </div>
        <div className="workspace">
          <div className="tabs">
            <select
              aria-label="Video preset"
              value={
                v.preset ??
                (Object.keys(presets).find(
                  (k) => presets[k].join() === [v.w, v.h].join(),
                ) ||
                  '')
              }
              onChange={(e) => {
                const [w, h] = presets[e.target.value] || [960, 540]
                patch({ w, h, preset: e.target.value })
              }}
            >
              <option value="">Custom</option>
              {Object.keys(presets).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <button onClick={() => show(true)}>
              {v.w} × {v.h}
            </button>
          </div>
          <div className="stage">
            <canvas
              ref={canvas}
              width={v.w}
              height={v.h}
              style={{ width: 'min(96cqw,' + (96 * v.w) / v.h + 'cqh)' }}
            />
          </div>
          <div className="tabs">
            <Btn icon={SkipBack} title="Restart" onClick={() => jump(0)} />
            <Btn
              icon={play ? Pause : Play}
              title={play ? 'Pause' : 'Play'}
              onClick={() => playing(!play)}
            />
            {t.toFixed(2)} / {duration.toFixed(2)}s<div className="spacer" />
            {busy && (
              <button onClick={() => (abort.current = true)}>
                Cancel export
              </button>
            )}
          </div>
        </div>
        <div className="column end">
          <Split side="right" />
          <div className="inside">
            <h3>Clip properties</h3>
            {c ? (
              <>
                <div className="tools">
                  <Btn
                    title="Move earlier"
                    icon={ArrowLeft}
                    onClick={() => reorder(-1)}
                  />
                  <Btn
                    title="Move later"
                    icon={ArrowRight}
                    onClick={() => reorder(1)}
                  />
                  <Btn
                    title="Delete clip"
                    icon={Trash2}
                    onClick={() => {
                      change(ls.filter((x: any) => x !== c))
                      seek(0)
                    }}
                  />
                </div>
                <label>Track</label>
                <select
                  value={c.track}
                  onChange={(e) => edit({ track: +e.target.value })}
                >
                  {['Main', 'Overlay', 'Titles', 'Audio'].map((n, i) => (
                    <option key={i} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
                <div className="twocol">
                  <Field
                    type="number"
                    step=".1"
                    name="Start (s)"
                    value={c.start}
                    onChange={(start: number) =>
                      edit({ start: clamp(start, 0, 600) })
                    }
                  />
                  <Field
                    type="number"
                    step=".1"
                    name="Length (s)"
                    value={+c.len.toFixed(3)}
                    onChange={(len: number) =>
                      edit({
                        len: clamp(
                          len,
                          0.04,
                          c.source ? (c.source - c.offset) / c.speed : 600,
                        ),
                      })
                    }
                  />
                </div>
                {c.source && (
                  <>
                    <Range
                      name="Trim in (s)"
                      value={c.offset}
                      step={0.01}
                      max={c.source - 0.04}
                      onChange={(offset: number) =>
                        edit({
                          offset,
                          len: clamp(
                            c.len + (c.offset - offset) / c.speed,
                            0.04,
                            (c.source - offset) / c.speed,
                          ),
                        })
                      }
                    />
                    <Range
                      name="Speed"
                      value={c.speed}
                      min={0.25}
                      step={0.25}
                      max={4}
                      onChange={(speed: number) =>
                        edit({ speed, len: (c.len * c.speed) / speed })
                      }
                    />
                    {prop('Volume', 'volume', 0, 1, 0.01)}
                    {prop('Audio fade (s)', 'fade', 0, 5, 0.1)}
                  </>
                )}
                {c.type === 'text' && (
                  <>
                    <Field
                      name="Subtitle"
                      value={c.text}
                      onChange={(text: string) => edit({ text })}
                    />
                    <Field
                      name="Color"
                      type="color"
                      value={c.color}
                      onChange={(color: string) => edit({ color })}
                    />
                    {prop('Text size', 'size', 2, 60)}
                  </>
                )}
                {c.type !== 'audio' && (
                  <>
                    {prop('Fade transition (s)', 'transition', 0, 4, 0.1)}
                    {prop('Horizontal', 'x', 0, 100)}
                    {prop('Vertical', 'y', 0, 100)}
                  </>
                )}
                {['image', 'video'].includes(c.type) && (
                  <>
                    <select
                      value={c.fit}
                      onChange={(e) => edit({ fit: e.target.value })}
                    >
                      <option>Cover</option>
                      <option>Contain</option>
                    </select>
                    {prop('Crop / scale', 'zoom', 10, 300)}
                    {prop('Brightness', 'brightness', 0, 200)}
                    {prop('Contrast', 'contrast', 0, 200)}
                    {prop('Saturation', 'saturate', 0, 200)}
                    {prop('Blur', 'blur', 0, 16)}
                  </>
                )}
              </>
            ) : (
              <p>Select a clip in the timeline.</p>
            )}
          </div>
        </div>
      </div>
      <div className="timeline">
        <div className="tabs">
          <Btn text="Split" icon={Scissors} onClick={split} />
          <Btn disabled={!c} text="Join track" icon={Merge} onClick={join} />
          <div className="spacer" />
          Zoom
          <input
            aria-label="Timeline zoom"
            style={{ width: 120 }}
            type="range"
            min={5}
            max={160}
            value={zoom}
            onChange={(e) => setZoom(+e.target.value)}
          />
        </div>
        <div style={{ overflow: 'auto' }}>
          <div
            className="tracks"
            style={{ width: Math.max(760, (duration + 1) * zoom) }}
            onPointerDown={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              jump((e.clientX - box.left) / zoom)
              e.currentTarget.setPointerCapture(e.pointerId)
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId))
                jump(
                  (e.clientX - e.currentTarget.getBoundingClientRect().left) /
                    zoom,
                )
            }}
          >
            {Array.from(
              {
                length: Math.ceil(
                  Math.max(760 / zoom, duration) / (zoom < 25 ? 10 : 2),
                ),
              },
              (_, i) => (
                <small
                  key={i}
                  style={{ left: i * zoom * (zoom < 25 ? 10 : 2) }}
                >
                  {i * (zoom < 25 ? 10 : 2)}s
                </small>
              ),
            )}
            {ls.map((a: any) => (
              <button
                key={a.id}
                style={{
                  left: a.start * zoom,
                  top: 24 + a.track * 36,
                  width: Math.max(4, a.len * zoom),
                  background: ['#493d87', '#28675e', '#875233', '#27497c'][
                    a.track
                  ],
                  outline: sel === a.id ? '1px solid #c2adff' : '',
                }}
                onPointerDown={(e) => {
                  e.stopPropagation()
                  setSel(a.id)
                  jump(a.start + Math.min(a.len / 2, 0.15))
                  const pos = e.clientX
                  e.currentTarget.setPointerCapture(e.pointerId)
                  e.currentTarget.onpointerup = (ev) => {
                    if (Math.abs(ev.clientX - pos) > 3)
                      change(
                        ls.map((b: any) =>
                          b === a
                            ? {
                                ...b,
                                start: Math.max(
                                  0,
                                  +(
                                    a.start +
                                    (ev.clientX - pos) / zoom
                                  ).toFixed(2),
                                ),
                              }
                            : b,
                        ),
                      )
                  }
                }}
              >
                {a.type === 'text'
                  ? a.text
                  : [...stock, ...p.assets].find((z) => z.id === a.asset)?.name}
              </button>
            ))}
            <div className="playhead" style={{ left: t * zoom }} />
          </div>
        </div>
      </div>
      {modal && (
        <Modal title="MP4 export" close={() => show(false)}>
          <p>24 fps · {duration.toFixed(2)} seconds · Local rendering</p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!duration) return toast('Add clips first')
              render()
            }}
          >
            {['w', 'h'].map((k, i) => (
              <Field
                key={k}
                name={i ? 'Height' : 'Width'}
                type="number"
                value={v[k]}
                min={64}
                max={4096}
                step={2}
                onChange={(n: number) =>
                  patch({ [k]: clamp(n, 1, 4096), preset: '' })
                }
              />
            ))}
            <button disabled={!!busy} className="primary wide">
              Render MP4
            </button>
          </form>
        </Modal>
      )}
    </div>
  )
}
