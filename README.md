# CreatorOS • 1.2 preview

A local-first workspace for code, photos, graphics, video and social publishing. React and TypeScript run in the browser or an Electron desktop shell. Editing, local rendering and project storage need no billing account.

![Dashboard with studio shortcuts and three editable example projects](docs/dashboard.png)

## New editing tools

**1.2** adds five picture-in-picture tracks, preview dragging, six quick layouts, clip edge cropping, freeze frames and a shared cutout panel. Remove people’s backgrounds locally, replace a sky or a wall by picking its color, and refine a matte with erase and restore brushes. Stack up to eight of the 30 effects on a layer. Save custom presets in this browser or installation.

Read the [editing guide](docs/EDITING.md) for keyframe animation, clip handles, frame stepping, audio separation, SRT files, chroma key, masks, blend modes, photo retouching, curves and layer styling.

![Motion controls](docs/motion.jpg)
![Color controls](docs/color.jpg)

## Try it

Open the supplied dist/index.html in a recent desktop Chrome or Edge browser, or use a stable HTTPS origin or localhost for predictable storage and WebCodecs. The hosted edition stores work in the current browser. Switching browsers, devices, site addresses or desktop installations does not transfer data.

On Windows 10/11 x64, the separate CreatorOS-1.2-Setup-x64.exe installs to the current user's local Programs folder with desktop and Start shortcuts. The preview installer is unsigned and has not been run on Windows. Verify its hash and review the source before installation. No administrator or social credentials are required. Remove via Installed apps. Uninstalling does not erase your user data.

1. Choose New project and select a starting studio, or open a sample project.
2. Use the vertical rail or top dropdown to switch studios in that project. Starting a studio on Home creates a new project.
3. Try Design → MOTION → Add text → Export → PNG. Switch to Video. Click the new PNG in Media bin. Add a subtitle, move the playhead by dragging the ruler, then export MP4. Switch to Social to select the result.
4. Edits auto-save locally. Click the project name for rename, backup, previous saved editing snapshot or delete. Use Open project → Import to restore a .creatoros archive as a new copy. Regular backups are essential, especially before clearing browser data.
5. Ctrl K searches projects, Ctrl S saves, Ctrl E exports, Ctrl Z/Y undo and redo. Drag the panel edges on desktop. A wide screen is recommended for editing. Narrow screens can scroll the work area horizontally.

## Studios

| Workspace | Included | Limits |
| --- | --- | --- |
| Code | CodeMirror, tabs, path explorer, new/import/rename/delete files, language-aware highlighting, completions where provided, search/replace, ZIP export, opt-in live preview, console and diagnostics | HTML, CSS, JS and TypeScript run in a sandboxed web preview. No dependency installer or module bundler inside that preview. Browser DevTools handle debugging. |
| Desktop code tools | Confirmed shell commands, stop, Python, Java, C, C++, Git init/status/commit/remote/push | Install Python, JDK, GCC/G++ and Git on PATH. Standalone source files only. Java main class must match filename. No interactive stdin, persistent shell, breakpoint debugger or GitHub account management. |
| Photo and Design | Shared Canvas 2D layers, drag, snap to center, numeric geometry, hide, order, opacity, text, uploaded fonts, shapes, symbols, brush, eraser masks, adjustments, crop, resize and templates | Import media then click the thumbnail to place it. Move pans layers, Pan moves the view. Clear background for transparency. Remove corner color keys out pixels similar to the upper left pixel. Automatic segmentation targets people. Other subjects can be isolated manually. SVG embeds a flattened raster composite. |
| Video | Main, overlay, title and audio tracks, playhead, trim, drag, split, reorder, gap removal, text, fades, color filters, crop/scale, speed, mixing and local MP4 export at 24–60 fps | Click media to append. Trim in and Length set the source window. Join track closes gaps and export combines the result. Twelve edge transitions include spin, blinds, clock, bounce, flip, rise and diagonal. Short clips recommended. No automatic transcription. |
| Social | Saved drafts, hashtags, media preview, multi-select, status and history, manual downloads, optional desktop OAuth adapters | See [social setup](docs/SOCIAL.md). The web app always uses manual export. Direct API publishing is unverified and requires your provider configuration. |

### Storage and security

IndexedDB stores one workspace per app origin. Imported blobs use asset IDs shared by the studios inside a project. Undo keeps up to 50 recent edit groups. Code editor undo is per active editor. The last editing snapshot is best effort. Project archives include project media, source, layer settings, drafts and publishing history. They omit credentials, shell output, Git metadata, undo stacks and fonts installed on the operating system. The bundled sample photos are referenced by ID. Archives are unencrypted. Import only trusted backups under 1 GiB.

Desktop tools mirror editor files to a separate source folder under the app's userData/workspaces directory on each command. Changes made there by tools are not imported back. Mirrored files may be overwritten, and generated outputs and Git history can remain after deleting a project. Inspect git status before committing because Commit stages all files. Set up Git identity and Git Credential Manager separately. Add an empty HTTPS GitHub origin with Remote, then use Push. The desktop confirmation is a trust boundary. Local commands run with your permissions, with a three-minute timeout and limited log capture. Never run unfamiliar code. The browser iframe limits access to the host but cannot prevent resource exhaustion.

Images are limited to a 4096 px canvas per side on resize. Large videos, timeline previews and archives can use substantial memory. Renders use local WebCodecs with H.264 when supported, otherwise VP9 in MP4. AAC may use the bundled FFmpeg-based WASM fallback. Codec compatibility varies. Check the audio in exports, since unsupported video audio tracks may be skipped. Maximum render length is ten minutes. Rendering is asynchronous and uses a separate canvas, but heavy processing can slow the UI. Keep the app open until the download completes.

## Build and test

Use Node 22+ with npm. From the source folder run the following commands.

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Run npm run build after edits. Run npm run desktop for Electron on the host OS. The desktop entry point is desktop/main.cjs. The preload bridges only explicit IPC calls. Code execution and social tokens stay in the main process. src/shared.tsx holds shared project data and serialization. Each editor is a separate module.

- Type checking uses npx tsc. npm test runs Node tests with Python, JDK, GCC, G++ and Git installed. Linux was used for these tests.
- Run npm run build then python3 tests/browser.py with Python Playwright, Pillow, Chromium, FFmpeg and FFprobe installed. This checks offline browser workflows, a rendered frame, stream metadata, backup recovery and narrow-screen layout. It uses a temporary local browser context with network disabled. Run python3 tests/editors.py for the new controls and pixel assertions, and python3 tests/footage.py for synthetic H.264 footage and timeline interactions. Run python3 tests/composite.py for dual video overlays, timed effects, keyed pixels, brushes, PNGs, preset reuse and stage dragging. TEST_PORTRAIT optionally points to a portrait for a local AI check.
- For a Windows release run npm run windows on Linux with curl, unzip and NSIS makensis on PATH. ELECTRON_ZIP optionally points to a cached official archive. The build checks its SHA-256 against the pinned npm Electron package before extraction. Review the release on a clean Windows VM, test compilers and OAuth, and sign the binaries before public distribution.
- For Cloudflare Pages use the dist directory as a static direct upload or configure npm run build with output directory dist. No server or database binding is needed. Keep oauth.json outside the deploy directory. Deploying a new origin creates a separate local workspace.

## Validation so far

Automated checks passed for code preview and TypeScript, local command runner and compilers, compiler errors, local Git init/status, photo and design exports, MP4 with an audio stream, captions, saved project import and editable layers. The x64 Electron payload and installed resources were verified by extracting the NSIS package and comparing bytes. A real Windows run, live GitHub push, social publication and high-load projects remain unverified.

See [V2 roadmap](docs/ROADMAP.md) and [third-party notes](docs/ATTRIBUTION.md).
