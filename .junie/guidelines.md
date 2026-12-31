# Junie Guidelines — GRAND BELLHOP: SKY TOWER (Cloud9 x JetBrains 2026)

## Architecture Rules
- Keep `src/sim/bellhop-engine.ts`, `src/sim/bellhop-ai.ts`, and `src/sim/booth-match.ts` **100% pure TypeScript with zero DOM/Canvas/Audio imports** so WebStorm executes them directly in Node.js V8 CPU Profiler and `node --test`.
- Use **Chrome DevTools Performance** for browser pixel-canvas 60fps rendering/frame pacing; reserve **JetBrains WebStorm Node V8 Profiler** strictly for headless simulation, AI soak, and ghost replay profiling.
- Every simulation change MUST preserve:
  1. Fixed `60 Hz` deterministic timestep (`DT = 1 / 60`).
  2. Shared-seed twin-shaft symmetry (`0.48 <= p0Share <= 0.52` across 1,000 `ace` vs `ace` matches).
  3. Zero AI peeking (AI reads only its own shaft's `BellhopState` and its own RNG).
  4. Exact deterministic Ghost Replay (`replayScore === recordedScore`, `0` drift).
  5. Original characters & themes only (zero Riot names, marks, or external MP3 fetches).

## Verification Commands
- `npm test` (`node --test tests/bellhop-soak.test.ts`)
- `npm run typecheck` (`tsc --noEmit -p tsconfig.json`)
- `npm run profile:soak` (5,000-match headless soak for WebStorm Node V8 CPU Profiler)
