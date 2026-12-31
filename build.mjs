import { build } from 'esbuild'
import { gzipSync } from 'node:zlib'
import fs from 'node:fs'
fs.mkdirSync('dist', { recursive: true })
const result = await build({
  entryPoints: ['src/main.tsx'],
  bundle: true,
  plugins: [
    {
      name: 'offline-vision',
      setup(b) {
        b.onResolve({ filter: /^offline-vision$/ }, () => ({
          path: 'vision',
          namespace: 'offline',
        }))
        b.onLoad({ filter: /.*/, namespace: 'offline' }, () => {
          const base =
            'node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.'
          const files = [
            base + 'js',
            base + 'wasm',
            'models/selfie_segmenter.tflite',
          ]
          return {
            contents:
              'export default ' +
              JSON.stringify(
                files.map((file) =>
                  gzipSync(fs.readFileSync(file)).toString('base64'),
                ),
              ),
          }
        })
      },
    },
  ],
  minify: true,
  target: 'chrome120',
  write: false,
  outdir: 'dist',
  jsx: 'automatic',
  loader: { '.woff2': 'dataurl', '.jpg': 'dataurl' },
  define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'inline',
  metafile: true,
})
const file = (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text
fs.writeFileSync(
  'dist/index.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"><title>CreatorOS • Creative workspace</title><style>${file('.css')}</style></head><body><div id="root"></div><script>${file('.js').replace(/<\/script/gi, '<\\/script')}</script></body></html>`,
)
let licenses = ''
for (const name of new Set(
  Object.keys(result.metafile.inputs)
    .filter((f) => f.startsWith('node_modules/'))
    .map((f) => f.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)[0]),
)) {
  const path = fs.readdirSync(name).find((f) => /^licen[cs]e/i.test(f))
  if (path)
    licenses += name + '\n' + fs.readFileSync(name + '/' + path, 'utf8') + '\n'
}
fs.writeFileSync('dist/NOTICE.txt', licenses)
for (const f of ['COPYING.LGPLv2.1', 'LICENSE.md'])
  fs.appendFileSync(
    'dist/NOTICE.txt',
    fs.readFileSync(
      'node_modules/@mediabunny/aac-encoder/licenses/ffmpeg/' + f,
    ),
  )
fs.appendFileSync(
  'dist/NOTICE.txt',
  fs.readFileSync('node_modules/@mediabunny/aac-encoder/README.md'),
)

for (const file of ['models/README.md', 'models/LICENSE.txt'])
  fs.appendFileSync('dist/NOTICE.txt', fs.readFileSync(file))
