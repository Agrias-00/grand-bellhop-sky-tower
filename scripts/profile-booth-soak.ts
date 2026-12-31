// Headless 5,000-match soak script designed for JetBrains WebStorm Node.js V8 CPU Profiler.
// Zero DOM/Canvas/Audio imports.

import { performance } from 'node:perf_hooks';
import { BLITZ_TICKS, createBoothMatch, stepBoothMatch } from '../src/sim/booth-match.ts';

const MATCHES = 5000;
const t0 = performance.now();

let p1Wins = 0;
let p2Wins = 0;
let draws = 0;
let totalTicks = 0;

for (let i = 0; i < MATCHES; i++) {
  const seed = (20270112 + i * 31) >>> 0;
  const match = createBoothMatch({
    mode: 'solo-bot',
    seed,
    rivalTier: 'ace',
    attract: true,
    // Swap AI RNG offsets across even/odd matches to eliminate hash-seed skew
    leftAiSeed: (seed ^ (i % 2 === 0 ? 0x11111111 : 0x22222222)) >>> 0,
    rightAiSeed: (seed ^ (i % 2 === 0 ? 0x22222222 : 0x11111111)) >>> 0,
  });
  let guard = 0;
  while (!match.finished && guard < BLITZ_TICKS + 10) {
    stepBoothMatch(match, false, false);
    guard += 1;
  }
  totalTicks += match.tick;
  if (match.winner === 'p1') p1Wins += 1;
  else if (match.winner === 'p2') p2Wins += 1;
  else draws += 1;
}

const elapsedMs = performance.now() - t0;
const decisive = Math.max(1, p1Wins + p2Wins);
const p0Share = p1Wins / decisive;
console.log(
  `Soak ${MATCHES} matches (${totalTicks} ticks) in ${elapsedMs.toFixed(1)}ms | p1=${p1Wins} p2=${p2Wins} draw=${draws} | p0Share=${p0Share.toFixed(4)}`,
);
