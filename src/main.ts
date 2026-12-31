// Browser entrypoint for GRAND BELLHOP: SKY TOWER (16:9 Twin-Shaft Booth Edition).
// Connects pure TS simulation (booth-match.ts) to instanced pixel renderers, procedural audio,
// multi-touch/keyboard booth controls, offline PWA SW, and PNG trophy card export.

import { BOOTH_BLITZ_SECONDS, FINAL_RUSH_AT, floorY, type ThemeId } from './sim/bellhop-engine.ts';
import { AI_TIER_LABEL, type AiTier } from './sim/bellhop-ai.ts';
import {
  createBoothMatch,
  extractGhostRecording,
  FIXED_DT,
  generateStarterGhost,
  stepBoothMatch,
  type BoothMatch,
  type BoothMode,
  type GhostRecording,
} from './sim/booth-match.ts';
import {
  BOOTH_STREAK_CAP,
  IDLE_RESET_MS,
  computeBoothGrade,
  isBlockedInitials,
  isTopTenScore,
  loadBestGhost,
  loadLeaderboard,
  recordLeaderboardScore,
  sanitizeInitials,
  saveBestGhost,
  saveLeaderboard,
  shouldTriggerIdleReset,
  VERDICT_IDLE_RESET_MS,
  type BoothGrade,
  type LeaderboardEntry,
} from './booth/booth-ops.ts';
import { createShaftRenderer } from './render/shaft-renderer.ts';
import { createSoundEngine } from './audio/sound.ts';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node as T;
}

const canvasLeft = el<HTMLCanvasElement>('canvas-left');
const canvasRight = el<HTMLCanvasElement>('canvas-right');
const ctxLeft = canvasLeft.getContext('2d');
const ctxRight = canvasRight.getContext('2d');

const rightCol = el<HTMLElement>('col-right');
const boothStage = el<HTMLElement>('booth-stage');
const btnModeBot = el<HTMLButtonElement>('mode-bot');
const btnModeDuo = el<HTMLButtonElement>('mode-duo');
const btnModeGhost = el<HTMLButtonElement>('mode-ghost');
const btnModeClassic = el<HTMLButtonElement>('mode-classic');
const btnRival = el<HTMLButtonElement>('btn-rival');
const btnTheme = el<HTMLButtonElement>('btn-theme');
const btnSound = el<HTMLButtonElement>('btn-sound');
const btnPlay = el<HTMLButtonElement>('btn-play');
const btnAttractPlay = el<HTMLButtonElement>('btn-attract-play');
const badgeOffline = el<HTMLElement>('badge-offline');
const attractBar = el<HTMLElement>('attract-bar');

const p1Pad = el<HTMLButtonElement>('pad-p1');
const p2Pad = el<HTMLButtonElement>('pad-p2');
const p2Label = el<HTMLElement>('label-p2');
const labelLeftTitle = el<HTMLElement>('role-left-title');
const labelRightTitle = el<HTMLElement>('role-right-title');

const clockReadout = el<HTMLElement>('clock-readout');
const phaseBadge = el<HTMLElement>('phase-badge');
const tugLeftFill = el<HTMLElement>('tug-left-fill');
const tugRightFill = el<HTMLElement>('tug-right-fill');
const tugLeftLabel = el<HTMLElement>('tug-left-label');
const tugRightLabel = el<HTMLElement>('tug-right-label');
const tugDelta = el<HTMLElement>('tug-delta');
const statsLeftTitle = el<HTMLElement>('stats-left-title');
const statsRightTitle = el<HTMLElement>('stats-right-title');
const statVipL = el<HTMLElement>('stat-vip-l');
const statVipR = el<HTMLElement>('stat-vip-r');
const statPerfL = el<HTMLElement>('stat-perf-l');
const statPerfR = el<HTMLElement>('stat-perf-r');
const statComboL = el<HTMLElement>('stat-combo-l');
const statComboR = el<HTMLElement>('stat-combo-r');
const statMissL = el<HTMLElement>('stat-miss-l');
const statMissR = el<HTMLElement>('stat-miss-r');
const classicNote = el<HTMLElement>('classic-note');
const duelPanel = el<HTMLElement>('duel-panel');
const leaderboardList = el<HTMLOListElement>('leaderboard-list');
const ghostChip = el<HTMLElement>('ghost-chip');
const streakChip = el<HTMLElement>('streak-chip');

const verdictOverlay = el<HTMLElement>('verdict-overlay');
const verdictGradeBadge = el<HTMLElement>('verdict-grade-badge');
const verdictCeremony = el<HTMLCanvasElement>('verdict-ceremony');
const verdictHeadline = el<HTMLElement>('verdict-headline');
const verdictSub = el<HTMLElement>('verdict-sub');
const verdictStats = el<HTMLElement>('verdict-stats');
const verdictStreak = el<HTMLElement>('verdict-streak');
const initialsBlock = el<HTMLElement>('initials-block');
const initialsInput = el<HTMLInputElement>('initials-input');
const initialsHint = el<HTMLElement>('initials-hint');
const btnSaveScore = el<HTMLButtonElement>('btn-save-score');
const btnDownloadCard = el<HTMLButtonElement>('btn-download-card');
const btnRematch = el<HTMLButtonElement>('btn-rematch');
const btnToAttract = el<HTMLElement>('btn-to-attract');

const sound = createSoundEngine();
const leftRenderer = createShaftRenderer({ theme: 'sky', roleLabel: 'P1', accentColor: '#38bdf8' });
const rightRenderer = createShaftRenderer({ theme: 'sky', roleLabel: 'BOT', accentColor: '#f2c94c' });

let mode: BoothMode = 'solo-bot';
let rivalTier: AiTier = 'ace';
let theme: ThemeId = 'sky';
let attractMode = true;
let streak = 0;
let matchSeedCounter = 20270112;
let lastInputMs = Date.now();
let scoreSavedThisMatch = false;
let lastGhostBeat = false;
let lastGrade: BoothGrade | null = null;
let pendingReload = false;

let leaderboard: LeaderboardEntry[] = loadLeaderboard();
let bestGhost: GhostRecording = loadBestGhost() ?? generateStarterGhost(20270112, 'sky', 'ace', 'SKY');

let match: BoothMatch = createBoothMatch({
  mode: 'solo-bot',
  seed: matchSeedCounter,
  rivalTier,
  theme,
  attract: true,
  bestScore: leaderboard[0]?.score ?? 0,
});

// Active input state (keyboard + independent multi-touch pointers)
let keyLeftHeld = false;
let keyRightHeld = false;
let leftPointerId: number | null = null;
let rightPointerId: number | null = null;

function leftDown(): boolean {
  return keyLeftHeld || leftPointerId !== null;
}

function rightDown(): boolean {
  return keyRightHeld || rightPointerId !== null;
}

function anyHeld(): boolean {
  return leftDown() || rightDown();
}

function markInput(): void {
  lastInputMs = Date.now();
}

function clearInputs(): void {
  keyLeftHeld = false;
  keyRightHeld = false;
  leftPointerId = null;
  rightPointerId = null;
  p1Pad.classList.remove('active');
  p2Pad.classList.remove('active');
}

function rivalDisplayLabel(): string {
  if (match.attract) return 'BOT · ACE';
  if (mode === 'duo') return 'P2 · CLOUD';
  if (mode === 'solo-ghost') return `#1 ${bestGhost.initials}`;
  return `BOT · ${rivalTier.toUpperCase()}`;
}

function rivalShortRole(): string {
  if (match.attract) return 'AI-2';
  if (mode === 'duo') return 'P2';
  if (mode === 'solo-ghost') return 'GHOST';
  return 'BOT';
}

function renderLeaderboard(): void {
  leaderboardList.replaceChildren();
  const rows = leaderboard.slice(0, 5);
  if (!rows.length) {
    const li = document.createElement('li');
    li.className = 'lb-empty';
    li.textContent = 'No scores yet — claim #1!';
    leaderboardList.appendChild(li);
    return;
  }
  rows.forEach((row, idx) => {
    const li = document.createElement('li');
    const rank = document.createElement('span');
    rank.className = 'lb-rank';
    rank.textContent = `#${idx + 1}`;
    const name = document.createElement('span');
    name.className = 'lb-name';
    name.textContent = row.initials;
    const opp = document.createElement('span');
    opp.className = 'lb-opp';
    opp.textContent = row.opponent;
    const pts = document.createElement('span');
    pts.className = 'lb-score';
    pts.textContent = `$${row.score}`;
    li.append(rank, name, opp, pts);
    leaderboardList.appendChild(li);
  });
}

function syncHeaderUi(): void {
  document.documentElement.dataset.theme = theme;
  btnModeBot.setAttribute('aria-pressed', String(mode === 'solo-bot'));
  btnModeDuo.setAttribute('aria-pressed', String(mode === 'duo'));
  btnModeGhost.setAttribute('aria-pressed', String(mode === 'solo-ghost'));
  btnModeClassic.setAttribute('aria-pressed', String(mode === 'classic'));

  btnRival.hidden = mode !== 'solo-bot';
  btnRival.textContent = `Rival: ${AI_TIER_LABEL[rivalTier]}`;
  btnTheme.textContent = theme === 'sky' ? 'Theme: Sky Tower' : 'Theme: 1968 Hotel';
  btnSound.textContent = sound.isMuted() ? 'Sound: Off' : 'Sound: On';
  btnPlay.textContent = attractMode ? 'Play Now' : 'Restart';

  attractBar.hidden = !attractMode;
  ghostChip.textContent = `#1 Ghost: ${bestGhost.initials} ($${bestGhost.score})`;
  streakChip.hidden = streak <= 0;
  streakChip.textContent = `Streak: ${streak}`;

  const isClassic = mode === 'classic' && !attractMode;
  boothStage.classList.toggle('classic-layout', isClassic);
  rightCol.hidden = isClassic;
  duelPanel.hidden = isClassic;
  classicNote.hidden = !isClassic;

  const isDuoLive = mode === 'duo' && !attractMode;
  p2Pad.disabled = !isDuoLive;
  p2Pad.classList.toggle('bot-dimmed', !isDuoLive);
  p2Label.textContent = isDuoLive
    ? 'P2 · HOLD [ENTER / L]'
    : mode === 'solo-ghost'
      ? `#1 GHOST · ${bestGhost.initials} ($${bestGhost.score})`
      : `BOT · ${AI_TIER_LABEL[rivalTier]}`;

  labelLeftTitle.textContent = attractMode ? 'ATTRACT AI-1' : 'P1 · SKY';
  labelRightTitle.textContent = rivalDisplayLabel();
  statsLeftTitle.textContent = attractMode ? 'AI-1' : 'P1';
  statsRightTitle.textContent = rivalShortRole();
}

function nextSeed(): number {
  matchSeedCounter = (matchSeedCounter + 7919) >>> 0;
  return matchSeedCounter;
}

function startMatch(nextMode: BoothMode = mode, keepAttract = false): void {
  mode = nextMode;
  attractMode = keepAttract;
  clearInputs();
  verdictOverlay.hidden = true;
  scoreSavedThisMatch = false;
  lastGhostBeat = false;
  leftRenderer.resetFx();
  rightRenderer.resetFx();
  leftRenderer.setTheme(theme);
  rightRenderer.setTheme(theme);

  match = createBoothMatch({
    mode,
    seed: mode === 'solo-ghost' ? bestGhost.seed : nextSeed(),
    rivalTier,
    ghost: mode === 'solo-ghost' ? bestGhost : null,
    theme,
    attract: attractMode,
    bestScore: leaderboard[0]?.score ?? 0,
  });

  sound.setRushMode(false);
  sound.setActive(!attractMode);
  markInput();
  syncHeaderUi();
  renderLeaderboard();
}

function enterAttractMode(): void {
  if (pendingReload) {
    window.location.reload();
    return;
  }
  streak = 0;
  mode = 'solo-bot';
  startMatch('solo-bot', true);
}

function drawVerdictCeremony(grade: BoothGrade, sunrise: boolean): void {
  const cx = verdictCeremony.getContext('2d');
  if (!cx) return;
  const LW = 180;
  const LH = 48;
  const off = document.createElement('canvas');
  off.width = LW;
  off.height = LH;
  const g = off.getContext('2d');
  if (!g) return;

  const sky = theme === 'sky';
  // 3-band backdrop gradient
  const bands = sunrise
    ? ['#3b1d36', '#b8562e', '#f2a65a']
    : sky
      ? ['#061529', '#0b2545', '#0284c7']
      : ['#2b1815', '#4a1018', '#7c1d26'];
  g.fillStyle = bands[0];
  g.fillRect(0, 0, LW, 18);
  g.fillStyle = bands[1];
  g.fillRect(0, 18, LW, 15);
  g.fillStyle = bands[2];
  g.fillRect(0, 33, LW, 15);

  // Mini skyline silhouette
  const cityCol = sunrise ? '#5a2d3a' : sky ? '#040d1a' : '#1e0f0d';
  const towers: Array<[number, number, number]> = [
    [4, 28, 10], [16, 22, 8], [26, 30, 11], [40, 24, 9], [52, 27, 10],
    [66, 20, 8], [76, 31, 10], [90, 25, 11],
  ];
  g.fillStyle = cityCol;
  for (const [tx, ty, tw] of towers) {
    g.fillRect(tx, ty, tw, LH - ty);
  }
  // Warm window lights
  g.fillStyle = '#f2c94c';
  for (const [tx, ty, tw] of towers) {
    if (tw >= 9) g.fillRect(tx + 2, ty + 3, 2, 2);
    g.fillRect(tx + 5, ty + 6, 1, 2);
  }

  // Sun glow for sunrise / S rank
  if (sunrise || grade.rank === 'S') {
    g.fillStyle = sunrise ? '#fde68a' : 'rgba(242, 201, 76, 0.35)';
    g.fillRect(58, sunrise ? 10 : 8, 12, 12);
    g.fillStyle = '#f2c94c';
    g.fillRect(60, sunrise ? 12 : 10, 8, 8);
  }

  // Sparkles/confetti scaled by rank
  const sparkCount = grade.rank === 'S' ? 18 : grade.rank === 'A' ? 12 : grade.rank === 'B' ? 6 : 3;
  const sparkPalette = ['#f2c94c', '#38bdf8', '#fde68a', '#4ade80', '#ffffff'];
  for (let i = 0; i < sparkCount; i++) {
    const sx = (i * 19 + 7) % 102;
    const sy = (i * 11 + 4) % 24;
    g.fillStyle = sparkPalette[i % sparkPalette.length];
    g.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
  }

  // Golden podium & floor strip
  g.fillStyle = '#0f172a';
  g.fillRect(0, 42, LW, 6);
  g.fillStyle = '#b88218';
  g.fillRect(20, 35, 36, 9);
  g.fillStyle = '#f2c94c';
  g.fillRect(19, 34, 38, 2);
  g.fillStyle = '#7c1d26';
  g.fillRect(22, 37, 32, 5);
  g.fillStyle = '#fbf4e4';
  g.fillRect(36, 38, 4, 3);

  // Crisp pixel bellhop on podium
  const bx = 30;
  const by = 18;
  // Pillbox cap
  g.fillStyle = '#0f172a';
  g.fillRect(bx + 2, by, 7, 3);
  g.fillStyle = sky ? '#0b2545' : '#7c1d26';
  g.fillRect(bx + 3, by + 1, 5, 2);
  g.fillStyle = '#f2c94c';
  g.fillRect(bx + 3, by + 3, 5, 1);
  // Head
  g.fillStyle = '#f3c9a0';
  g.fillRect(bx + 3, by + 4, 5, 4);
  g.fillStyle = '#0f172a';
  g.fillRect(bx + 4, by + 5, 1, 1);
  g.fillRect(bx + 6, by + 5, 1, 1);
  // Uniform coat
  g.fillStyle = sky ? '#0b2545' : '#7c1d26';
  g.fillRect(bx + 2, by + 8, 7, 6);
  g.fillStyle = '#f2c94c';
  g.fillRect(bx + 5, by + 8, 1, 6);
  // Pants & boots
  g.fillStyle = '#0f172a';
  g.fillRect(bx + 3, by + 14, 2, 3);
  g.fillRect(bx + 6, by + 14, 2, 3);

  // Trophy (S/A) or brass bell (B/C) raised by bellhop
  g.fillStyle = '#f3c9a0';
  g.fillRect(bx + 9, by + 7, 2, 3);
  if (grade.rank === 'S' || grade.rank === 'A') {
    g.fillStyle = '#f2c94c';
    g.fillRect(bx + 10, by + 1, 7, 4);
    g.fillRect(bx + 11, by + 5, 5, 2);
    g.fillRect(bx + 13, by + 7, 1, 2);
    g.fillRect(bx + 11, by + 9, 5, 1);
    g.fillStyle = '#ffffff';
    g.fillRect(bx + 11, by + 2, 1, 2);
  } else {
    g.fillStyle = '#d99b26';
    g.fillRect(bx + 11, by + 5, 5, 3);
    g.fillStyle = '#f2c94c';
    g.fillRect(bx + 10, by + 8, 7, 1);
    g.fillRect(bx + 13, by + 4, 1, 1);
  }

  // Right-side bold rank crest box
  const rx = 86;
  const ry = 5;
  const rw = 89;
  const rh = 36;
  g.fillStyle = grade.accent;
  g.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  g.fillStyle = grade.badgeBg;
  g.fillRect(rx, ry, rw, rh);

  g.fillStyle = grade.accent;
  g.font = 'bold 10px monospace';
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.fillText(`RANK ${grade.rank}`, rx + rw / 2, ry + 3);

  g.fillStyle = '#fbf4e4';
  g.font = 'bold 7px sans-serif';
  g.fillText(grade.title, rx + rw / 2, ry + 15);

  g.fillStyle = '#cbd5e1';
  g.font = '6px sans-serif';
  const shortSub = grade.subtitle.length > 23 ? grade.subtitle.slice(0, 22) + '.' : grade.subtitle;
  g.fillText(shortSub, rx + rw / 2, ry + 26);

  cx.imageSmoothingEnabled = false;
  cx.clearRect(0, 0, verdictCeremony.width, verdictCeremony.height);
  cx.drawImage(off, 0, 0, LW, LH, 0, 0, verdictCeremony.width, verdictCeremony.height);
}

function showVerdict(): void {
  clearInputs();
  sound.setActive(false);

  const l = match.left;
  const r = match.right;
  const isClassic = match.mode === 'classic';
  lastGhostBeat = false;

  if (isClassic) {
    verdictHeadline.textContent = l.sunrise ? 'SUNRISE REACHED!' : 'SHIFT COMPLETE';
    verdictSub.textContent = `Classic 1968 Shift · $${l.score} Earned`;
    verdictStats.textContent = `${l.deliveries} VIPs · ${l.perfectLandings} Perfect · ${l.bestCombo}x Streak · ${l.raves} Raves`;
  } else {
    const oppName = match.mode === 'duo' ? 'P2' : match.mode === 'solo-ghost' ? `${bestGhost.initials} GHOST` : 'BOT';
    if (match.winner === 'p1') {
      verdictHeadline.textContent = match.mode === 'solo-ghost' ? 'NEW #1 GHOST!' : 'P1 WINS!';
      streak += 1;
      if (match.mode === 'solo-ghost' || l.score > bestGhost.score) {
        lastGhostBeat = true;
      }
    } else if (match.winner === 'p2') {
      verdictHeadline.textContent = `${oppName} WINS!`;
      streak = 0;
    } else {
      verdictHeadline.textContent = 'DRAW!';
      streak = 0;
    }
    verdictSub.textContent = `P1 $${l.score} vs ${oppName} $${r.score}`;
    verdictStats.textContent = `P1: ${l.deliveries} VIP · ${l.perfectLandings} Perf · ${l.walkouts} Miss  |  ${oppName}: ${r.deliveries} VIP · ${r.perfectLandings} Perf · ${r.walkouts} Miss`;
  }

  const gradeTarget = !isClassic && match.mode === 'duo' && match.winner === 'p2' ? r : l;
  lastGrade = computeBoothGrade({
    score: gradeTarget.score,
    deliveries: gradeTarget.deliveries,
    perfectLandings: gradeTarget.perfectLandings,
    walkouts: gradeTarget.walkouts,
    won: isClassic ? Boolean(l.sunrise) : match.winner === 'p1' || (match.mode === 'duo' && match.winner === 'p2'),
    mode: match.mode,
    sunrise: Boolean(l.sunrise),
  });
  verdictGradeBadge.textContent = `RANK ${lastGrade.rank} · ${lastGrade.title}`;
  verdictGradeBadge.style.color = lastGrade.accent;
  verdictGradeBadge.style.borderColor = lastGrade.accent;
  verdictGradeBadge.style.background = lastGrade.badgeBg;
  drawVerdictCeremony(lastGrade, Boolean(isClassic && l.sunrise));

  verdictStreak.hidden = streak < BOOTH_STREAK_CAP;
  const topScore = Math.max(l.score, match.mode === 'duo' ? r.score : 0);
  const qualifies = isTopTenScore(topScore, leaderboard) || lastGhostBeat;
  initialsBlock.hidden = !qualifies;
  btnSaveScore.disabled = false;
  initialsHint.textContent = qualifies ? '3 chars (profanity-filtered for booth screen)' : '';
  verdictOverlay.hidden = false;
  markInput();
  syncHeaderUi();
}

function saveVerdictScore(): void {
  markInput();
  if (scoreSavedThisMatch) return;
  const raw = initialsInput.value;
  if (isBlockedInitials(raw)) {
    initialsHint.textContent = 'Blocked initials replaced with SKY.';
  }
  const initials = sanitizeInitials(raw);
  initialsInput.value = initials;

  const isP2Win = match.mode === 'duo' && match.winner === 'p2';
  const winningScore = isP2Win ? match.right.score : match.left.score;
  const oppLabel = match.mode === 'classic' ? 'CLASSIC' : match.mode === 'duo' ? (isP2Win ? 'vs P1' : 'vs P2') : match.mode === 'solo-ghost' ? 'vs GHOST' : rivalTier.toUpperCase();

  leaderboard = recordLeaderboardScore(leaderboard, initials, winningScore, oppLabel);
  saveLeaderboard(leaderboard);

  // Save new #1 Ghost whenever a human P1 run beats the current #1 Ghost score
  if (match.mode !== 'classic' && !isP2Win && match.left.score > bestGhost.score) {
    bestGhost = extractGhostRecording(match, initials);
    saveBestGhost(bestGhost);
  }

  scoreSavedThisMatch = true;
  btnSaveScore.disabled = true;
  initialsHint.textContent = `Saved ${initials} ($${winningScore}) to booth board!`;
  renderLeaderboard();
  syncHeaderUi();
}

function downloadVerdictCard(): void {
  markInput();
  const c = document.createElement('canvas');
  c.width = 960;
  c.height = 540;
  const cx = c.getContext('2d');
  if (!cx) return;

  const sky = theme === 'sky';
  cx.fillStyle = sky ? '#061529' : '#2b1815';
  cx.fillRect(0, 0, c.width, c.height);

  cx.strokeStyle = '#f2c94c';
  cx.lineWidth = 8;
  cx.strokeRect(20, 20, c.width - 40, c.height - 40);

  cx.fillStyle = sky ? '#00aeef' : '#f2c94c';
  cx.font = 'bold 28px monospace';
  cx.textAlign = 'center';
  cx.fillText('GRAND BELLHOP: SKY TOWER · BOOTH VERDICT', c.width / 2, 74);

  if (lastGrade) {
    const ribbonW = 480;
    const ribbonX = (c.width - ribbonW) / 2;
    cx.fillStyle = lastGrade.badgeBg;
    cx.fillRect(ribbonX, 94, ribbonW, 44);
    cx.strokeStyle = lastGrade.accent;
    cx.lineWidth = 3;
    cx.strokeRect(ribbonX, 94, ribbonW, 44);
    cx.fillStyle = lastGrade.accent;
    cx.font = 'bold 26px monospace';
    cx.fillText(`RANK ${lastGrade.rank} — ${lastGrade.title}`, c.width / 2, 125);
  }

  cx.imageSmoothingEnabled = false;
  cx.drawImage(verdictCeremony, (c.width - 540) / 2, 152, 540, 144);
  cx.imageSmoothingEnabled = true;

  cx.fillStyle = '#fbf4e4';
  cx.font = 'bold 56px sans-serif';
  cx.fillText(verdictHeadline.textContent || 'MATCH COMPLETE', c.width / 2, 352);

  cx.fillStyle = '#f2c94c';
  cx.font = 'bold 30px monospace';
  cx.fillText(verdictSub.textContent || '', c.width / 2, 398);

  cx.fillStyle = '#cbd5e1';
  cx.font = '20px monospace';
  cx.fillText(verdictStats.textContent || '', c.width / 2, 434);

  if (streak >= BOOTH_STREAK_CAP) {
    cx.fillStyle = '#ef4444';
    cx.font = 'bold 22px monospace';
    cx.fillText('3-WIN STREAK — ROTATE BOOTH LINE', c.width / 2, 468);
  }

  cx.fillStyle = '#94a3b8';
  cx.font = '18px sans-serif';
  cx.fillText('Original characters · Not endorsed by Riot Games', c.width / 2, 504);

  const a = document.createElement('a');
  a.href = c.toDataURL('image/png');
  a.download = `grand-bellhop-${Date.now()}.png`;
  a.click();
}

function updateHudReadouts(): void {
  const l = match.left;
  const r = match.right;
  const rem = Math.max(0, BOOTH_BLITZ_SECONDS - l.elapsed);
  clockReadout.textContent = `${rem.toFixed(1)}s`;
  const isRushNow = l.elapsed >= FINAL_RUSH_AT && match.mode !== 'classic';
  phaseBadge.textContent = match.attract
    ? 'LIVE ATTRACT DEMO'
    : isRushNow
      ? 'FINAL RUSH · 2× TIPS!'
      : 'SYNCED MANIFEST · 60S';
  phaseBadge.classList.toggle('rush', isRushNow && !match.attract);

  const total = Math.max(1, l.score + r.score);
  const leftPct = l.score === 0 && r.score === 0 ? 50 : Math.round((l.score / total) * 100);
  tugLeftFill.style.width = `${leftPct}%`;
  tugRightFill.style.width = `${100 - leftPct}%`;
  tugLeftLabel.textContent = `$${l.score}`;
  tugRightLabel.textContent = `$${r.score}`;

  const diff = l.score - r.score;
  if (diff === 0) tugDelta.textContent = 'TIED';
  else if (diff > 0) tugDelta.textContent = `${match.attract ? 'AI-1' : 'P1'} +$${diff}`;
  else tugDelta.textContent = `${rivalShortRole()} +$${Math.abs(diff)}`;

  statVipL.textContent = String(l.deliveries);
  statVipR.textContent = String(r.deliveries);
  statPerfL.textContent = String(l.perfectLandings);
  statPerfR.textContent = String(r.perfectLandings);
  statComboL.textContent = `${l.bestCombo}x`;
  statComboR.textContent = `${r.bestCombo}x`;
  statMissL.textContent = String(l.walkouts);
  statMissR.textContent = String(r.walkouts);
}

// ---------- Wire Controls ----------
btnModeBot.addEventListener('click', () => {
  sound.unlock();
  startMatch('solo-bot', false);
});
btnModeDuo.addEventListener('click', () => {
  sound.unlock();
  startMatch('duo', false);
});
btnModeGhost.addEventListener('click', () => {
  sound.unlock();
  startMatch('solo-ghost', false);
});
btnModeClassic.addEventListener('click', () => {
  sound.unlock();
  startMatch('classic', false);
});
btnRival.addEventListener('click', () => {
  sound.unlock();
  const order: AiTier[] = ['rookie', 'ace', 'master'];
  rivalTier = order[(order.indexOf(rivalTier) + 1) % order.length];
  startMatch('solo-bot', false);
});
btnTheme.addEventListener('click', () => {
  sound.unlock();
  theme = theme === 'sky' ? 'hotel' : 'sky';
  leftRenderer.setTheme(theme);
  rightRenderer.setTheme(theme);
  match.left.theme = theme;
  match.right.theme = theme;
  markInput();
  syncHeaderUi();
});
btnSound.addEventListener('click', () => {
  sound.toggleMute();
  if (!sound.isMuted() && !attractMode) sound.setActive(true);
  markInput();
  syncHeaderUi();
});
btnPlay.addEventListener('click', () => {
  sound.unlock();
  startMatch(mode, false);
});
btnAttractPlay.addEventListener('click', () => {
  sound.unlock();
  startMatch(mode, false);
});
btnSaveScore.addEventListener('click', saveVerdictScore);
btnDownloadCard.addEventListener('click', downloadVerdictCard);
btnRematch.addEventListener('click', () => {
  sound.unlock();
  if (streak >= BOOTH_STREAK_CAP) streak = 0;
  startMatch(mode, false);
});
btnToAttract.addEventListener('click', () => {
  enterAttractMode();
});
initialsInput.addEventListener('input', markInput);
initialsInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  markInput();
  if (e.code === 'Enter') saveVerdictScore();
});

function bindHoldSurface(target: HTMLElement, side: 'left' | 'right'): void {
  target.addEventListener('pointerdown', (e) => {
    if (side === 'right' && (mode !== 'duo' || attractMode)) return;
    e.preventDefault();
    sound.unlock();
    markInput();
    if (attractMode) {
      startMatch(mode, false);
      return;
    }
    if (match.finished) return;
    if (side === 'left') {
      if (leftPointerId !== null) return;
      leftPointerId = e.pointerId;
      p1Pad.classList.add('active');
    } else {
      if (rightPointerId !== null) return;
      rightPointerId = e.pointerId;
      p2Pad.classList.add('active');
    }
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events
    }
  });
  const release = (e: PointerEvent) => {
    markInput();
    if (side === 'left' && leftPointerId === e.pointerId) {
      leftPointerId = null;
      p1Pad.classList.remove('active');
    } else if (side === 'right' && rightPointerId === e.pointerId) {
      rightPointerId = null;
      p2Pad.classList.remove('active');
    }
  };
  target.addEventListener('pointerup', release);
  target.addEventListener('pointercancel', release);
}

bindHoldSurface(canvasLeft, 'left');
bindHoldSurface(p1Pad, 'left');
bindHoldSurface(canvasRight, 'right');
bindHoldSurface(p2Pad, 'right');

window.addEventListener('keydown', (e) => {
  if (e.code === 'MetaLeft' || e.code === 'MetaRight') {
    clearInputs();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (document.activeElement === initialsInput) return;

  const isP1Key = e.code === 'Space' || e.code === 'KeyA' || e.code === 'ArrowUp';
  const isP2Key = e.code === 'Enter' || e.code === 'KeyL';

  if (e.code === 'KeyM' && !e.repeat) {
    sound.toggleMute();
    syncHeaderUi();
    return;
  }

  if (isP1Key || isP2Key) {
    e.preventDefault();
    markInput();
    sound.unlock();
    if (attractMode) {
      if (!e.repeat) startMatch(mode, false);
      return;
    }
    if (!verdictOverlay.hidden) {
      if (isP1Key && !e.repeat) {
        if (streak >= BOOTH_STREAK_CAP) streak = 0;
        startMatch(mode, false);
      }
      return;
    }
    if (e.repeat) return;
    if (isP1Key) {
      keyLeftHeld = true;
      p1Pad.classList.add('active');
    } else if (mode === 'duo' && isP2Key) {
      keyRightHeld = true;
      p2Pad.classList.add('active');
    }
  }
});

window.addEventListener('keyup', (e) => {
  markInput();
  if (e.code === 'Space' || e.code === 'KeyA' || e.code === 'ArrowUp') {
    keyLeftHeld = false;
    p1Pad.classList.remove('active');
  }
  if (e.code === 'Enter' || e.code === 'KeyL') {
    keyRightHeld = false;
    p2Pad.classList.remove('active');
  }
});

window.addEventListener('blur', clearInputs);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearInputs();
});

// ---------- Service Worker (Attract-gated update reload) ----------
if ('serviceWorker' in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => {
      badgeOffline.textContent = 'OFFLINE READY';
      badgeOffline.classList.add('ready');
    })
    .catch(() => {
      badgeOffline.textContent = 'ONLINE MODE';
    });

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || refreshing) return;
    if (attractMode) {
      refreshing = true;
      window.location.reload();
    } else {
      pendingReload = true;
    }
  });
}

// ---------- Fixed 60 Hz Simulation + Render Loop ----------
let accumulator = 0;
let lastFrameMs = performance.now();

function tick(nowMs: number): void {
  const frameDt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1000));
  lastFrameMs = nowMs;
  accumulator += frameDt;

  while (accumulator >= FIXED_DT) {
    accumulator -= FIXED_DT;
    const res = stepBoothMatch(match, leftDown(), rightDown());
    if (!attractMode) {
      sound.handleEvents(res.leftEvents, false);
      sound.handleEvents(res.rightEvents, true);
      sound.setRushMode(match.left.elapsed >= FINAL_RUSH_AT && match.mode !== 'classic');
    }
    if (res.finishedNow) {
      if (attractMode) {
        startMatch('solo-bot', true);
      } else {
        showVerdict();
      }
      break;
    }
  }

  // Idle auto-reset guards (never fire while any key or pointer is held)
  if (!attractMode) {
    const now = Date.now();
    const timeout = verdictOverlay.hidden ? IDLE_RESET_MS : VERDICT_IDLE_RESET_MS;
    if (shouldTriggerIdleReset({ nowMs: now, lastInputMs, anyKeyHeld: anyHeld(), attractMode, timeoutMs: timeout })) {
      enterAttractMode();
    }
  }

  if (ctxLeft) {
    leftRenderer.render(ctxLeft, match.left, {
      muted: sound.isMuted(),
      roleLabel: attractMode ? 'AI-1' : 'P1',
      accentColor: '#38bdf8',
      ghostMode: false,
    });
  }
  if (ctxRight && !rightCol.hidden) {
    rightRenderer.render(ctxRight, match.right, {
      muted: sound.isMuted(),
      roleLabel: rivalShortRole(),
      accentColor: mode === 'duo' ? '#4ade80' : '#f2c94c',
      ghostMode: mode === 'solo-ghost' && !attractMode,
    });
  }

  updateHudReadouts();
  requestAnimationFrame(tick);
}

// Read-only test hook for Playwright verification
(window as unknown as { __BELLHOP__?: unknown }).__BELLHOP__ = {
  getState: () => ({
    mode,
    theme,
    attractMode,
    finished: match.finished,
    winner: match.winner,
    tick: match.tick,
    remainingSec: Math.max(0, BOOTH_BLITZ_SECONDS - match.left.elapsed),
    floorYs: [1, 2, 3, 4, 5].map((f) => floorY(f)),
    verdictVisible: !verdictOverlay.hidden,
    lastGrade,
    left: {
      score: match.left.score,
      y: match.left.cab.y,
      vy: match.left.cab.vy,
      jammed: match.left.cab.jammed,
      deliveries: match.left.deliveries,
      perfectLandings: match.left.perfectLandings,
      walkouts: match.left.walkouts,
      holding: match.left.holding,
      waitingFloors: match.left.waiting.map((g) => g.floor),
      dropFloors: match.left.cab.passengers.map((p) => p.dest),
    },
    right: {
      score: match.right.score,
      y: match.right.cab.y,
      vy: match.right.cab.vy,
      jammed: match.right.cab.jammed,
      deliveries: match.right.deliveries,
      perfectLandings: match.right.perfectLandings,
      walkouts: match.right.walkouts,
      waitingFloors: match.right.waiting.map((g) => g.floor),
      dropFloors: match.right.cab.passengers.map((p) => p.dest),
    },
  }),
};

syncHeaderUi();
renderLeaderboard();
requestAnimationFrame(tick);
