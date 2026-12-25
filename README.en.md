# BSLab · Multi-Engine AI Image & Video Infinite Canvas (`dsh-image-video-canvas-bslab` v2.1.6)

> [简体中文](./README.md) | **English** | Website: [bslab.cn](https://bslab.cn)
>
> **v2.1.6 Highlights**: Scopes global paste and Space pan away from `contenteditable` chat inputs; aligns ZIP export validation for XML-less SVGs and WebM/MKV/AVI videos with duplicate-filename disambiguation; switches large-media header checks to fixed-length reads and moves session hydration to lazy on-demand + batched background tasks.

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
