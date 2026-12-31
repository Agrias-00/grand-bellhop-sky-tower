# GRAND BELLHOP: SKY TOWER (Booth Edition)

A 16:9 twin-shaft one-button pixel elevator arcade built for live esports booths (**Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 — Category 3: Event Mini-Game**).

> **Major Evolution Disclosure:** This booth edition is a substantial architectural and gameplay redesign built on top of our earlier solo portrait prototype *GRAND BELLHOP* (submitted to Slapjam #3 on `2026-11-29`). Major additions introduced for this hackathon include:
> - Pure TypeScript deterministic simulation engine (`src/sim/bellhop-engine.ts`) with a continuous **60-second Booth Blitz** mode (`FINAL RUSH 2×`, `-$150` walkout penalties, zero mid-round shop interruptions).
> - **Twin-Shaft Head-to-Head Match Engine** (`src/sim/booth-match.ts`) running two isolated shafts on the exact same RNG guest seed with fixed `60 Hz` lockstep.
> - **Non-Peeking Physics AI Bellhop** (`src/sim/bellhop-ai.ts`: `Rookie`, `Ace`, `Master`) + **Deterministic Ghost Recording & Replay** (tick-indexed press/release transitions, `0` score drift).
> - **Instanced Dual-Canvas Pixel Renderer** (`src/render/shaft-renderer.ts`) with dual themes (**Sky Tower** booth palette and **1968 Hotel** classic toggle).
> - **Zero-Asset Procedural Web Audio** (`src/audio/sound.ts`) featuring SFX and a dynamic 112/126 BPM lounge-bossa groove.
> - **Offline-Ready Booth PWA** (`public/sw.js`), Attract Mode auto-demo, 15s/30s idle reset guards, profanity-safe Top-10 leaderboard, **60s Booth Finale (`S`/`A`/`B`/`C` rank badge, 1-cut pixel trophy ceremony, and downloadable `960×540` PNG trophy card)**, and restored **Classic Shift 6 AM Sunrise card**.
>
> *Original characters and presentation. Not endorsed by Riot Games.*
>
> ## License
> MIT — see [LICENSE](./LICENSE) and [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).

## Modes
- **Solo vs Bot**: Race a physics-driven AI rival (`Rookie`, `Ace`, or `Master`) on identical guest manifests for 60 seconds.
- **2P Booth Duel**: Local split-screen head-to-head on one keyboard or multi-touch screen (`P1: Space / A / Left Shaft`, `P2: Enter / L / Right Shaft`).
- **Solo vs #1 Ghost**: Race the saved booth champion's exact input recording (pre-seeded with a starter `Ace` ghost on first boot).
- **Classic Shift**: The original solo 10-hour shift marathon to sunrise (6 AM) with tip-shop upgrades, missions, critics, and story cards.

## Controls
- **HOLD**: Hoist the elevator cab upward (`Space` / `A` / mouse / touch for P1; `Enter` / `L` / right shaft for P2 in 2P mode).
- **RELEASE** on a floor band: Brake and snap the doors open (`GOLD` center = `PERFECT DING!` combo multiplier).
- **QUICK TAP** while parked: Ring the service bell to clear jammed luggage and calm waiting guests.

## Verification & Profiling (WebStorm + Node.js)
```bash
npm run typecheck    # tsc --noEmit (strict, zero @types/node install needed)
npm run build        # esbuild -> public/app.js
npm test             # physics, 1,000-match symmetry soak, AI tiers, ghost exactness, booth ops
npm run test:e2e     # Playwright headless Chromium + offline Service Worker reload
npm run profile:soak # 5,000-match V8 CPU profiler soak (WebStorm Run Config included)
```

Use **JetBrains WebStorm Node.js V8 CPU Profiler** (`Node_V8_Profile_Soak`) for the headless simulation engine and **Chrome DevTools Performance** for browser Canvas rendering frame pacing.
