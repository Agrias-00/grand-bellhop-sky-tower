# Third-Party Licenses — GRAND BELLHOP: SKY TOWER

## Runtime Dependencies
**None.** The production browser bundle (`public/app.js`) ships zero third-party runtime packages, zero CDN fonts, zero external images, and zero external audio clips.

- **Simulation, AI & Booth Ops (`src/sim/`, `src/booth/`):** Workspace-authored TypeScript, MIT License.
- **Instanced Pixel Renderer (`src/render/shaft-renderer.ts`):** Workspace-authored HTML5 Canvas 2D, MIT License.
- **Procedural Audio (`src/audio/sound.ts`):** Workspace-authored Web Audio API SFX and lounge-bossa synth, MIT License.
- **App Icon (`public/icons/icon.svg`):** Workspace-authored SVG, MIT License.
- **Fonts:** System UI and monospace font stacks only (zero downloaded webfont licenses required).

## Development / Verification Tools Only (Not Bundled)
- `esbuild` (MIT) — bundles `src/main.ts` to `public/app.js`.
- `typescript` (`tsc`, Apache-2.0) — offline type checking (`--noEmit`).
- `playwright-core` (Apache-2.0) — headless Chromium E2E & smoke verification.
- `axe-core` (MPL-2.0) — executed strictly via `library/contest-kit/page-check.mjs` as an external audit tool; never imported into or shipped with the app.
