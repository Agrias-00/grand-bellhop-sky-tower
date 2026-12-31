// Non-peeking physics AI bellhop for Solo vs Bot, Attract Mode, and starter Ghost generation.
// Reads ONLY its own shaft's BellhopState and its own seeded RNG (never opponent state or future queue).

import {
  floorY,
  maxCapacity,
  nearestCatchFloor,
  tolGood,
  tolPerfect,
  type BellhopState,
} from './bellhop-engine.ts';

export type AiTier = 'rookie' | 'ace' | 'master';

export const AI_TIER_LABEL: Record<AiTier, string> = {
  rookie: 'ROOKIE BELL',
  ace: 'ACE PORTER',
  master: 'SKY ACE',
};

export interface AiMemory {
  bellTapTimer: number;
  cooldown: number;
  lastDecisionHold: boolean;
  targetFloor: number | null;
  missBias: number;
}

export function createAiMemory(): AiMemory {
  return {
    bellTapTimer: 0,
    cooldown: 0,
    lastDecisionHold: false,
    targetFloor: null,
    missBias: 0,
  };
}

interface TierParams {
  leadSec: number;
  reactionSec: number;
  perfectChance: number;
  slopPx: number;
  bellDelaySec: number;
  missRate: number;
}

const TIER_PARAMS: Record<AiTier, TierParams> = {
  rookie: {
    leadSec: 0.18,
    reactionSec: 0.28,
    perfectChance: 0.12,
    slopPx: 22,
    bellDelaySec: 0.42,
    missRate: 0.28,
  },
  ace: {
    leadSec: 0.06,
    reactionSec: 0.05,
    perfectChance: 0.72,
    slopPx: 7,
    bellDelaySec: 0.09,
    missRate: 0.03,
  },
  master: {
    leadSec: 0.03,
    reactionSec: 0.02,
    perfectChance: 0.96,
    slopPx: 2,
    bellDelaySec: 0.03,
    missRate: 0.0,
  },
};

function chooseTargetFloor(state: BellhopState): number | null {
  let bestFloor: number | null = null;
  let bestScore = -Infinity;

  // Riding passengers (deliveries score fare + free cab seat)
  for (const p of state.cab.passengers) {
    const dist = Math.abs(state.cab.y - floorY(p.dest));
    const score = 1200 - dist * 0.65;
    if (score > bestScore) {
      bestScore = score;
      bestFloor = p.dest;
    }
  }

  // Waiting guests (if cab has capacity)
  if (state.cab.passengers.length < maxCapacity(state)) {
    for (const g of state.waiting) {
      const urgency = 1 - Math.max(0, Math.min(1, g.patience / g.maxPatience));
      const dist = Math.abs(state.cab.y - floorY(g.floor));
      const score = 950 + urgency * 700 - dist * 0.45;
      if (score > bestScore) {
        bestScore = score;
        bestFloor = g.floor;
      }
    }
  }

  return bestFloor;
}

export function decideAiHold(
  state: BellhopState,
  rng: () => number,
  tier: AiTier,
  mem: AiMemory,
  dt: number,
): { hold: boolean } {
  if (state.phase !== 'playing') {
    mem.bellTapTimer = 0;
    mem.lastDecisionHold = false;
    return { hold: false };
  }

  const cfg = TIER_PARAMS[tier];

  // Clear jammed luggage with a quick service bell tap while parked
  if (state.cab.state === 'parked') {
    if (state.cab.jammed) {
      if (mem.bellTapTimer > 0) {
        mem.bellTapTimer -= dt;
        const hold = mem.bellTapTimer > cfg.bellDelaySec;
        mem.lastDecisionHold = hold;
        return { hold };
      }
      // Schedule a 0.08s tap followed by a release wait
      mem.bellTapTimer = 0.08 + cfg.bellDelaySec;
      mem.lastDecisionHold = true;
      return { hold: true };
    }
    mem.bellTapTimer = 0;
    // Brief hold override when a guest is waiting above
    const target = chooseTargetFloor(state);
    if (target !== null && floorY(target) < state.cab.y - 4) {
      mem.targetFloor = target;
      mem.lastDecisionHold = true;
      return { hold: true };
    }
    mem.lastDecisionHold = false;
    return { hold: false };
  }

  mem.bellTapTimer = 0;
  mem.cooldown = Math.max(0, mem.cooldown - dt);

  const target = chooseTargetFloor(state);
  if (target === null) {
    mem.lastDecisionHold = false;
    return { hold: false };
  }

  if (mem.targetFloor !== target) {
    mem.targetFloor = target;
    mem.missBias = rng() < cfg.missRate ? 1 : 0;
  }

  // If currently inside a catch band for our chosen target floor, release cleanly to land
  const catchHit = nearestCatchFloor(state);
  if (catchHit && catchHit.floor === target && mem.missBias === 0 && (tier !== 'rookie' || mem.cooldown <= 0)) {
    const isPerfectAim = rng() < cfg.perfectChance;
    // Lower tiers intentionally land outside PERFECT center when not aiming perfectly
    const aimOk = isPerfectAim
      ? catchHit.dy <= Math.max(4, tolPerfect(state) - cfg.slopPx * 0.15)
      : catchHit.dy >= tolPerfect(state) * 0.85 && catchHit.dy <= tolGood(state);
    if (aimOk) {
      if (state.holding) {
        mem.lastDecisionHold = false;
        mem.cooldown = cfg.reactionSec;
        return { hold: false };
      }
      // Start holding briefly so the next release registers a landing
      mem.lastDecisionHold = true;
      return { hold: true };
    }
  } else if (catchHit && catchHit.floor === target && mem.missBias === 1) {
    // Deliberate imperfect miss window for lower tiers
    mem.missBias = 0;
    mem.cooldown = cfg.reactionSec;
  }

  if (mem.cooldown > 0) {
    return { hold: mem.lastDecisionHold };
  }

  const targetY = floorY(target);
  const yPred = state.cab.y + state.cab.vy * cfg.leadSec;
  const band = Math.max(8, tolPerfect(state) * 0.5 + cfg.slopPx * 0.35);

  let hold = mem.lastDecisionHold;
  if (yPred > targetY + band) {
    hold = true;
  } else if (yPred < targetY - band) {
    hold = false;
  } else if (Math.abs(state.cab.y - targetY) <= tolGood(state)) {
    // Inside target band: release to catch (if already holding)
    hold = !state.holding;
  }

  if (hold !== mem.lastDecisionHold) {
    mem.lastDecisionHold = hold;
    mem.cooldown = cfg.reactionSec;
  }

  return { hold };
}
