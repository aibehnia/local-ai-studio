# AI agent installation and validation

Purpose: install and run Local AI Studio on the user's own computer. Do not publish, transmit prompts/images, or modify external accounts without authorization.

1. Inspect the operating system, available RAM, free disk, Node.js and npm, and browser. Use Node 22+. If unavailable, ask permission before installing Node. Avoid global installs, sudo or changing security policies.
2. From this repository root run `npm install --no-audit --no-fund`, `npm run check`, then `npm run build`. Stop and report errors, especially preview dependency or bundling issues. Do not substitute an unrelated image API or fake results.
3. Run `npm start`, keep its process running, open http://localhost:8080 in Chrome/Edge. App is loopback-only. Reuse the exact same URL/browser profile for later runs.
4. Ask permission before downloading model weights (3.9 GB Bonsai / 3.6 GB DreamLite). For 8 GB RAM, recommend Bonsai at 512 × 512 and low-memory mode. Confirm WebGPU support in browser; the app checks availability.
5. Select model, Prepare model, run a short image prompt, and save the result. Record timing and any GPU errors.
6. Follow README's offline acceptance test, including reload and browser restart with the actual network disconnected. The network-lock checkbox is helpful but not sole proof. Clearly distinguish warm-pipeline success from cold-start success. If unresolved, report the exact missing dependency or cache error.
7. Do not declare a feature tested unless actually observed. This preview's runtime is not yet verified. If publishing code on GitHub, ask for the target repository and ensure users understand this is an experimental preview.
8. On subsequent sessions, start with `npm start`, not npm install, to avoid needing the internet. Never clear users' model cache without asking. Do not store or request API keys for these public models.
