# BSLab · Multi-Engine AI Image & Video Infinite Canvas (`dsh-image-video-canvas-bslab` v2.2.0)

[![npm version](https://img.shields.io/npm/v/dsh-image-video-canvas-bslab?style=flat-square&color=e5b869&label=npm)](https://www.npmjs.com/package/dsh-image-video-canvas-bslab)
[![npm downloads](https://img.shields.io/npm/dm/dsh-image-video-canvas-bslab?style=flat-square&color=34d399&label=downloads)](https://www.npmjs.com/package/dsh-image-video-canvas-bslab)
[![GitHub stars](https://img.shields.io/github/stars/bslab-cn/dsh-image-video-canvas-bslab?style=flat-square&color=60a5fa)](https://github.com/bslab-cn/dsh-image-video-canvas-bslab)
[![License: MIT](https://img.shields.io/badge/license-MIT-8b5cf6?style=flat-square)](./LICENSE)

> [简体中文](./README.md) | **English** | Website: [bslab.cn](https://bslab.cn)
>
> **v2.2.0 Highlights**: Rebuilds canvas rendering with native screen-pixel geometry (up to 1000% razor-sharp zoom + one-click `1:1` native view, eliminating blurry upscaled textures); launches a zoomable HD Review & Annotation Studio (7 tools: numbered pins, ellipse, box, arrow, brush, highlighter, and text with persistent storage and 4 output flows including one-click annotated PNG attachment + issue list back to chat); adds a left tool rail, intersect marquee multi-select & group drag, 40-step canvas undo/redo, sticky notes & text titles, node inspector with prompt Remix, layer ordering/locking, resizable frames, context menu, and minimap.

## Visual Showcase

![dsh-image-video-canvas-bslab infinite canvas live demo](https://raw.githubusercontent.com/bslab-cn/dsh-image-video-canvas-bslab/main/docs/assets/demo.gif)

*Live infinite canvas workflow: multi-engine node chaining, lineage wires, and instant asset flow.*

| Multi-Engine Infinite Canvas Studio | Pixel-Lock Inpainting & Offline BiRefNet Cutout |
| :---: | :---: |
| ![Multi-engine infinite canvas studio with Nano Banana 3, GPT Image, FLUX, Veo video, and LocalAI](https://raw.githubusercontent.com/bslab-cn/dsh-image-video-canvas-bslab/main/docs/assets/canvas-studio.png) | ![Localized inpainting with pixel lock and offline BiRefNet transparent cutout](https://raw.githubusercontent.com/bslab-cn/dsh-image-video-canvas-bslab/main/docs/assets/inpaint-cutout.png) |
| *5-channel orchestration, Range 206 video playback & minimap* | *Numbered inpainting + feathered pixel lock + local BiRefNet cutout* |

---

> [!IMPORTANT]
> **Prerequisites (Pick the backend you need — no need to install all of them):**
> - **Option A — Zero Extra Software (Fastest)**: Click `⚙ Channels` in the top-right corner of the canvas and enter any **OpenAI-compatible API key** (GPT Image, FLUX, Seedream, or compatible proxies) to start generating immediately.
> - **Option B — Free Gemini Web / ChatGPT Web Generation**: Install and launch **[BrowserOS neo](https://browseros.com)** first (default MCP ports `9200` / `9010` are auto-detected) and sign in to Gemini or ChatGPT inside BrowserOS neo.
> - Optional: Install `gflow-cli` for Google Flow (Nano Banana 3 / Veo), or connect LocalAI for offline generation.
>
> **Multi-Engine AI Image & Video Infinite Canvas for DeepSeek Harness (DSH) & DSH Go** — orchestrates **Nano Banana 3 (Google Flow), Veo image-to-video, Gemini Web, ChatGPT Web, OpenAI-compatible APIs (GPT Image / Seedream / FLUX), and LocalAI** inside one infinite visual workspace.

---

## Why Use It

| Module | What It Solves | Key Capabilities |
| :--- | :--- | :--- |
| **5-Channel Auto-Fallback Generation** | Rate limits, quota caps, or anti-bot checks interrupt creative flow | Chains **GFlow (Nano Banana 3) → Gemini Web → ChatGPT Web / OpenAI-compatible (GPT Image / FLUX / Seedream) → LocalAI**, automatically passing reference images on fallback |
| **Numbered Inpainting & Pixel Lock** | Local edits accidentally distort surrounding logos, text, or backgrounds | Paint, box, or draw arrows with numbered ①②③ instructions; toggle **Pixel Lock** to feather-blend untouched pixels directly from the original image |
| **Offline BiRefNet Cutout & Lighting Blend** | Generative background removal alters product typography | Local **BiRefNet** transparent PNG cutout with zero generative redraw; arrange multiple cutouts freely and harmonize contact shadows & lighting |
| **Image-to-Video, Playback & Frame Capture** | Jumping to external players just to inspect or grab a frame | One-click first-frame or start/end-frame video generation (**Veo / Omni**), Range-206 in-canvas playback, and lossless frame capture back onto the canvas |
| **Layered SVG, Crop, Upscale & Contact Sheet** | Switching across five apps to finish and deliver assets | Free-block to transparent layered SVG, 2K/4K upscale, crop presets, before/after wipe slider, artboard grouping, numbered contact sheets, and one-click ZIP export |
| **AI-Native Tools & DSH Go Mobile Protocol** | Agents cannot see or organize your canvas; mobile cannot trigger renders | Registers `banana_canvas_inspect`, `banana_canvas_generate`, and `banana_canvas_arrange`, plus `/canvas` commands and **DSH Go** Native Plugin Protocol v1 |

---

## Installation

```bash
# Install via npm (Recommended)
dsh plugin add dsh-image-video-canvas-bslab

# Or install directly from GitHub
dsh plugin add github:bslab-cn/dsh-image-video-canvas-bslab
```

Restart DSH Desktop (`Cmd + Q`) after installation.

---

## Security & Testing

- **Host Connection Admission Gate**: All HTTP endpoints enforce DSH host admission checks (`401` / `403` on unauthorized or cross-site requests).
- **Strict Path Allowlist & Local Secret Isolation**: File serving is restricted to canvas allowlisted paths; custom API keys are stored locally with `0600` permissions and redacted from UI and logs.
- **Run tests locally**:

```bash
npm test
```

## Changelog

### v2.2.0
- Rebuilt the infinite canvas with direct screen-pixel layout rendering (removing container transform pre-rasterization blur), expanded zoom to 10%–1000%, switched image fitting to full-content `contain`, and added one-click `1:1` native pixel inspection.
- Replaced the static image lightbox with a zoomable HD Review & Annotation Studio (10%–800% zoom, pan, Retina overlay) featuring 7 tools (numbered pins, ellipse, rectangle, arrow, brush, highlighter, text), selection drag, resolved state toggles, and undo/redo.
- Added `POST /plugins/banana-canvas/annotations-save` with normalized persistence, on-card annotation badges & mini pins, and 4 workflows: save review notes, send annotated PNG attachment + numbered issue list directly to the DSH chat composer (also readable via `banana_canvas_inspect`), pixel-locked localized inpainting, and copy/save review snapshots.
- Added core whiteboard productivity features: left vertical tool rail, intersect marquee multi-select & synchronized multi-node dragging, 40-step canvas undo/redo & shortcuts, sticky note and freeform text nodes, collapsible node inspector with one-click prompt Remix, z-index ordering & node locking, resizable frames, node context menu, minimap, narrow-pane overflow clamping, and DSH Go note/pending-annotation support.

### v2.1.6
- Scoped global paste and Space pan shortcuts away from `contenteditable` editors and non-canvas focus targets.
- Aligned ZIP export validation for XML-less standard SVGs and WebM/MKV/AVI videos, and added duplicate-filename disambiguation during archive staging.
- Switched media header validation to fixed-length reads and moved historical session hydration and orphan cleanup to lazy on-demand + batched background tasks.

### v2.1.5
- Integrated the image right-click "Open in Banana Canvas" entry into the unified context menu to prevent standalone menu overrides.
- Refreshed bilingual documentation, marketplace description, search keywords, and dual icon metadata.

### v2.1.4
- Preserved long prompts and isolated async layout write-backs.
- Fixed canvas job push notifications, async write-backs, mixed-install handoff, and session isolation for derived async jobs.
- Added artifact validation and optimistic version conflict protection for concurrent session saves.

### v2.1.2
- Auto-detected BrowserOS neo ports (`9200` / `9010`) with lightweight TCP probing.
- Added live generation stage progress, failure diagnostics card, and companion setup guidance bar.

## License

MIT
