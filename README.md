# Local AI Studio

A local-first browser image and video generator built on [Hugging Face Diffusers.js](https://github.com/huggingface/diffusers.js). Designed for installation by an AI coding agent or by a person. Created for Mohammad Behnia's AI education workflow.

**Status: 0.2.0 experimental source preview.** All 15 automated tests, dependency installation, JavaScript syntax checks and the production Vite build passed; both mode tabs were checked in a browser. Real model inference, MP4 encoding, GPU compatibility, and cold-start offline operation still need end-to-end verification on a supported device. Do not describe it as a verified offline image/video generator until the acceptance tests below pass.

## Install with your AI coding agent

Give your agent the URL of the repository and this instruction:

> Clone this repository into a user-approved folder, read AGENTS.md, verify prerequisites, install dependencies, run tests, build the app, and launch it. Ask me before downloading model weights. Help me run the offline acceptance test. Report any errors honestly.

## Manual installation

Requirements:
- Node.js 22+ and npm; obtain from https://nodejs.org.
- Chrome or Edge with WebGPU and a compatible GPU; no GPU guarantee.
- A network connection for installation and initial model downloads, and ample free disk space (allow 25–35 GB for all three models and cached assets).
- On an Apple M1 / 8 GB machine, close heavy applications and start with images at 512 × 512 in low-memory mode. Video is much heavier; 8 GB may not be sufficient.

Clone or extract the repository. Open a terminal in its root.

macOS / Linux:
```sh
bash install.sh
```

Windows, in PowerShell:
```powershell
.\install.ps1
```

If script execution is disabled, use these commands in the project folder instead. Do not disable execution policies system-wide.

```sh
npm install --no-audit --no-fund
npm run check
npm run build
npm start
```

Open **http://localhost:8080** in Chrome or Edge. Keep the terminal open. Use exactly this origin each visit; a different host, port, browser profile, or private browsing session will create a different model cache. After installation, start again using only `npm start` (no install/build is necessary unless updating). Do not expose the Vite preview server to the internet.

## Usage

1. Choose the Image tab and select Bonsai Image or DreamLite. The UI shows the model size and license.
2. Click **Prepare model** only when ready for the multi-GB download. Compatibility is checked first.
3. Low-memory mode defers GPU uploads and releases components between stages using Diffusers.js CPU offload. This can reduce GPU memory pressure but may be slower.
4. Enter a prompt and choose Generate. Default 512 × 512, four steps. Bonsai's native size is 1024 × 1024; try larger sizes after validating the hardware.
5. Download PNGs or access previous generations in the same browser profile. Gallery stores images and videos locally in the same IndexedDB database; existing images remain accessible.
6. Release GPU before switching models. Never run two generations simultaneously.

## Video generation (new in 0.2.0)

Choose the **Video** tab and Wan 2.1 T2V 1.3B. This is text-to-video only, with silent H.264 MP4 output at 16 fps. It does not support image-to-video or audio generation.

- **Fast:** the documented CausVid LoRA from Kijai/WanVideo_comfy, 4 steps, guidance 1. Downloads an extra adapter; consult its license before commercial use.
- **Standard:** base Wan, 30 steps by default, guidance 5, no extra adapter.
- Start at **416 × 256 and 17 frames (~1 second)** on limited hardware, with low-memory mode enabled. Larger sizes and 33, 49 or 81 frames (~2, 3 or 5 seconds) are available. Portrait dimensions are also supported.
- MP4 preview, download, local video history, generation timing, and GPU release are supported in the UI.
- The browser needs WebGPU for inference and WebCodecs VideoEncoder for MP4 export. Model availability checks do not guarantee enough memory for the requested output.
- First video setup downloads ~6.7 GB plus the optional adapter. Keep the internet enabled for first-time setup; choose Generate only after you are ready for the download.
- Example: "A tiny magical floating island slowly drifting above clouds, with a waterfall flowing gently, colorful 3D fantasy animation."

Real GPU generation and MP4 encoding have not yet been verified in this development environment. Unit tests use a mocked upstream pipeline; they test API wiring, not model inference.

## Updating an existing installation

From the existing project folder, stop the running server and use:

```sh
git pull --ff-only
npm install --no-audit --no-fund
npm run check
npm run build
npm start
```

Open the same localhost origin and browser profile to keep existing model caches and gallery files. If you installed from a ZIP instead of Git, use the new repository source in a separate folder, install and build, then launch on the same origin.

## Offline behavior — what is and is not guaranteed

Local inference and fully offline operation are not the same. Vite bundles the application from installed npm dependencies. Diffusers.js downloads models into its IndexedDB cache. A service worker caches small successful external runtime responses (including small range/HEAD responses), while Diffusers.js manages large model weights. The offline network lock rejects uncached external requests intercepted by that worker; it does not claim to control every OS or browser process. Some preview-library runtime dependencies, range requests, or availability checks may still require the network. Cache eviction can also break offline operation. Model files are not included in this Git repository.

**Acceptance test (do this before public release):**
- Start the application online. Prepare Bonsai and generate an image; save it and record seconds.
- Enable Offline network lock. Generate a different prompt.
- Disconnect Wi-Fi/Ethernet, reload localhost, and generate another image (cold pipeline).
- Close and reopen the browser with the same profile while offline, then generate again.
- Re-enable internet, turn the lock off, and repeat with DreamLite. For Wan, repeat separately with a newly generated MP4 after the initial online preparation.
- Record OS/browser, GPU, RAM, model, resolution, steps, timing and actual result.
- If an offline cache miss appears, inspect DevTools Network and Console. Identify the uncached dependency, adjust the implementation, and retest. Do not claim success if only a warm pipeline works.

## Models and licenses

- [Bonsai Image Ternary 4B](https://huggingface.co/prism-ml/bonsai-image-ternary-4B-mlx-2bit): Apache 2.0; ~3.9 GB.
- [DreamLite](https://huggingface.co/carlofkl/DreamLite-mobile): CC BY-NC 4.0; ~3.6 GB. Review non-commercial restrictions before any commercial application.
- [Wan 2.1 T2V 1.3B](https://huggingface.co/Wan-AI/Wan2.1-T2V-1.3B-Diffusers): Apache 2.0; ~6.7 GB. Optional accelerated [CausVid adapter](https://huggingface.co/Kijai/WanVideo_comfy) is separate.
- Diffusers.js is Apache 2.0. Model and dependency licenses are separate from the application's MIT license. Models are downloaded directly from their authors; no weights are redistributed.

## Troubleshooting

- npm DNS/network error: ensure internet access and retry in a normal terminal.
- WebGPU unavailable: update Chrome/Edge and verify hardware acceleration is enabled; use a compatible device.
- GPU allocation / device lost: close other tabs, try 512 × 512 for images or 416 × 256 and 17 frames for video, use low-memory mode, release GPU and reload.
- Offline lock enabled before setup: turn it off and finish initial setup online.
- Browser storage quota/eviction: check disk capacity and use a normal browser profile; the app requests persistent storage but browsers may deny it.
- Local port 8080 in use: stop the conflicting app or choose a different port consistently and expect a fresh cache.

## Development

```sh
npm run check
npm run build
npm start
```

Pinned preview Diffusers.js API is documented at https://github.com/huggingface/diffusers.js/blob/main/AGENTS.md. Review upstream type declarations before modifying the integration. The committed package-lock.json pins dependencies; use npm ci for a reproducible clean installation.
