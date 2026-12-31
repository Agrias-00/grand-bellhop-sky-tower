import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BOOTH_BLITZ_SECONDS,
  DAWN_ARM,
  GOOD_TOLERANCE,
  PERFECT_TOLERANCE,
  WALKOUT_PENALTY,
  createGame,
  floorY,
  pressEnd,
  pressStart,
  stepGame,
} from '../src/sim/bellhop-engine.ts';
import {
  BLITZ_TICKS,
  createBoothMatch,
  extractGhostRecording,
  generateStarterGhost,
  stepBoothMatch,
} from '../src/sim/booth-match.ts';
import {
  IDLE_RESET_MS,
  VERDICT_IDLE_RESET_MS,
  computeBoothGrade,
  isBlockedInitials,
  loadLeaderboard,
  sanitizeInitials,
  shouldTriggerIdleReset,
} from '../src/booth/booth-ops.ts';

function advance(state: ReturnType<typeof createGame>, seconds: number, dt = 1 / 60): void {
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) stepGame(state, dt);
}

test('classic physics: hoist, PERFECT ding, GOOD stop, parked bell clears jam', () => {
  const g = createGame({ seed: 42, theme: 'sky' });
  assert.equal(g.phase, 'title');
  assert.equal(g.cab.y, floorY(1));

  pressStart(g);
  assert.equal(g.phase, 'playing');
  advance(g, 0.5);
  assert.ok(g.cab.y < floorY(1), 'cab should rise while holding');

  // Land PERFECT on 2F waiting guest
  g.cab.y = floorY(2) + (PERFECT_TOLERANCE - 3);
  g.cab.state = 'moving';
  pressEnd(g);
  assert.equal(g.cab.state, 'parked');
  assert.equal(g.perfectLandings, 1);
  assert.equal(g.combo, 1);
  assert.equal(g.score, 150);

  // Jammed luggage cleared by short parked tap
  g.cab.jammed = true;
  g.cab.parkTimer = 1.6;
  g.holding = false;
  g.waiting = [{
    id: 99,
    arch: g.cab.passengers[0].arch,
    floor: 5,
    dest: 1,
    patience: 4,
    maxPatience: 12,
    bobSeed: 0,
    critic: false,
    heavy: false,
  }];
  const yBefore = g.cab.y;
  pressStart(g);
  advance(g, 0.08);
  pressEnd(g);
  assert.equal(g.cab.jammed, false);
  assert.equal(g.bellRings, 1);
  assert.equal(g.cab.y, yBefore);

  // GOOD stop tolerance check (deliver riding passenger to 4F)
  g.cab.state = 'moving';
  g.cab.y = floorY(4) - (GOOD_TOLERANCE - 4);
  g.holding = true;
  pressEnd(g);
  assert.equal(g.cab.state, 'parked');
  assert.equal(g.deliveries, 1);
  assert.equal(g.perfectLandings, 1);
});

test('booth blitz: walkout subtracts penalty without early gameover, final rush activates at 40s, ends at 60s', () => {
  const match = createBoothMatch({ mode: 'solo-bot', seed: 999, rivalTier: 'rookie', attract: false });
  const l = match.left;
  assert.equal(l.boothBlitz, true);
  l.score = 400;
  l.waiting = [{
    id: 1,
    arch: l.waiting[0].arch,
    floor: 2,
    dest: 4,
    patience: 0.05,
    maxPatience: 10,
    bobSeed: 0,
    critic: false,
    heavy: false,
  }];
  advance(l, 0.2);
  assert.equal(l.phase, 'playing', 'walkout must NOT end booth blitz early');
  assert.equal(l.walkouts, 1);
  assert.equal(l.score, 400 - WALKOUT_PENALTY);

  let sawRush = false;
  let sawBuzzer = false;
  for (let i = 0; i < BLITZ_TICKS + 10; i++) {
    stepGame(l, 1 / 60);
    if (l.events.some((e) => e.type === 'rush')) sawRush = true;
    if (l.events.some((e) => e.type === 'buzzer')) sawBuzzer = true;
    l.events.length = 0;
    if (l.phase === 'gameover') break;
  }
  assert.equal(sawRush, true, 'FINAL RUSH must fire at 40s');
  assert.equal(sawBuzzer, true, 'Buzzer must fire at 60s');
  assert.equal(l.elapsed, BOOTH_BLITZ_SECONDS);
});

test('1,000-match twin-shaft symmetry soak has zero side bias (0.48 <= p0Share <= 0.52)', () => {
  let p1 = 0;
  let p2 = 0;
  let draw = 0;

  for (let i = 0; i < 1000; i++) {
    const seed = (20270112 + i * 17) >>> 0;
    const match = createBoothMatch({
      mode: 'solo-bot',
      seed,
      rivalTier: 'ace',
      attract: true,
      leftAiSeed: (seed ^ (i % 2 === 0 ? 0x13579bdf : 0x2468ace0)) >>> 0,
      rightAiSeed: (seed ^ (i % 2 === 0 ? 0x2468ace0 : 0x13579bdf)) >>> 0,
    });
    let guard = 0;
    while (!match.finished && guard < BLITZ_TICKS + 10) {
      stepBoothMatch(match, false, false);
      guard += 1;
    }
    assert.equal(match.finished, true);
    if (match.winner === 'p1') p1 += 1;
    else if (match.winner === 'p2') p2 += 1;
    else draw += 1;
  }

  const decisive = Math.max(1, p1 + p2);
  const p0Share = p1 / decisive;
  console.log(`Symmetry 1k: p1=${p1} p2=${p2} draw=${draw} p0Share=${p0Share.toFixed(4)}`);
  assert.ok(p0Share >= 0.48 && p0Share <= 0.52, `Side bias out of bounds: ${p0Share.toFixed(4)}`);
});

test('mirror-identical AI seeds yield exact tie (0 diff) across 50 seeds', () => {
  for (let i = 0; i < 50; i++) {
    const seed = (555000 + i * 97) >>> 0;
    const match = createBoothMatch({
      mode: 'solo-bot',
      seed,
      rivalTier: 'ace',
      attract: true,
      leftAiSeed: seed,
      rightAiSeed: seed,
    });
    let guard = 0;
    while (!match.finished && guard < BLITZ_TICKS + 10) {
      stepBoothMatch(match, false, false);
      guard += 1;
    }
    assert.equal(match.left.score, match.right.score, `Seed ${seed} diverged`);
    assert.equal(match.winner, 'draw');
  }
});

test('AI tier monotonicity: master beats ace, ace beats rookie', () => {
  function runSeries(leftTier: 'rookie' | 'ace' | 'master', rightTier: 'rookie' | 'ace' | 'master', n = 120): number {
    let wins = 0;
    let totalScoreL = 0;
    let totalScoreR = 0;
    for (let i = 0; i < n; i++) {
      const seed = (880000 + i * 131) >>> 0;
      const gLeft = generateStarterGhost(seed, 'sky', leftTier, 'LFT');
      const gRight = generateStarterGhost(seed, 'sky', rightTier, 'RGT');
      totalScoreL += gLeft.score;
      totalScoreR += gRight.score;
      if (gLeft.score > gRight.score) wins += 1;
    }
    console.log(`AI ${leftTier} vs ${rightTier}: wins=${wins}/${n}, avg=${(totalScoreL / n).toFixed(0)} vs ${(totalScoreR / n).toFixed(0)}`);
    return totalScoreL / n - totalScoreR / n;
  }

  const aceVsRookie = runSeries('ace', 'rookie', 60);
  const masterVsAce = runSeries('master', 'ace', 60);
  assert.ok(aceVsRookie > 0, `Expected ace > rookie, got diff ${aceVsRookie}`);
  assert.ok(masterVsAce > 0, `Expected master > ace, got diff ${masterVsAce}`);
});

test('deterministic Ghost replay reproduces recorded score with 0 drift', () => {
  const seed = 20270999;
  const recorder = createBoothMatch({ mode: 'solo-bot', seed, rivalTier: 'rookie', theme: 'sky', attract: false });

  // Script a realistic human-like hold/release rhythm over 60 seconds
  for (let t = 0; t < BLITZ_TICKS + 10 && !recorder.finished; t++) {
    const slot = t % 120;
    const hold = slot < 42 || (slot >= 60 && slot < 88);
    stepBoothMatch(recorder, hold, false);
  }
  assert.equal(recorder.finished, true);
  const ghost = extractGhostRecording(recorder, 'TST');
  assert.ok(ghost.transitions.length > 5);

  const replayMatch = createBoothMatch({ mode: 'solo-ghost', ghost, theme: 'sky', attract: false });
  while (!replayMatch.finished) {
    stepBoothMatch(replayMatch, false, false);
  }

  assert.equal(replayMatch.right.score, ghost.score, 'Ghost replay score MUST match exactly (0 drift)');
  assert.equal(replayMatch.right.deliveries, ghost.deliveries, 'Ghost deliveries MUST match exactly');
  assert.equal(replayMatch.right.perfectLandings, ghost.perfectLandings, 'Ghost perfect landings MUST match exactly');
});

test('booth ops: leetspeak profanity filter, malformed storage safety, and idle guards', () => {
  assert.equal(isBlockedInitials('A55'), true);
  assert.equal(isBlockedInitials('S3X'), true);
  assert.equal(isBlockedInitials('N1G'), true);
  assert.equal(sanitizeInitials('a55'), 'SKY');
  assert.equal(sanitizeInitials('c9!'), 'C9A');

  const prevLs = (globalThis as { localStorage?: unknown }).localStorage;
  try {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => '[null, {"bad": 1}]',
      setItem: () => {},
    };
    assert.deepEqual(loadLeaderboard(), []);
  } finally {
    (globalThis as { localStorage?: unknown }).localStorage = prevLs;
  }

  assert.equal(
    shouldTriggerIdleReset({ nowMs: 20_000, lastInputMs: 0, anyKeyHeld: true, attractMode: false, timeoutMs: IDLE_RESET_MS }),
    false,
    'Never idle-reset while a key is held',
  );
  assert.equal(
    shouldTriggerIdleReset({ nowMs: VERDICT_IDLE_RESET_MS, lastInputMs: 0, anyKeyHeld: false, attractMode: false, timeoutMs: VERDICT_IDLE_RESET_MS }),
    true,
  );
});

test('computeBoothGrade covers Blitz S/A/B/C and Classic sunrise/fallback ranks', () => {
  assert.equal(computeBoothGrade({ score: 12500, deliveries: 8, perfectLandings: 6, walkouts: 0, won: true, mode: 'solo-bot' }).rank, 'S');
  assert.equal(computeBoothGrade({ score: 9200, deliveries: 7, perfectLandings: 6, walkouts: 0, won: true, mode: 'duo' }).rank, 'S');
  assert.equal(computeBoothGrade({ score: 7100, deliveries: 5, perfectLandings: 3, walkouts: 1, won: false, mode: 'solo-bot' }).rank, 'A');
  assert.equal(computeBoothGrade({ score: 4600, deliveries: 4, perfectLandings: 2, walkouts: 1, won: true, mode: 'solo-ghost' }).rank, 'A');
  assert.equal(computeBoothGrade({ score: 3100, deliveries: 3, perfectLandings: 1, walkouts: 1, won: false, mode: 'solo-bot' }).rank, 'B');
  assert.equal(computeBoothGrade({ score: 1200, deliveries: 1, perfectLandings: 0, walkouts: 2, won: false, mode: 'solo-bot' }).rank, 'C');

  const sunrise = computeBoothGrade({ score: 2000, deliveries: 10, perfectLandings: 5, walkouts: 0, won: true, mode: 'classic', sunrise: true });
  assert.equal(sunrise.rank, 'S');
  assert.equal(sunrise.title, 'SUNRISE LEGEND');
  assert.equal(computeBoothGrade({ score: 8500, deliveries: 8, perfectLandings: 4, walkouts: 3, won: true, mode: 'classic', sunrise: false }).rank, 'A');
  assert.equal(computeBoothGrade({ score: 3600, deliveries: 4, perfectLandings: 2, walkouts: 3, won: true, mode: 'classic', sunrise: false }).rank, 'B');
  assert.equal(computeBoothGrade({ score: 1000, deliveries: 1, perfectLandings: 0, walkouts: 3, won: true, mode: 'classic', sunrise: false }).rank, 'C');
});

test('classic shift transitions cleanly into 6 AM dawn and overtime break after DAWN_ARM', () => {
  const g = createGame({ seed: 777, theme: 'hotel', boothBlitz: false });
  pressStart(g);
  g.holding = false;
  g.shiftNo = 10;
  g.shiftTier = 3;
  g.shiftStart = 0;
  g.elapsed = 25.1;

  stepGame(g, 1 / 60);
  assert.equal(g.phase, 'dawn');
  assert.equal(g.sunrise, true);

  advance(g, DAWN_ARM + 0.1);
  pressStart(g);
  assert.equal(g.phase, 'break');
});
