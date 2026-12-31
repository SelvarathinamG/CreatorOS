import { buffer } from './cutout'
import { clamp } from './shared'

export const library: Record<string, string[]> = {
  Light: ['Bloom', 'Leak', 'Flare', 'Bokeh', 'Vignette', 'Glow'],
  Retro: ['Film grain', 'Old reel', 'Scanlines', 'VHS', 'Dust', 'Flicker'],
  Color: ['Negative', 'Duotone', 'Poster', 'Solarize', 'Ink', 'Tint'],
  Warp: ['RGB split', 'Glitch', 'Ripple', 'Mirror', 'Tiles', 'Mosaic'],
  Motion: ['Shake', 'Pulse', 'Zoom blur', 'Soft focus', 'Rain', 'Snow'],
}
export const bundles: Record<string, string[]> = {
  'VHS tape': ['VHS', 'Scanlines', 'Film grain'],
  'Golden hour': ['Leak', 'Glow', 'Dust'],
  'Night drive': ['RGB split', 'Bloom', 'Vignette'],
  'Film noir': ['Ink', 'Old reel', 'Flicker'],
  'Dream pop': ['Duotone', 'Bokeh', 'Soft focus'],
  Storm: ['Tint', 'Rain', 'Shake'],
}
export const palette: Record<string, string> = {
  Leak: '#ff5334',
  Flare: '#ffbf75',
  Bokeh: '#ffcf96',
  Tint: '#548dff',
  Duotone: '#fc598e',
  Glow: '#ff95c6',
  Dust: '#fff2bd',
}
export const animated = [
  'Leak',
  'Bokeh',
  'Flare',
  'Film grain',
  'Old reel',
  'VHS',
  'Dust',
  'Flicker',
  'Glitch',
  'Ripple',
  'Shake',
  'Pulse',
  'Rain',
  'Snow',
]
export type Effect = {
  name: string
  amount: number
  color?: string
  hidden?: boolean
  speed?: number
  from?: number
  to?: number
  fade?: number
  local?: boolean
  x?: number
  y?: number
  radius?: number
  inverse?: boolean
  elapsed?: number
}
export function effect(name: string): Effect {
  return {
    name,
    amount:
      (
        {
          Tint: 42,
          'Film grain': 32,
          'Soft focus': 44,
          Glow: 60,
          Shake: 55,
        } as any
      )[name] ?? 85,
    color: palette[name],
  }
}
export function trimFX(c: any, from: number, to: number) {
  if (!c.stack?.length) return {}
  return {
    stack: c.stack
      .filter(
        (e: Effect) => (e.to ?? Infinity) > from && (e.from ?? -Infinity) < to,
      )
      .map((e: Effect) => ({
        ...e,
        elapsed: (e.elapsed ?? 0) + from,
        from: e.from == null ? undefined : e.from - from,
        to: e.to == null ? undefined : e.to - from,
      })),
  }
}
function render(src: HTMLCanvasElement, f: Effect, time: number) {
  const { width: w, height: h } = src,
    u = Math.min(w, h),
    t = time * (f.speed ?? 1)
  const b = buffer('effect', w, h),
    name = f.name,
    color = f.color || '#ffffff'
  let seed = 7321 + Math.floor(t * 18)
  const rnd = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  function radial(x: number, y: number, r: number, c: string) {
    const g = b.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, c)
    g.addColorStop(1, c.slice(0, 7) + '00')
    b.fillStyle = g
    b.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function stamp(scale = 1, x = 0, y = 0) {
    b.drawImage(
      src,
      x + ((1 - scale) * w) / 2,
      y + ((1 - scale) * h) / 2,
      w * scale,
      h * scale,
    )
  }
  if (name === 'Mosaic') {
    const sw = Math.max(1, Math.round((w / u) * 38)),
      sh = Math.max(1, Math.round((h / u) * 38))
    const low = buffer('pixel', sw, sh)
    low.drawImage(src, 0, 0, sw, sh)
    b.imageSmoothingEnabled = false
    b.drawImage(low.canvas, 0, 0, w, h)
  } else if (name === 'Tiles' || name === 'Mirror') {
    const rows = name === 'Tiles' ? 2 : 1
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < rows; j++) {
        b.save()
        if (i === 1 && rows === 1) {
          b.translate(w, 0)
          b.scale(-1, 1)
        }
        b.drawImage(
          src,
          rows === 1 ? 0 : (i * w) / 2,
          (j * h) / rows,
          rows === 1 ? w : w / 2,
          h / rows,
        )
        b.restore()
      }
  } else if (
    ['Duotone', 'Solarize', 'Poster', 'RGB split', 'Ink', 'VHS'].includes(name)
  ) {
    stamp()
    const im = b.getImageData(0, 0, w, h),
      d = im.data,
      rgb = parseInt(color.slice(1), 16)
    const a = rgb >> 16,
      g = (rgb >> 8) & 255,
      blue = rgb & 255,
      shift = Math.max(1, Math.round(w * (name === 'VHS' ? 0.006 : 0.018)))
    if (name === 'RGB split' || name === 'VHS') {
      const pixels = d.slice()
      for (let y = 0; y < h; y++) {
        const offset =
          name === 'VHS'
            ? Math.round(shift * (Math.sin((y * 32) / h + t * 5) + rnd() * 2))
            : 0
        for (let x = 0, i = y * w * 4; x < w; x++, i += 4) {
          d[i] = pixels[i + 4 * clamp(offset + shift, -x, w - 1 - x)]
          d[i + 1] = pixels[i + 1 + 4 * clamp(offset, -x, w - 1 - x)]
          d[i + 2] = pixels[i + 2 + 4 * clamp(offset - shift, -x, w - 1 - x)]
        }
      }
    } else
      for (let i = 0; i < d.length; i += 4) {
        const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255
        if (name === 'Duotone') {
          d[i] = 14 + lum * a
          d[i + 1] = 12 + lum * g
          d[i + 2] = 55 + lum * blue
        } else if (name === 'Ink')
          d[i] = d[i + 1] = d[i + 2] = lum > 0.47 ? 255 : 12
        else
          for (let j = i; j < i + 3; j++)
            d[j] =
              name === 'Poster'
                ? Math.round(d[j] / 64) * 64
                : d[j] < 128
                  ? d[j] * 2
                  : (255 - d[j]) * 2
      }
    b.putImageData(im, 0, 0)
  } else if (name === 'Glitch' || name === 'Ripple') {
    const step = Math.max(1, Math.floor(h / 180))
    for (let y = 0; y < h;) {
      const dy =
        name === 'Glitch' ? Math.max(1, Math.floor(rnd() * 0.08 * h)) : step
      const dx = Math.round(
        w *
          (name === 'Glitch'
            ? rnd() > 0.6
              ? (rnd() - 0.5) * 0.33
              : 0
            : 0.036 * Math.sin((y * 22) / h + t * 5)),
      )
      b.drawImage(src, 0, y, w, dy, dx, y, w, dy)
      if (dx) b.drawImage(src, 0, y, w, dy, dx + (dx > 0 ? -w : w), y, w, dy)
      y += dy
    }
  } else if (name === 'Shake')
    stamp(1.1, w * 0.04 * (rnd() * 2 - 1), h * 0.04 * (rnd() * 2 - 1))
  else if (name === 'Pulse') stamp(1.08 + 0.08 * Math.cos(t * 8))
  else if (name === 'Zoom blur') {
    stamp()
    b.globalAlpha = 0.13
    for (let i = 1; i <= 12; i++) stamp(1 + i * 0.016)
  } else if (['Negative', 'Flicker', 'Soft focus', 'Bloom'].includes(name)) {
    if (name === 'Bloom') {
      stamp()
      b.globalCompositeOperation = 'screen'
    }
    b.filter =
      name === 'Negative'
        ? 'invert(1)'
        : name === 'Flicker'
          ? 'brightness(' + (0.68 + rnd() * 0.6) + ')'
          : (name === 'Bloom' ? 'contrast(165%) brightness(80%) ' : '') +
            'blur(' +
            u * 0.017 +
            'px)'
    stamp(name === 'Soft focus' ? 1.04 : 1)
  } else {
    stamp()
    b.globalCompositeOperation = 'source-atop'
    if (name === 'Tint') {
      b.fillStyle = color
      b.fillRect(0, 0, w, h)
    }
    if (name === 'Leak' || name === 'Glow' || name === 'Flare') {
      const x = name === 'Glow' ? w * 0.5 : w * (0.12 + 0.18 * Math.sin(t * 2))
      const y = name === 'Leak' ? h * 0.8 : h * 0.22
      radial(x, y, w * 0.68, color + (name === 'Glow' ? 'af' : 'ed'))
      if (name === 'Flare') {
        radial(x, y, u * 0.21, '#ffffff')
        for (let i = 1; i < 7; i++)
          radial(
            x + i * w * 0.135,
            y + i * h * 0.09,
            u * (0.02 + i * 0.022),
            color + 'bb',
          )
      }
    }
    if (name === 'Vignette') {
      const g = b.createRadialGradient(
        w / 2,
        h / 2,
        u * 0.16,
        w / 2,
        h / 2,
        Math.hypot(w, h) / 2,
      )
      g.addColorStop(0, '#00000000')
      g.addColorStop(1, '#000000f0')
      b.fillStyle = g
      b.fillRect(0, 0, w, h)
    }
    if (name === 'Scanlines') {
      b.fillStyle = '#0a0512aa'
      const gap = Math.max(3, u / 115)
      for (let y = 0; y < h; y += gap) b.fillRect(0, y, w, gap * 0.47)
    }
    if (name === 'Film grain') {
      const n = 192,
        tile = buffer('grain', n, n, true),
        im = tile.createImageData(n, n)
      for (let i = 0; i < im.data.length; i += 4)
        ((im.data[i] = im.data[i + 1] = im.data[i + 2] = rnd() * 255),
          (im.data[i + 3] = 135))
      tile.putImageData(im, 0, 0)
      b.fillStyle = b.createPattern(tile.canvas, 'repeat')!
      b.fillRect(0, 0, w, h)
    }
    if (name === 'Old reel') {
      b.fillStyle = '#dda65955'
      b.fillRect(0, 0, w, h)
      b.fillStyle = '#fff4ccaa'
      for (let i = 0; i < 4; i++)
        b.fillRect(w * rnd(), 0, Math.max(1, u * 0.002), h)
      for (let i = 0; i < 82; i++)
        b.fillRect(w * rnd(), h * rnd(), u * 0.004, u * 0.005)
    }
    if (['Rain', 'Snow', 'Dust', 'Bokeh'].includes(name)) {
      seed = 414
      const count = name === 'Bokeh' ? 21 : name === 'Rain' ? 300 : 105
      for (let i = 0; i < count; i++) {
        const a = rnd(),
          speed = name === 'Rain' ? 1.4 : name === 'Bokeh' ? 0.06 : 0.18
        const y = ((rnd() + t * speed * (0.5 + a)) % 1) * h,
          x = (rnd() + 0.08 * Math.sin(t + i)) * w
        b.globalAlpha = a * 0.65 + 0.25
        if (name === 'Rain') {
          b.strokeStyle = '#daeaff'
          b.lineWidth = Math.max(1, u * 0.001)
          b.beginPath()
          b.moveTo(x, y)
          b.lineTo(x - u * 0.01, y + u * 0.048)
          b.stroke()
        } else
          radial(
            x,
            y,
            u *
              (name === 'Bokeh' ? 0.16 : name === 'Dust' ? 0.017 : 0.009) *
              (a + 0.45),
            color,
          )
      }
    }
  }
  return b.canvas
}

export function applyFX(src: HTMLCanvasElement, c: any, time = 0) {
  if (!c.stack?.length || c.bypass) return src
  const { width: w, height: h } = src
  let side = 0
  for (const f of c.stack as Effect[]) {
    if (f.hidden || !f.amount) continue
    const start = f.from ?? 0,
      end = f.to ?? c.len ?? Infinity
    if (time < start || time >= end) continue
    const mix =
      (f.amount / 100) *
      (f.fade ? clamp(Math.min(time - start, end - time) / f.fade, 0, 1) : 1)
    if (!mix) continue
    const fx = render(src, f, time + (f.elapsed || 0))
    const b = buffer('mix' + side, w, h)
    side = 1 - side
    b.drawImage(src, 0, 0)
    let mask: string | CanvasGradient = 'black'
    if (f.local) {
      const x = (w * (f.x ?? 50)) / 100,
        y = (h * (f.y ?? 50)) / 100,
        r = (Math.min(w, h) * (f.radius || 40)) / 100
      mask = b.createRadialGradient(x, y, 0, x, y, r)
      mask.addColorStop(0.64, f.inverse ? 'transparent' : 'black')
      mask.addColorStop(1, f.inverse ? 'black' : 'transparent')
      const a = fx.getContext('2d')!
      a.resetTransform()
      a.globalAlpha = 1
      a.filter = 'none'
      a.globalCompositeOperation = 'destination-in'
      a.fillStyle = mask
      a.fillRect(0, 0, w, h)
    }
    b.globalAlpha = mix
    b.globalCompositeOperation = 'destination-out'
    b.fillStyle = mask
    b.fillRect(0, 0, w, h)
    b.globalCompositeOperation = 'lighter'
    b.drawImage(fx, 0, 0)
    src = b.canvas
  }
  return src
}
