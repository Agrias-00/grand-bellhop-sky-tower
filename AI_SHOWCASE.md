# AI-Powered Workflow Story — GRAND BELLHOP: SKY TOWER

> Bonus Prize Write-up (`Best AI-Powered Workflow Story`, Cloud9 x JetBrains Sky's The Limit Hackathon 2026)

## Architecture Designed for JetBrains Tools
To make WebStorm and Junie genuinely productive instead of superficial, we split the game strictly along a pure-simulation boundary:

| Layer | Files | Primary Tooling |
|---|---|---|
| Pure deterministic simulation, 3-tier non-peeking AI & ghost replay | `src/sim/bellhop-engine.ts`, `src/sim/bellhop-ai.ts`, `src/sim/booth-match.ts`, `src/booth/booth-ops.ts` | **JetBrains WebStorm** (`Node.js` test runner, **V8 CPU Profiler** via `Node_V8_Profile_Soak`), **Junie** (`.junie/guidelines.md`) |
| Instanced pixel renderer & procedural Web Audio | `src/render/shaft-renderer.ts`, `src/audio/sound.ts`, `src/main.ts` | **Chrome DevTools Performance** (browser 60fps canvas rendering & frame pacing) |

Committed IDE configuration:
- [`.junie/guidelines.md`](./.junie/guidelines.md) — enforces zero DOM imports in `src/sim/`, `60 Hz` determinism, twin-shaft symmetry (`0.48 <= p0Share <= 0.52`), zero AI peeking, and `0`-drift Ghost Replay.
- [`.idea/runConfigurations/Soak_Tests.run.xml`](./.idea/runConfigurations/Soak_Tests.run.xml) — runs `node --test tests/bellhop-soak.test.ts`.
- [`.idea/runConfigurations/Node_V8_Profile_Soak.run.xml`](./.idea/runConfigurations/Node_V8_Profile_Soak.run.xml) — runs the 5,000-match headless soak (`scripts/profile-booth-soak.ts`).

## Verified Engineering Metrics (`2026-12-31`)
- **Typecheck & Bundle:** `tsc --noEmit` (`0` errors), `esbuild` → `public/app.js` (`136.9 kb`).
- **Headless Unit & Soak Suite (`tests/bellhop-soak.test.ts`):** `9/9 PASS`
  - **1,000-match twin-shaft symmetry:** `p1=500 / p2=498 / draw=2` (**`p0Share=0.5010`**, `0.10%` side bias).
  - **50-seed mirror-identical AI ties:** `0` score diff across all 50 seeds.
  - **AI tier monotonicity:** `rookie` avg `$11,949` < `ace` avg `$14,784` (`60/60`) < `master` avg `$18,406` (`60/60`).
  - **Deterministic Ghost Replay:** `0` drift on score, deliveries, and perfect landings.
- **5,000-match V8 Soak (`scripts/profile-booth-soak.ts`):** `18,005,000` ticks in **`8,931.4 ms`** (`~2.02M ticks/s`, `~0.50 µs/tick`), `p1=2467 / p2=2516 / draw=17`, **`p0Share=0.4951`**.
- **Automated Blind Visual Readability Check (`n=2`):** readability **`4/5` (`4-4`)**, pixel art consistency `3/5` (`3-3`), generic AI-art appearance **`1/5` (`1-1`)**.

## WebStorm + Junie Session Evidence
- `[OWNER: INSERT WEBSTORM V8 FLAMEGRAPH SCREENSHOT]`
- `[OWNER: INSERT GREEN SOAK_TESTS RUNNER SCREENSHOT]`
- `[OWNER: INSERT REAL JUNIE FAILING-TEST -> FIX COMMIT LINK & DIFF SUMMARY]`
