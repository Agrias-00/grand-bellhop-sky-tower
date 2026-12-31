/**
 * Pure Booth Operations helpers (unit-testable in Node with zero DOM requirement).
 * Adapted for GRAND BELLHOP: SKY TOWER with dedicated leaderboard + ghost storage keys.
 */

import type { GhostRecording } from '../sim/booth-match.ts';

export interface LeaderboardEntry {
  initials: string;
  score: number;
  opponent: string;
  timestamp: string;
}

export const IDLE_RESET_MS = 15_000;
export const VERDICT_IDLE_RESET_MS = 30_000;
export const BOOTH_STREAK_CAP = 3;
const STORAGE_KEY = 'sky-tower-bellhop:leaderboard-v1';
const GHOST_STORAGE_KEY = 'sky-tower-bellhop:ghost-v1';

const LEET_MAP: Record<string, string> = { '0': 'O', '1': 'I', '3': 'E', '4': 'A', '5': 'S', '7': 'T' };

function normalizeForFilter(raw: string): string {
  return String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)
    .split('')
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join('');
}

const BLOCKED_INITIALS = new Set([
  'ASS', 'FUK', 'FCK', 'FUC', 'SHT', 'SHI', 'SEX', 'CUM', 'DIK', 'DIC',
  'KKK', 'NIG', 'FAG', 'CNT', 'BCH', 'TIT', 'PUS', 'WTF', 'GAY', 'HOE',
]);

export function sanitizeInitials(raw: string): string {
  const cleaned = String(raw ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3)
    .padEnd(3, 'A');
  return isBlockedInitials(cleaned) ? 'SKY' : cleaned;
}

export function isBlockedInitials(initials: string): boolean {
  const norm = String(initials ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3);
  return BLOCKED_INITIALS.has(norm) || BLOCKED_INITIALS.has(normalizeForFilter(norm));
}

export function isTopTenScore(score: number, entries: LeaderboardEntry[]): boolean {
  if (entries.length < 10) return score > 0;
  const lowest = entries[entries.length - 1]?.score ?? 0;
  return score > lowest;
}

export function recordLeaderboardScore(
  entries: LeaderboardEntry[],
  initials: string,
  score: number,
  opponent: string,
  nowIso = new Date().toISOString(),
): LeaderboardEntry[] {
  const safe: LeaderboardEntry = {
    initials: sanitizeInitials(initials),
    score: Math.round(score),
    opponent: String(opponent).slice(0, 12),
    timestamp: nowIso,
  };
  return [...entries, safe]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

export function loadLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((row): row is LeaderboardEntry =>
        Boolean(row) &&
        typeof row === 'object' &&
        typeof row.initials === 'string' &&
        typeof row.score === 'number' &&
        Number.isFinite(row.score) &&
        typeof row.opponent === 'string' &&
        typeof row.timestamp === 'string',
      )
      .map((row) => ({ ...row, initials: sanitizeInitials(row.initials) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
  } catch {
    return [];
  }
}

export function saveLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 10)));
  } catch {
    // Ignore restricted/full localStorage cleanly
  }
}

export function isValidGhostRecording(raw: unknown): raw is GhostRecording {
  if (!raw || typeof raw !== 'object') return false;
  const g = raw as Record<string, unknown>;
  if (typeof g.seed !== 'number' || !Number.isFinite(g.seed)) return false;
  if (typeof g.initials !== 'string') return false;
  if (typeof g.score !== 'number' || !Number.isFinite(g.score)) return false;
  if (typeof g.totalTicks !== 'number' || !Number.isFinite(g.totalTicks)) return false;
  if (!Array.isArray(g.transitions)) return false;
  return g.transitions.every(
    (item) =>
      Array.isArray(item) &&
      item.length === 2 &&
      typeof item[0] === 'number' &&
      Number.isFinite(item[0]) &&
      (item[1] === 0 || item[1] === 1),
  );
}

export function loadBestGhost(): GhostRecording | null {
  try {
    const raw = globalThis.localStorage?.getItem(GHOST_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!isValidGhostRecording(parsed)) return null;
    return {
      ...parsed,
      initials: sanitizeInitials(parsed.initials),
    };
  } catch {
    return null;
  }
}

export function saveBestGhost(ghost: GhostRecording): void {
  try {
    globalThis.localStorage?.setItem(GHOST_STORAGE_KEY, JSON.stringify(ghost));
  } catch {
    // Ignore restricted/full localStorage cleanly
  }
}

export function shouldTriggerIdleReset({
  nowMs,
  lastInputMs,
  anyKeyHeld,
  attractMode,
  timeoutMs = IDLE_RESET_MS,
}: {
  nowMs: number;
  lastInputMs: number;
  anyKeyHeld: boolean;
  attractMode: boolean;
  timeoutMs?: number;
}): boolean {
  if (attractMode || anyKeyHeld) return false;
  return nowMs - lastInputMs >= timeoutMs;
}

export type BoothRank = 'S' | 'A' | 'B' | 'C';

export interface BoothGrade {
  rank: BoothRank;
  title: string;
  subtitle: string;
  accent: string;
  badgeBg: string;
}

export interface GradeInput {
  score: number;
  deliveries: number;
  perfectLandings: number;
  walkouts: number;
  won: boolean;
  mode: 'solo-bot' | 'duo' | 'solo-ghost' | 'classic';
  sunrise?: boolean;
}

export function computeBoothGrade(input: GradeInput): BoothGrade {
  if (input.mode === 'classic') {
    if (input.sunrise) {
      return { rank: 'S', title: 'SUNRISE LEGEND', subtitle: '6 AM Opening Night Cleared!', accent: '#f2c94c', badgeBg: '#422006' };
    }
    if (input.score >= 8000) {
      return { rank: 'A', title: 'NIGHT CAPTAIN', subtitle: 'Master of the Late Shift', accent: '#7dd3fc', badgeBg: '#0c4a6e' };
    }
    if (input.score >= 3500) {
      return { rank: 'B', title: 'STEADY BELLHOP', subtitle: 'Smooth Stops All Night', accent: '#86efac', badgeBg: '#14532d' };
    }
    return { rank: 'C', title: 'OPENING SHIFT', subtitle: 'Warm Up Those Cables!', accent: '#e2e8f0', badgeBg: '#1e293b' };
  }

  if (input.score >= 12000 || (input.won && input.score >= 9000 && input.perfectLandings >= 6)) {
    return { rank: 'S', title: 'SKY TOWER MVP', subtitle: 'Crowd-Stopping Precision!', accent: '#f2c94c', badgeBg: '#422006' };
  }
  if (input.score >= 7000 || (input.won && input.score >= 4500)) {
    return { rank: 'A', title: 'ACE BELLHOP', subtitle: 'Broadcast-Ready Hoist Control', accent: '#7dd3fc', badgeBg: '#0c4a6e' };
  }
  if (input.score >= 3000 || input.deliveries >= 4) {
    return { rank: 'B', title: 'PRO PORTER', subtitle: 'Solid 60s Booth Run', accent: '#86efac', badgeBg: '#14532d' };
  }
  return { rank: 'C', title: 'ROOKIE SHIFT', subtitle: 'Hit Gold Bands for Combos!', accent: '#e2e8f0', badgeBg: '#1e293b' };
}
