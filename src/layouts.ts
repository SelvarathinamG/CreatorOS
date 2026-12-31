import { layer, photoLayer } from './shared'

// All artwork stays editable. Coordinates are fractions of the current canvas.
export function layout(id: string, title: string, w: number, h: number) {
  const box = (
    type: string,
    name: string,
    x: number,
    y: number,
    a: number,
    b: number,
    color: string,
    style = {},
  ) =>
    layer(type, {
      name,
      x: x * w,
      y: y * h,
      w: Math.max(1, Math.round(a * w)),
      h: Math.max(1, Math.round(b * h)),
      color,
      ...style,
    })
  const text = (
    value: string,
    x: number,
    y: number,
    a: number,
    b: number,
    size: number,
    color: string,
    style = {},
  ) =>
    box('text', value, x, y, a, b, color, {
      text: value,
      size: h * size,
      align: 'center',
      ...style,
    })
  const pic = photoLayer(id, w, h)
  const ink = '#10101b',
    cream = '#fff2cf',
    white = '#ffffff'
  if (id === 'city')
    return [
      { ...pic, look: 'Noir' },
      box('rect', 'Purple wash', 0, 0, 1, 1, '#7d47ff', {
        blend: 'multiply',
        opacity: 0.8,
        fill: 'Linear gradient',
        second: '#ff4884',
        direction: 75,
      }),
      text('LIVE   /   SESSION  04', 0.1, 0.075, 0.8, 0.08, 0.035, white, {
        tracking: w * 0.004,
      }),
      box('ellipse', 'Halo', 0.335, 0.21, 0.33, 0.56, '#ff3499', {
        fill: 'Linear gradient',
        second: '#ffc593',
        direction: 90,
      }),
      text(
        'FRI 18 OCT    •    10 PM    /    STUDIO 02',
        0.1,
        0.85,
        0.8,
        0.07,
        0.034,
        white,
      ),
      text(title, 0.04, 0.32, 0.92, 0.33, 0.265, white, {
        italic: true,
        shadow: true,
        stroke: 2,
        strokeColor: ink,
      }),
    ]
  if (id === 'desert')
    return [
      pic,
      box('rect', 'Footer', 0, 0.81, 1, 0.19, cream),
      box('star', 'Seal', 0.85, 0.836, 0.085, 0.135, '#e94b27', { angle: 12 }),
      text('01   /   DESERT SERIES', 0.055, 0.84, 0.47, 0.12, 0.047, ink, {
        align: 'left',
      }),
      text('FIELD NOTES', 0.56, 0.84, 0.23, 0.12, 0.039, ink),
      text(title, 0.035, 0.015, 0.93, 0.35, 0.32, cream, {
        tracking: -w * 0.005,
      }),
    ]
  if (id === 'peaks')
    return [
      box('rect', 'Paper', 0, 0, 1, 1, '#e6ebdc'),
      box('image', 'Mountain', 0.46, 0.045, 0.51, 0.91, white, {
        asset: id,
        frameShape: 'Rounded',
        look: 'Matte',
      }),
      text('TRAVEL GUIDE   /   03', 0.04, 0.07, 0.37, 0.09, 0.032, '#254035', {
        align: 'left',
      }),
      text(
        'Find your next\\nsummit.',
        0.04,
        0.42,
        0.36,
        0.21,
        0.067,
        '#254035',
        { bold: false, align: 'left', font: 'Georgia' },
      ),
      box('rect', 'Button', 0.04, 0.79, 0.26, 0.102, '#254035', {
        radius: h * 0.05,
      }),
      text('EXPLORE    ↗', 0.058, 0.79, 0.22, 0.102, 0.032, white),
      text(title, 0.037, 0.2, 0.39, 0.17, 0.157, '#254035', { align: 'left' }),
    ]
  return [
    pic,
    box('rect', 'Indigo wash', 0, 0, 1, 1, '#093973', {
      opacity: 0.45,
      blend: 'multiply',
    }),
    box('rect', 'Accent', 0.056, 0.14, 0.15, 0.014, '#eeff6c'),
    text('OCEAN STORIES   /   VOL. 07', 0.056, 0.77, 0.8, 0.1, 0.04, white, {
      align: 'left',
      tracking: w * 0.003,
    }),
    text(title, 0.045, 0.17, 0.91, 0.53, 0.49, '#eeff6c', {
      italic: true,
      stroke: 2,
      strokeColor: white,
      shadow: true,
    }),
  ]
}
