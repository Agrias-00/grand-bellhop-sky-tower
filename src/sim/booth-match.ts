// Twin-shaft booth match orchestrator & deterministic tick-indexed Ghost recorder/playback.
// Pure TypeScript, zero DOM/Canvas/Audio imports.

import {
  BOOTH_BLITZ_SECONDS,
  createGame,
  drainEvents,
  pressEnd,
  pressStart,
  makeRng,
  startBlitzMatch,
  stepGame,
  type BellhopState,
  type GameEvent,
  type ThemeId,
} from './bellhop-engine.ts';
import { createAiMemory, decideAiHold, type AiMemory, type AiTier } from './bellhop-ai.ts';

export const FIXED_DT = 1 / 60;
export const BLITZ_TICKS = Math.round(BOOTH_BLITZ_SECONDS / FIXED_DT);

export type BoothMode = 'solo-bot' | 'duo' | 'solo-ghost' | 'classic';
export type MatchWinner = 'p1' | 'p2' | 'draw';

export interface GhostRecording {
  seed: number;
  initials: string;
  score: number;
  deliveries: number;
  perfectLandings: number;
  totalTicks: number;
  transitions: Array<[number, 0 | 1]>;
}

export interface BoothMatch {
  mode: BoothMode;
  seed: number;
  theme: ThemeId;
  rivalTier: AiTier;
  tick: number;
  finished: boolean;
  winner: MatchWinner | null;
  left: BellhopState;
  right: BellhopState;
  leftPrevHold: boolean;
  rightPrevHold: boolean;
  rightAi: AiMemory;
  rightAiRng: () => number;
  leftAi: AiMemory;
  leftAiRng: () => number;
  attract: boolean;
  ghostPlayback: GhostRecording | null;
  ghostCursor: number;
  ghostHold: boolean;
  recordedTransitions: Array<[number, 0 | 1]>;
  lastRecordedHold: 0 | 1;
}

export interface CreateBoothMatchOptions {
  mode: BoothMode;
  seed?: number;
  rivalTier?: AiTier;
  ghost?: GhostRecording | null;
  theme?: ThemeId;
  bestScore?: number;
  attract?: boolean;
  leftAiSeed?: number;
  rightAiSeed?: number;
}

export function createBoothMatch({
  mode,
  seed = 20270112,
  rivalTier = 'ace',
  ghost = null,
  theme = 'sky',
  bestScore = 0,
  attract = false,
  leftAiSeed,
  rightAiSeed,
}: CreateBoothMatchOptions): BoothMatch {
  const effectiveSeed = mode === 'solo-ghost' && ghost ? ghost.seed : seed >>> 0;
  const isBlitz = mode !== 'classic';

  const left = createGame({
    seed: effectiveSeed,
    bestScore,
    boothBlitz: isBlitz,
    theme,
    tutorial: false,
    story: false,
  });
  const right = createGame({
    seed: effectiveSeed,
    bestScore: ghost?.score ?? 0,
    boothBlitz: true,
    theme,
    tutorial: false,
    story: false,
  });

  if (isBlitz) {
    startBlitzMatch(left);
    startBlitzMatch(right);
    drainEvents(left);
    drainEvents(right);
  } else {
    // Classic mode starts immediately ready to play without title/story blocker
    pressStart(left);
    left.holding = false;
    left.holdDuration = 0;
    drainEvents(left);
  }

  return {
    mode,
    seed: effectiveSeed,
    theme,
    rivalTier,
    tick: 0,
    finished: false,
    winner: null,
    left,
    right,
    leftPrevHold: false,
    rightPrevHold: false,
    rightAi: createAiMemory(),
    rightAiRng: makeRng((rightAiSeed ?? (effectiveSeed ^ 0xa2b91f3d)) >>> 0),
    leftAi: createAiMemory(),
    leftAiRng: makeRng((leftAiSeed ?? (effectiveSeed ^ 0x51a7c38b)) >>> 0),
    attract,
    ghostPlayback: mode === 'solo-ghost' ? ghost : null,
    ghostCursor: 0,
    ghostHold: false,
    recordedTransitions: [],
    lastRecordedHold: 0,
  };
}

function applyHoldEdge(state: BellhopState, prev: boolean, next: boolean): void {
  if (next && !prev) pressStart(state);
  else if (!next && prev) pressEnd(state);
}

export interface StepMatchResult {
  leftEvents: GameEvent[];
  rightEvents: GameEvent[];
  finishedNow: boolean;
  winner: MatchWinner | null;
}

export function stepBoothMatch(
  match: BoothMatch,
  leftInputDown: boolean,
  rightInputDown: boolean,
): StepMatchResult {
  if (match.finished) {
    return { leftEvents: [], rightEvents: [], finishedNow: false, winner: match.winner };
  }

  // Classic single-shaft mode
  if (match.mode === 'classic') {
    const leftHold = match.attract
      ? decideAiHold(match.left, match.leftAiRng, match.rivalTier, match.leftAi, FIXED_DT).hold
      : leftInputDown;
    applyHoldEdge(match.left, match.leftPrevHold, leftHold);
    match.leftPrevHold = leftHold;
    stepGame(match.left, FIXED_DT);
    match.tick += 1;
    const leftEvents = drainEvents(match.left);
    let finishedNow = false;
    if (match.left.phase === 'gameover') {
      match.finished = true;
      match.winner = 'p1';
      finishedNow = true;
    }
    return { leftEvents, rightEvents: [], finishedNow, winner: match.winner };
  }

  // Left shaft input (human or Attract AI)
  const leftHold = match.attract
    ? decideAiHold(match.left, match.leftAiRng, match.rivalTier, match.leftAi, FIXED_DT).hold
    : leftInputDown;

  // Record P1 button transitions strictly before stepping tick
  const bit: 0 | 1 = leftHold ? 1 : 0;
  if (bit !== match.lastRecordedHold) {
    match.recordedTransitions.push([match.tick, bit]);
    match.lastRecordedHold = bit;
  }

  // Right shaft input (2P human / Ghost playback / non-peeking AI)
  let rightHold = false;
  if (match.mode === 'duo' && !match.attract) {
    rightHold = rightInputDown;
  } else if (match.mode === 'solo-ghost' && match.ghostPlayback && !match.attract) {
    const tr = match.ghostPlayback.transitions;
    while (match.ghostCursor < tr.length && tr[match.ghostCursor][0] <= match.tick) {
      match.ghostHold = tr[match.ghostCursor][1] === 1;
      match.ghostCursor += 1;
    }
    rightHold = match.ghostHold;
  } else {
    rightHold = decideAiHold(match.right, match.rightAiRng, match.rivalTier, match.rightAi, FIXED_DT).hold;
  }

  applyHoldEdge(match.left, match.leftPrevHold, leftHold);
  match.leftPrevHold = leftHold;
  applyHoldEdge(match.right, match.rightPrevHold, rightHold);
  match.rightPrevHold = rightHold;

  stepGame(match.left, FIXED_DT);
  stepGame(match.right, FIXED_DT);
  match.tick += 1;

  const leftEvents = drainEvents(match.left);
  const rightEvents = drainEvents(match.right);

  let finishedNow = false;
  if (match.left.phase === 'gameover' && match.right.phase === 'gameover') {
    match.finished = true;
    finishedNow = true;
    if (match.left.score > match.right.score) match.winner = 'p1';
    else if (match.right.score > match.left.score) match.winner = 'p2';
    else match.winner = 'draw';
  }

  return { leftEvents, rightEvents, finishedNow, winner: match.winner };
}

export function extractGhostRecording(match: BoothMatch, initials = 'SKY'): GhostRecording {
  return {
    seed: match.seed,
    initials,
    score: match.left.score,
    deliveries: match.left.deliveries,
    perfectLandings: match.left.perfectLandings,
    totalTicks: match.tick,
    transitions: match.recordedTransitions.map(([t, b]) => [t, b]),
  };
}

/**
 * Deterministically simulate an ace-tier AI run for 60s so Visitor #1 has a live #1 Ghost to race.
 */
export function generateStarterGhost(
  seed = 20270112,
  theme: ThemeId = 'sky',
  tier: AiTier = 'ace',
  initials = 'SKY',
): GhostRecording {
  const rec = createBoothMatch({
    mode: 'solo-bot',
    seed,
    rivalTier: tier,
    theme,
    attract: true,
    leftAiSeed: (seed ^ 0x2c1b3c6d) >>> 0,
    rightAiSeed: (seed ^ 0x19a8d4f1) >>> 0,
  });
  let guard = 0;
  while (!rec.finished && guard < BLITZ_TICKS + 60) {
    stepBoothMatch(rec, false, false);
    guard += 1;
  }
  return extractGhostRecording(rec, initials);
}
