import { ImageSegmenter } from '@mediapipe/tasks-vision'
import { gunzipSync } from 'fflate'
import files from 'offline-vision'
import { image, clamp } from './shared'
import { useEffect, useState } from 'react'

let segmenter: ImageSegmenter
let loading: Promise<void>
let failure = ''
async function initialize() {
  const [js, wasm, model] = files.map((encoded) => {
    const binary = atob(encoded),
      bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return gunzipSync(bytes)
  })
  const wasmLoaderPath = URL.createObjectURL(
    new Blob([js as BlobPart], { type: 'text/javascript' }),
  )
  const wasmBinaryPath = URL.createObjectURL(
    new Blob([wasm as BlobPart], { type: 'application/wasm' }),
  )
  try {
    segmenter = await ImageSegmenter.createFromOptions(
      { wasmLoaderPath, wasmBinaryPath },
      {
        baseOptions: { modelAssetBuffer: model, delegate: 'CPU' },
        runningMode: 'IMAGE',
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      },
    )
  } finally {
    URL.revokeObjectURL(wasmLoaderPath)
    URL.revokeObjectURL(wasmBinaryPath)
  }
}
export async function prepareLayers(layers: any[]) {
  await ensureAI(layers)
  await Promise.all(
    layers
      .filter((a) => a.bgAsset && a.backdrop === 'Image' && !a.hidden)
      .map((a) => image(a.bgAsset)?.decode()),
  )
}
export function useBackgrounds(layers: any[]) {
  const [ready, notify] = useState(0)
  const ids = layers
    .filter((a) => a.bgAsset && a.backdrop === 'Image')
    .map((a) => a.bgAsset)
    .join(',')
  useEffect(() => {
    let active = true
    if (ids)
      Promise.all(ids.split(',').map((id) => image(id)?.decode()))
        .then(() => {
          if (active) notify((v) => v + 1)
        })
        .catch(() => {})
    return () => {
      active = false
    }
  }, [ids])
  return ready
}
export function ensureAI(layers: any[]) {
  if (!layers.some((a) => a.person && !a.hidden)) return
  return (loading ??= initialize().catch((e) => {
    console.warn('Local segmentation unavailable', e)
    failure =
      'Auto cutout unavailable. Enable WebGL 2 or switch to Color or Manual.'
    throw Error(failure)
  }))
}
export function useAI(layers: any[], toast: any) {
  const active = layers.some((a) => a.person && !a.hidden)
  const [state, setState] = useState('')
  useEffect(() => {
    if (!active) return
    let alive = true
    ensureAI(layers)?.then(
      () => {
        if (alive) setState('ready')
      },
      (e) => {
        if (alive) {
          setState('failed')
          toast(e)
        }
      },
    )
    return () => {
      alive = false
    }
  }, [active])
  return active
    ? state === 'failed'
      ? failure
      : state === 'ready'
        ? ''
        : 'Detecting people on this device…'
    : ''
}
const pool = new Map<string, CanvasRenderingContext2D>()
export function buffer(name: string, w: number, h: number, read = false) {
  let b = pool.get(name)
  if (!b) {
    b = document
      .createElement('canvas')
      .getContext('2d', { willReadFrequently: read })!
    pool.set(name, b)
  }
  if (b.canvas.width !== w || b.canvas.height !== h) {
    b.canvas.width = w
    b.canvas.height = h
  } else b.reset()
  return b
}
const cache = new WeakMap<object, { time: number; confidence: Float32Array }>()
function personMask(el: any, c: any) {
  const time = el.currentTime ?? 0,
    size = 256
  let result = cache.get(el)
  if (!result || result.time !== time) {
    const input = buffer('input', size, size)
    input.drawImage(el, 0, 0, size, size)
    segmenter.segment(input.canvas, (res) => {
      const confidence = res.confidenceMasks![0].getAsFloat32Array().slice()
      result = { time, confidence }
      if (!el.seeking) cache.set(el, result)
    })
  }
  const b = buffer('person', size, size, true),
    im = b.createImageData(size, size)
  const edge = (c.personEdge ?? 50) / 100,
    softness = (c.personSoft ?? 42) / 100
  const confidence = result!.confidence
  for (let i = 0; i < confidence.length; i++)
    im.data[i * 4 + 3] =
      255 * clamp((confidence[i] - edge) / softness + 0.5, 0, 1)
  b.putImageData(im, 0, 0)
  return b.canvas
}

function colorKey(b: CanvasRenderingContext2D, c: any, w: number, h: number) {
  const im = b.getImageData(0, 0, w, h),
    d = im.data,
    rgb = parseInt((c.keyColor || '#00ff00').slice(1), 16)
  const r = rgb >> 16,
    g = (rgb >> 8) & 255,
    blue = rgb & 255
  const channel = g > r && g > blue ? 1 : blue > r ? 2 : 0
  for (let i = 0; i < d.length; i += 4) {
    const delta = Math.sqrt(
      (d[i] - r) ** 2 + (d[i + 1] - g) ** 2 + (d[i + 2] - blue) ** 2,
    )
    const alpha = clamp(
      (delta - (c.threshold ?? 105)) / (c.feather || 30),
      0,
      1,
    )
    d[i + 3] *= alpha
    if (c.spill && alpha) {
      const other = Math.max(
        d[i + ((channel + 1) % 3)],
        d[i + ((channel + 2) % 3)],
      )
      d[i + channel] -= (Math.max(0, d[i + channel] - other) * c.spill) / 100
    }
  }
  b.putImageData(im, 0, 0)
}

export function paintRefine(b: CanvasRenderingContext2D, stroke: any) {
  const { width: w, height: h } = b.canvas
  const [x0, y0] = stroke.points[0]
  b.lineJoin = b.lineCap = 'round'
  b.lineWidth = (stroke.size * w) / 100
  b.beginPath()
  if (stroke.points.every(([x, y]: any) => x === x0 && y === y0)) {
    b.arc(x0 * w, y0 * h, b.lineWidth / 2, 0, 2 * Math.PI)
    b.fillStyle = b.strokeStyle
    b.fill()
  } else {
    b.moveTo(x0 * w, y0 * h)
    for (const [x, y] of stroke.points) b.lineTo(x * w, y * h)
    b.stroke()
  }
}
export function cutSource(el: any, c: any) {
  if (!c.keyed && !c.person && !c.refine?.length && !c.backdrop) return el
  const iw = el.videoWidth || el.naturalWidth,
    ih = el.videoHeight || el.naturalHeight
  const scale = Math.min(
    1,
    (c.type === 'video' ? 1920 : 4096) / Math.max(iw, ih),
  )
  const w = Math.max(1, Math.round(iw * scale)),
    h = Math.max(1, Math.round(ih * scale))
  const b = buffer('cut', w, h, true)
  b.drawImage(el, 0, 0, w, h)
  if (c.keyed) colorKey(b, c, w, h)
  if (c.person && segmenter) {
    b.globalCompositeOperation = c.invertPerson
      ? 'destination-out'
      : 'destination-in'
    b.drawImage(personMask(el, c), 0, 0, w, h)
  }
  if (c.refine?.length) {
    const patch = buffer('refine', w, h)
    for (const stroke of c.refine) {
      patch.reset()
      paintRefine(patch, stroke)
      if (stroke.restore) {
        patch.globalCompositeOperation = 'source-in'
        patch.drawImage(el, 0, 0, w, h)
      }
      b.globalCompositeOperation = stroke.restore
        ? 'source-over'
        : 'destination-out'
      b.drawImage(patch.canvas, 0, 0)
    }
  }
  if (c.backdrop) {
    b.globalCompositeOperation = 'destination-over'
    if (c.backdrop === 'Image') {
      const bg = image(c.bgAsset)
      if (bg?.naturalWidth) {
        const scale = Math.max(w / bg.width, h / bg.height)
        b.drawImage(
          bg,
          (w - bg.width * scale) / 2,
          (h - bg.height * scale) / 2,
          bg.width * scale,
          bg.height * scale,
        )
      }
    }
    if (c.backdrop === 'Blur') {
      b.filter =
        'blur(' + Math.max(1, ((c.bgBlur || 3) * Math.min(w, h)) / 100) + 'px)'
      b.drawImage(el, -w * 0.15, -h * 0.15, w * 1.3, h * 1.3)
      b.filter = 'none'
    }
    b.fillStyle = c.bgColor || '#20202d'
    b.fillRect(0, 0, w, h)
  }
  return b.canvas
}
