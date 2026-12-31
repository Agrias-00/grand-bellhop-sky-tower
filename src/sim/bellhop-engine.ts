// Pure deterministic simulation engine for GRAND BELLHOP: SKY TOWER.
// Ported and extended in strict TypeScript from the Slapjam #3 prototype (2026-11-29).
// Zero DOM/Canvas/Audio imports so Node tests, ghost replays, and WebStorm V8 profiling share exact logic.

export const WIDTH = 720;
export const HEIGHT = 1280;
export const HUD_H = 96;
export const SHAFT_TOP = 96;
export const SHAFT_BOTTOM = 1056;
export const FLOOR_HEIGHT = 192;
export const FLOORS = 5;
export const CAB_H = 136;
export const CAB_W = 196;

export const PERFECT_TOLERANCE = 13; // px from floor line -> GOLDEN DING!
export const GOOD_TOLERANCE = 32;    // px outer visible landing catch band

export const HOIST_ACCEL = 1650;
export const GRAVITY_ACCEL = 1020;
export const MAX_UP_SPEED = 460;
export const MAX_DOWN_SPEED = 380;

export const SHIFT_LEN_AFTER_3 = 25;
export const EVENT_TIME = 12;

export const BOOTH_BLITZ_SECONDS = 60;
export const FINAL_RUSH_AT = 40;
export const WALKOUT_PENALTY = 150;

export const WIN_SHIFT = 11;
export const DAWN_ARM = 1.2;
export const GALA_SHIFT = 5;
export const GALA_TIME = 18;
export const STORY_PAGES = 3;
export const STORY_PAGE_TIME = 4.5;
const STORY_ARM = 0.35;

export const MISSION_FROM = 3;
export const MISSION_TIPS = 250;
export const MISSION_ORDER = ['perfect', 'deliver', 'nomiss', 'coins', 'streak'] as const;
export type MissionKind = (typeof MISSION_ORDER)[number];
const MISSION_GOAL: Record<MissionKind, number> = { perfect: 3, deliver: 3, nomiss: 1, coins: 2, streak: 3 };

export const CRITIC_FROM = 3;
export const CRITIC_TIPS = 400;
export const CRITIC_BAD = 2;
export const HEAVY_FROM = 6;
export const HEAVY_WINCH = 0.75;

export const LANE_Y = [1, 2, 3, 4].map((f) => SHAFT_BOTTOM - (f - 1) * FLOOR_HEIGHT - FLOOR_HEIGHT / 2);
export const PICKUP_LIFE = 9;
export const COIN_TIP = 60;
export const PIGEON_TIME = 2.6;
const SHAFT_X0 = 244;
const SHAFT_X1 = 476;
const ROULETTE_STEP = 0.16;
const BREAK_ARM = 0.45;
const BREAK_AUTO = 7;
const BREAK_REVEAL = 1.2;

export const POPUP_TOP = 130;
export const POPUP_GAP = 36;
export const BANNER_TIME = 3.0;
export const GAMEOVER_ARM = 0.9;
export const TUTORIAL_STEPS = ['board', 'deliver', 'bell', 'done'] as const;
export type TutorialStep = (typeof TUTORIAL_STEPS)[number];
export const TUTORIAL_OUTRO = 2.8;

export type ThemeId = 'sky' | 'hotel';
export type UpgradeId = 'gold' | 'winch' | 'cab' | 'coffee' | 'straps' | 'heart';
export type EventKind = 'rush' | 'blackout' | 'party' | 'gala';
export type GamePhase = 'title' | 'story' | 'playing' | 'break' | 'dawn' | 'gameover';

export interface UpgradeDef {
  name: [string, string];
  desc: string;
  price: number;
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  gold: { name: ['WIDE', 'GOLD'], desc: 'BANDS +30%', price: 300 },
  winch: { name: ['TURBO', 'WINCH'], desc: 'LIFT +20%', price: 250 },
  cab: { name: ['BIG', 'CAB'], desc: 'SEATS +1', price: 500 },
  coffee: { name: ['COFFEE', 'CART'], desc: 'WAIT +25%', price: 200 },
  straps: { name: ['STRONG', 'STRAPS'], desc: 'JAMS -50%', price: 200 },
  heart: { name: ['EXTRA', 'HEART'], desc: 'HEARTS +1', price: 400 },
};

const EVENT_ORDER: readonly EventKind[] = ['rush', 'blackout', 'party'];

export interface GuestArchetype {
  id: string;
  title: string;
  coat: string;
  accent: string;
  hat: 'tophat' | 'toque' | 'feather' | 'goggles' | 'fedora' | 'pillbox';
  dress?: boolean;
}

export const SKY_ARCHETYPES: readonly GuestArchetype[] = [
  { id: 'caster', title: 'Caster', coat: '#0B2545', accent: '#00AEEF', hat: 'fedora' },
  { id: 'coach', title: 'Coach', coat: '#F4F6FA', accent: '#0284C7', hat: 'goggles' },
  { id: 'superfan', title: 'Superfan', coat: '#0077B6', accent: '#F2C94C', hat: 'feather', dress: true },
  { id: 'captain', title: 'Captain', coat: '#1E3A5F', accent: '#22C55E', hat: 'tophat' },
];

export const HOTEL_ARCHETYPES: readonly GuestArchetype[] = [
  { id: 'baron', title: 'Baron', coat: '#7C1D26', accent: '#F2C94C', hat: 'tophat' },
  { id: 'chef', title: 'Chef', coat: '#F4F1EA', accent: '#D97724', hat: 'toque' },
  { id: 'diva', title: 'Diva', coat: '#1D4E5F', accent: '#E8A838', hat: 'feather', dress: true },
  { id: 'aviator', title: 'Aviator', coat: '#5D4037', accent: '#3A7D5C', hat: 'goggles' },
];

export interface FloorMeta {
  floor: number;
  name: string;
  short: string;
  wall: string;
  trim: string;
}

export const SKY_FLOOR_META: readonly FloorMeta[] = [
  { floor: 1, name: 'FAN LOBBY', short: '1F', wall: '#F2F8FD', trim: '#0B2545' },
  { floor: 2, name: 'MERCH CAFE', short: '2F', wall: '#EEF8F4', trim: '#0E7490' },
  { floor: 3, name: 'WATCH PARTY', short: '3F', wall: '#F1F5FE', trim: '#1D4ED8' },
  { floor: 4, name: 'PRO LOUNGE', short: '4F', wall: '#ECF6FA', trim: '#0369A1' },
  { floor: 5, name: 'SKY STAGE', short: '5F', wall: '#FBF5E4', trim: '#0284C7' },
];

export const HOTEL_FLOOR_META: readonly FloorMeta[] = [
  { floor: 1, name: 'LOBBY', short: '1F', wall: '#F8EFDA', trim: '#8B2635' },
  { floor: 2, name: 'PATISSERIE', short: '2F', wall: '#EBF4EC', trim: '#3A7D5C' },
  { floor: 3, name: 'JAZZ LOUNGE', short: '3F', wall: '#F7ECD9', trim: '#6B2D5C' },
  { floor: 4, name: 'AVIARY', short: '4F', wall: '#EAF3F6', trim: '#25637A' },
  { floor: 5, name: 'TERRACE', short: '5F', wall: '#FBF3DC', trim: '#B87A19' },
];

export function getFloorMeta(theme: ThemeId = 'sky'): readonly FloorMeta[] {
  return theme === 'hotel' ? HOTEL_FLOOR_META : SKY_FLOOR_META;
}

export function getGuestArchetypes(theme: ThemeId = 'sky'): readonly GuestArchetype[] {
  return theme === 'hotel' ? HOTEL_ARCHETYPES : SKY_ARCHETYPES;
}

export const FLOOR_META = SKY_FLOOR_META;

export interface Mods {
  tol: number;
  winch: number;
  cap: number;
  patience: number;
  jam: number;
}

export interface Passenger {
  id: number;
  arch: GuestArchetype;
  from: number;
  dest: number;
  critic: boolean;
  heavy: boolean;
  boardedAt: number;
}

export interface WaitingGuest {
  id: number;
  arch: GuestArchetype;
  floor: number;
  dest: number;
  patience: number;
  maxPatience: number;
  bobSeed: number;
  critic: boolean;
  heavy: boolean;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'star' | 'coin';
}

export interface ShiftBreak {
  shift: number;
  cards: UpgradeId[];
  cursor: number;
  tick: number;
  t: number;
  picked: number;
  result: 'bought' | 'broke' | null;
  paid?: number;
  reveal?: number;
}

export interface ShiftEvent {
  kind: EventKind;
  t: number;
  floor?: number;
}

export interface Pickup {
  kind: 'coin' | 'key';
  y: number;
  t: number;
}

export interface Pigeon {
  y: number;
  t: number;
  hit: boolean;
  dir: 1 | -1;
}

export interface Mission {
  kind: MissionKind;
  goal: number;
  n: number;
  done: boolean;
  failed: boolean;
}

export interface GameEvent {
  type:
    | 'start'
    | 'ding'
    | 'door'
    | 'deliver'
    | 'bell'
    | 'tutorial'
    | 'tutorialDone'
    | 'story'
    | 'storyDone'
    | 'shift'
    | 'tick'
    | 'buy'
    | 'nope'
    | 'coin'
    | 'key'
    | 'coo'
    | 'pigeon'
    | 'miss'
    | 'mission'
    | 'rave'
    | 'meh'
    | 'dawn'
    | 'gameover'
    | 'rush'
    | 'countdown'
    | 'buzzer';
  combo?: number;
  count?: number;
  step?: TutorialStep;
  tier?: number;
  shiftNo?: number;
  id?: UpgradeId;
  sec?: number;
}

export interface BellhopState {
  seed: number;
  rng: () => number;
  theme: ThemeId;
  boothBlitz: boolean;
  phase: GamePhase;
  elapsed: number;
  gameoverTimer: number;
  score: number;
  bestScore: number;
  hearts: number;
  maxHearts: number;
  walkouts: number;
  combo: number;
  bestCombo: number;
  deliveries: number;
  perfectLandings: number;
  bellRings: number;
  holding: boolean;
  holdDuration: number;
  cab: {
    y: number;
    vy: number;
    state: 'parked' | 'moving';
    parkedFloor: number;
    parkTimer: number;
    doorOpen: number;
    jammed: boolean;
    squash: number;
    passengers: Passenger[];
  };
  waiting: WaitingGuest[];
  nextGuestId: number;
  spawnTimer: number;
  scriptedDoubleDone: boolean;
  rushTriggered: boolean;
  lastCountdownSec: number;
  lastSpawnFloor: number;
  buttonDepress: number;
  shake: number;
  flashFloor: number;
  flashTimer: number;
  flashKind: '' | 'perfect' | 'good' | 'miss' | 'bell';
  popups: Popup[];
  particles: Particle[];
  events: GameEvent[];
  shiftTier: number;
  shiftNo: number;
  shiftStart: number;
  wallet: number;
  mods: Mods;
  upgrades: UpgradeId[];
  brk: ShiftBreak | null;
  event: ShiftEvent | null;
  pickups: Pickup[];
  itemTimer: number;
  pigeon: Pigeon | null;
  pigeonTimer: number;
  goldKey: boolean;
  banner: { tier: number; t: number } | null;
  bestAtStart: number;
  tutorialPending: boolean;
  tutorial: { step: TutorialStep; t: number } | null;
  storyPending: boolean;
  story: { page: number; t: number } | null;
  mission: Mission | null;
  criticTimer: number;
  raves: number;
  sunrise: boolean;
  dawn: { t: number } | null;
}

export function isRush(state: BellhopState): boolean {
  return state.event?.kind === 'rush' || state.event?.kind === 'gala';
}

export function partyFloor(state: BellhopState): number {
  return state.event?.kind === 'party' || state.event?.kind === 'gala' ? (state.event.floor ?? 0) : 0;
}

function freshMods(): Mods {
  return { tol: 1, winch: 1, cap: 0, patience: 1, jam: 1 };
}

export function tolPerfect(state: BellhopState): number {
  return PERFECT_TOLERANCE * state.mods.tol;
}

export function tolGood(state: BellhopState): number {
  return GOOD_TOLERANCE * state.mods.tol;
}

function addTips(state: BellhopState, n: number): void {
  state.score += n;
  state.wallet += n;
  if (!state.tutorial) state.bestScore = Math.max(state.bestScore, state.score);
}

export function floorY(floor: number): number {
  return SHAFT_BOTTOM - (floor - 1) * FLOOR_HEIGHT;
}

export function yToFloorFloat(y: number): number {
  return 1 + (SHAFT_BOTTOM - y) / FLOOR_HEIGHT;
}

export function makeRng(seed = 20261129): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export interface CreateGameOptions {
  seed?: number;
  bestScore?: number;
  tutorial?: boolean;
  story?: boolean;
  boothBlitz?: boolean;
  theme?: ThemeId;
}

export function createGame({
  seed = 20261129,
  bestScore = 0,
  tutorial = false,
  story = false,
  boothBlitz = false,
  theme = 'sky',
}: CreateGameOptions = {}): BellhopState {
  const state: BellhopState = {
    seed,
    rng: makeRng(seed),
    theme,
    boothBlitz,
    phase: 'title',
    elapsed: 0,
    gameoverTimer: 0,
    score: 0,
    bestScore,
    hearts: 3,
    maxHearts: 3,
    walkouts: 0,
    combo: 0,
    bestCombo: 0,
    deliveries: 0,
    perfectLandings: 0,
    bellRings: 0,
    holding: false,
    holdDuration: 0,
    cab: {
      y: floorY(1),
      vy: 0,
      state: 'parked',
      parkedFloor: 1,
      parkTimer: 0,
      doorOpen: 1,
      jammed: false,
      squash: 0,
      passengers: [],
    },
    waiting: [],
    nextGuestId: 1,
    spawnTimer: 0,
    scriptedDoubleDone: false,
    rushTriggered: false,
    lastCountdownSec: 6,
    lastSpawnFloor: 1,
    buttonDepress: 0,
    shake: 0,
    flashFloor: 0,
    flashTimer: 0,
    flashKind: '',
    popups: [],
    particles: [],
    events: [],
    shiftTier: 1,
    shiftNo: 1,
    shiftStart: 0,
    wallet: 0,
    mods: freshMods(),
    upgrades: [],
    brk: null,
    event: null,
    pickups: [],
    itemTimer: 5,
    pigeon: null,
    pigeonTimer: 8,
    goldKey: false,
    banner: null,
    bestAtStart: bestScore,
    tutorialPending: boothBlitz ? false : tutorial,
    tutorial: null,
    storyPending: boothBlitz ? false : story,
    story: null,
    mission: null,
    criticTimer: 0,
    raves: 0,
    sunrise: false,
    dawn: null,
  };

  spawnGuest(state, { floor: 2, dest: 4, patience: 16 });
  return state;
}

export function maxCapacity(state: BellhopState): number {
  const expand = state.boothBlitz
    ? state.elapsed >= 20 || state.deliveries >= 2
    : state.elapsed >= 40 || state.deliveries >= 5;
  return (expand ? 2 : 1) + (state.mods?.cap ?? 0);
}

export function currentPhaseTier(state: BellhopState): number {
  if (state.boothBlitz) {
    if (state.elapsed >= 36 || state.deliveries >= 5) return 3;
    if (state.elapsed >= 18 || state.deliveries >= 2) return 2;
    return 1;
  }
  if (state.elapsed >= 40 || state.deliveries >= 5) return 3;
  if (state.elapsed >= 18 || state.deliveries >= 2) return 2;
  return 1;
}

export function isTargetFloor(state: BellhopState, floor: number): boolean {
  if (state.cab.passengers.some((p) => p.dest === floor)) return true;
  if (state.cab.passengers.length < maxCapacity(state)) {
    return state.waiting.some((g) => g.floor === floor);
  }
  return false;
}

export function nearestCatchFloor(state: BellhopState): { floor: number; dy: number } | null {
  let best: { floor: number; dy: number } | null = null;
  for (let f = 1; f <= FLOORS; f++) {
    const dy = Math.abs(state.cab.y - floorY(f));
    if (dy <= tolGood(state) && isTargetFloor(state, f)) {
      if (!best || dy < best.dy) best = { floor: f, dy };
    }
  }
  return best;
}

export interface SpawnGuestOptions {
  floor?: number;
  dest?: number;
  patience?: number;
  critic?: boolean;
  heavy?: boolean;
}

export function spawnGuest(state: BellhopState, opts: SpawnGuestOptions = {}): WaitingGuest | null {
  const occupied = new Set(state.waiting.map((g) => g.floor));
  const candidates = [1, 2, 3, 4, 5].filter((f) => !occupied.has(f) && f !== state.lastSpawnFloor);
  if (!candidates.length && opts.floor === undefined) return null;

  const floor = opts.floor ?? candidates[Math.floor(state.rng() * candidates.length)];
  const destChoices = [1, 2, 3, 4, 5].filter((f) => f !== floor);
  const pf = partyFloor(state);
  const party = pf && pf !== floor && state.rng() < 0.5;
  const dest = opts.dest ?? (party ? pf : destChoices[Math.floor(state.rng() * destChoices.length)]);
  const tier = currentPhaseTier(state);
  const late = Math.max(9.5, 11 - 0.4 * Math.max(0, state.shiftNo - 3));
  const basePatience = tier === 1 ? 15.5 : tier === 2 ? 13.5 : late;
  const patience = opts.patience ?? basePatience * state.mods.patience;
  const scripted = opts.floor !== undefined;
  const critic =
    opts.critic ??
    (!state.boothBlitz &&
      !scripted &&
      !state.tutorial &&
      state.shiftNo >= CRITIC_FROM &&
      state.criticTimer <= 0 &&
      !hasCritic(state));
  if (critic && !opts.critic) state.criticTimer = 28 + state.rng() * 10;
  const heavy = opts.heavy ?? (!state.boothBlitz && !critic && !scripted && state.shiftNo >= HEAVY_FROM && state.rng() < 0.2);
  const archetypes = getGuestArchetypes(state.theme);
  const arch = archetypes[Math.floor(state.rng() * archetypes.length)];

  const guest: WaitingGuest = {
    id: state.nextGuestId++,
    arch,
    floor,
    dest,
    patience,
    maxPatience: patience,
    bobSeed: state.rng() * Math.PI * 2,
    critic,
    heavy,
  };
  if (critic) addPopup(state, WIDTH * 0.5, floorY(floor) - 120, 'CRITIC! PERFECT STOP = RAVE', '#B87A19', 1.8);
  state.waiting.push(guest);
  state.lastSpawnFloor = floor;
  return guest;
}

function hasCritic(state: BellhopState): boolean {
  return state.waiting.some((g) => g.critic) || state.cab.passengers.some((p) => p.critic);
}

function missionProgress(state: BellhopState, kind: MissionKind, n: number, best = false): void {
  const m = state.mission;
  if (!m || m.kind !== kind || m.done || m.failed) return;
  m.n = best ? Math.max(m.n, n) : m.n + n;
  if (m.n >= m.goal) completeMission(state);
}

function completeMission(state: BellhopState): void {
  const m = state.mission;
  if (!m) return;
  m.done = true;
  m.n = m.goal;
  addTips(state, MISSION_TIPS);
  const heal = state.hearts < state.maxHearts;
  if (heal) state.hearts += 1;
  addPopup(state, WIDTH * 0.5, SHAFT_TOP + 80, heal ? 'MISSION DONE! +250 +1 HEART' : 'MISSION DONE! +250', '#3A7D5C', 1.6);
  state.events.push({ type: 'mission' });
}

function settleMission(state: BellhopState): void {
  const m = state.mission;
  if (!m || m.done || m.failed) return;
  if (m.kind === 'nomiss') completeMission(state);
  else m.failed = true;
}

function addPopup(state: BellhopState, x: number, y: number, text: string, color = '#7C1D26', life = 1.1): void {
  const busy = (yy: number) => state.popups.some((p) => Math.abs(p.x - x) < 200 && Math.abs(p.y - yy) < POPUP_GAP);
  let up = y;
  while (busy(up)) up -= POPUP_GAP;
  if (up >= POPUP_TOP) y = up;
  else while (busy(y)) y += POPUP_GAP;
  state.popups.push({ x, y, text, color, life, maxLife: life });
}

function emitBurst(
  state: BellhopState,
  x: number,
  y: number,
  color: string,
  count = 12,
  kind: 'spark' | 'star' | 'coin' = 'spark',
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + state.rng() * 0.4;
    const speed = 90 + state.rng() * 190;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      color,
      size: 4 + state.rng() * 5,
      life: 0.55 + state.rng() * 0.35,
      maxLife: 0.9,
      kind,
    });
  }
}

export function resetForNewShift(state: BellhopState): void {
  // Always re-seed deterministically from state.seed when starting a fresh booth blitz run
  if (state.boothBlitz) {
    state.rng = makeRng(state.seed);
    state.nextGuestId = 1;
  }
  state.phase = 'playing';
  state.elapsed = 0;
  state.gameoverTimer = 0;
  state.score = 0;
  state.walkouts = 0;
  state.hearts = state.maxHearts;
  state.combo = 0;
  state.bestCombo = 0;
  state.deliveries = 0;
  state.perfectLandings = 0;
  state.bellRings = 0;
  state.cab.y = floorY(1);
  state.cab.vy = 0;
  state.cab.state = 'moving';
  state.cab.parkedFloor = 1;
  state.cab.parkTimer = 0;
  state.cab.doorOpen = 0;
  state.cab.jammed = false;
  state.cab.squash = 0.25;
  state.cab.passengers = [];
  state.waiting = [];
  state.scriptedDoubleDone = false;
  state.rushTriggered = false;
  state.lastCountdownSec = 6;
  state.spawnTimer = 3.2;
  state.lastSpawnFloor = 1;
  state.popups = [];
  state.particles = [];
  state.flashTimer = 0;
  state.shake = 0;
  state.shiftTier = 1;
  state.shiftNo = 1;
  state.shiftStart = 0;
  state.wallet = 0;
  state.mods = freshMods();
  state.upgrades = [];
  state.maxHearts = 3;
  state.hearts = 3;
  state.brk = null;
  state.event = null;
  state.pickups = [];
  state.itemTimer = 5;
  state.pigeon = null;
  state.pigeonTimer = 8;
  state.goldKey = false;
  state.mission = null;
  state.criticTimer = 6;
  state.raves = 0;
  state.sunrise = false;
  state.dawn = null;
  state.banner = state.boothBlitz ? null : { tier: 1, t: 0 };
  state.bestAtStart = state.bestScore;
  spawnGuest(state, { floor: 2, dest: 4, patience: 16 });
  state.events.push({ type: 'start' });
}

export function startBlitzMatch(state: BellhopState): void {
  state.boothBlitz = true;
  state.tutorialPending = false;
  state.storyPending = false;
  resetForNewShift(state);
  state.holding = false;
  state.holdDuration = 0;
}

function stopQuality(state: BellhopState, perfectHit: boolean): 'perfect' | 'good' {
  const keyed = state.goldKey;
  if (keyed) state.goldKey = false;
  return keyed || perfectHit ? 'perfect' : 'good';
}

function parkAtFloor(state: BellhopState, floor: number, quality: 'perfect' | 'good'): void {
  state.cab.y = floorY(floor);
  state.cab.vy = 0;
  state.cab.state = 'parked';
  state.cab.parkedFloor = floor;
  state.cab.doorOpen = 1;
  state.cab.squash = -0.28;

  const rush = isRush(state) ? 2 : 1;
  let tipMult = rush;
  if (quality === 'perfect') {
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.perfectLandings += 1;
    tipMult = Math.min(4, 1 + Math.floor(state.combo / 2)) * rush;
    const bonus = 150 * tipMult;
    addTips(state, bonus);
    state.flashFloor = floor;
    state.flashTimer = 0.55;
    state.flashKind = 'perfect';
    addPopup(
      state,
      WIDTH * 0.5,
      floorY(floor) - 146,
      state.combo >= 2 ? `PERFECT x${state.combo} +${bonus}` : `PERFECT +${bonus}`,
      '#B87A19',
    );
    emitBurst(state, WIDTH * 0.5, floorY(floor) - 54, '#F2C94C', 16, 'star');
    state.events.push({ type: 'ding', combo: state.combo });
    missionProgress(state, 'perfect', 1);
    missionProgress(state, 'streak', state.combo, true);
  } else {
    state.combo = 0;
    const bonus = 80 * rush;
    addTips(state, bonus);
    state.flashFloor = floor;
    state.flashTimer = 0.35;
    state.flashKind = 'good';
    addPopup(state, WIDTH * 0.5, floorY(floor) - 105, `GOOD STOP +${bonus}`, '#3A7D5C');
    state.events.push({ type: 'door' });
  }

  const staying: Passenger[] = [];
  let deliveredHere = 0;
  let fareHere = 0;
  for (const p of state.cab.passengers) {
    if (p.dest === floor) {
      deliveredHere += 1;
      state.deliveries += 1;
      const fare = 120 * tipMult * (partyFloor(state) === floor ? 3 : 1);
      fareHere += fare;
      addTips(state, fare);
      if (p.critic) review(state, floor, quality);
    } else {
      staying.push(p);
    }
  }
  state.cab.passengers = staying;
  if (deliveredHere > 0) {
    addPopup(state, WIDTH * 0.5, floorY(floor) - 178, `VIP DELIVERED +${fareHere}`, state.theme === 'sky' ? '#0B2545' : '#7C1D26');
    emitBurst(state, WIDTH * 0.5, floorY(floor) - 70, state.theme === 'sky' ? '#00AEEF' : '#7C1D26', 12, 'coin');
    state.events.push({ type: 'deliver', count: deliveredHere });
    missionProgress(state, 'deliver', deliveredHere);
  }

  const cap = maxCapacity(state);
  const idx = state.waiting.findIndex((g) => g.floor === floor);
  let boarded = false;
  if (idx !== -1 && state.cab.passengers.length < cap) {
    const [g] = state.waiting.splice(idx, 1);
    state.cab.passengers.push({
      id: g.id,
      arch: g.arch,
      from: g.floor,
      dest: g.dest,
      critic: g.critic,
      heavy: g.heavy,
      boardedAt: state.elapsed,
    });
    boarded = true;
    addPopup(state, WIDTH * 0.5, floorY(floor) - 70, `BOARDED → ${g.dest}F`, '#1E1916');
  }

  const tier = currentPhaseTier(state);
  const canJam = tier >= 2 && (boarded || deliveredHere > 0) && state.rng() < 0.34 * state.mods.jam;
  state.cab.jammed = canJam;
  state.cab.parkTimer = canJam ? 1.7 : 0.52;

  const tut = state.tutorial;
  if (tut?.step === 'board' && boarded) setTutorialStep(state, 'deliver');
  else if (tut?.step === 'deliver' && deliveredHere > 0) {
    setTutorialStep(state, 'bell');
    state.cab.jammed = true;
    state.cab.parkTimer = Infinity;
  }
}

function review(state: BellhopState, floor: number, quality: 'perfect' | 'good'): void {
  if (quality === 'perfect') {
    state.raves += 1;
    addTips(state, CRITIC_TIPS);
    const heal = state.hearts < state.maxHearts;
    if (heal) state.hearts += 1;
    addPopup(state, WIDTH * 0.5, floorY(floor) - 210, heal ? 'RAVE REVIEW! +400 +1 HEART' : 'RAVE REVIEW! +400', '#B87A19', 1.6);
    emitBurst(state, WIDTH * 0.5, floorY(floor) - 90, '#F2C94C', 20, 'star');
    state.events.push({ type: 'rave' });
  } else {
    addPopup(state, WIDTH * 0.5, floorY(floor) - 210, 'CRITIC: MEH. NO RAVE', '#5D4037', 1.4);
    state.events.push({ type: 'meh' });
  }
}

function setTutorialStep(state: BellhopState, step: TutorialStep): void {
  if (!state.tutorial) return;
  state.tutorial.step = step;
  state.tutorial.t = 0;
  state.events.push({ type: 'tutorial', step });
}

function startTutorial(state: BellhopState): void {
  resetForNewShift(state);
  state.banner = null;
  state.tutorialPending = false;
  state.tutorial = { step: 'board', t: 0 };
}

function beginPlay(state: BellhopState): void {
  state.holding = true;
  state.holdDuration = 0;
  if (state.tutorialPending) startTutorial(state);
  else resetForNewShift(state);
}

function turnStoryPage(state: BellhopState): void {
  if (!state.story) return;
  state.story.page += 1;
  state.story.t = 0;
  if (state.story.page < STORY_PAGES) return;
  state.story = null;
  state.events.push({ type: 'storyDone' });
  beginPlay(state);
}

export function pressStart(state: BellhopState): void {
  if (state.phase === 'title') {
    if (state.storyPending) {
      state.storyPending = false;
      state.phase = 'story';
      state.story = { page: 0, t: 0 };
      state.events.push({ type: 'story' });
      return;
    }
    beginPlay(state);
    return;
  }
  if (state.phase === 'story') {
    if (state.story && state.story.t >= STORY_ARM) turnStoryPage(state);
    return;
  }
  if (state.phase === 'dawn') {
    if (state.dawn && state.dawn.t >= DAWN_ARM) {
      state.dawn = null;
      openBreak(state);
    }
    return;
  }
  if (state.phase === 'break') {
    stopRoulette(state);
    return;
  }
  if (state.phase === 'gameover') {
    if (!state.boothBlitz && state.gameoverTimer >= GAMEOVER_ARM) {
      state.holding = true;
      state.holdDuration = 0;
      resetForNewShift(state);
    }
    return;
  }
  state.holding = true;
  state.holdDuration = 0;
}

export function pressEnd(state: BellhopState): void {
  if (!state.holding) return;
  const dur = state.holdDuration;
  state.holding = false;
  state.holdDuration = 0;

  if (state.phase !== 'playing') return;

  if (state.cab.state === 'parked') {
    if (dur < 0.24) {
      state.bellRings += 1;
      for (const g of state.waiting) {
        g.patience = Math.min(g.maxPatience, g.patience + 1.5);
      }
      if (state.cab.jammed) {
        state.cab.jammed = false;
        if (state.tutorial?.step === 'bell') setTutorialStep(state, 'done');
        addTips(state, 100);
        addPopup(state, WIDTH * 0.5, state.cab.y - 110, 'BELL CLEAR! +100', '#B87A19');
        emitBurst(state, WIDTH * 0.5, state.cab.y - 60, '#F2C94C', 10, 'spark');
      } else {
        addPopup(state, WIDTH * 0.5, state.cab.y - 105, 'BELL! +1.5s PATIENCE', '#3A7D5C', 0.9);
      }
      state.cab.parkTimer = 0.08;
      state.flashFloor = state.cab.parkedFloor;
      state.flashTimer = 0.28;
      state.flashKind = 'bell';
      state.events.push({ type: 'bell' });
    }
    return;
  }

  const catchHit = nearestCatchFloor(state);
  if (catchHit) {
    parkAtFloor(state, catchHit.floor, stopQuality(state, catchHit.dy <= tolPerfect(state)));
  }
}

export function cancelHold(state: BellhopState): void {
  state.holding = false;
  state.holdDuration = 0;
}

export function stepGame(state: BellhopState, rawDt: number): void {
  const dt = Math.min(0.05, Math.max(0, rawDt));

  const targetDepress = state.holding ? 1 : 0;
  state.buttonDepress += (targetDepress - state.buttonDepress) * Math.min(1, dt * 18);
  state.cab.squash *= Math.max(0, 1 - dt * 10);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 28);
  if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);

  for (let i = state.popups.length - 1; i >= 0; i--) {
    const p = state.popups[i];
    p.life -= dt;
    p.y -= 38 * dt;
    if (p.life <= 0) state.popups.splice(i, 1);
  }
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const pt = state.particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 320 * dt;
    if (pt.life <= 0) state.particles.splice(i, 1);
  }

  if (state.phase === 'title') {
    state.elapsed += dt;
    return;
  }
  if (state.phase === 'gameover') {
    state.gameoverTimer += dt;
    return;
  }
  if (state.phase === 'break') {
    stepBreak(state, dt);
    return;
  }
  if (state.phase === 'story' && state.story) {
    state.story.t += dt;
    if (state.story.page < STORY_PAGES - 1 && state.story.t >= STORY_PAGE_TIME) turnStoryPage(state);
    return;
  }
  if (state.phase === 'dawn' && state.dawn) {
    state.dawn.t += dt;
    return;
  }

  if (state.tutorial) {
    state.tutorial.t += dt;
    if (state.tutorial.step === 'done' && state.tutorial.t >= TUTORIAL_OUTRO) {
      state.tutorial = null;
      const held = state.holding;
      resetForNewShift(state);
      state.holding = held;
      state.events.push({ type: 'tutorialDone' });
      return;
    }
  }

  state.elapsed += dt;
  if (state.banner) {
    state.banner.t += dt;
    if (state.banner.t >= BANNER_TIME) state.banner = null;
  }

  if (state.boothBlitz) {
    if (!state.rushTriggered && state.elapsed >= FINAL_RUSH_AT) {
      state.rushTriggered = true;
      state.shiftTier = 3;
      state.event = { kind: 'rush', t: 0 };
      addPopup(state, WIDTH * 0.5, SHAFT_TOP + 64, 'FINAL RUSH! 2X TIPS!', '#D97724', 1.9);
      state.events.push({ type: 'rush' });
    }
    const remaining = BOOTH_BLITZ_SECONDS - state.elapsed;
    const remSec = Math.ceil(remaining);
    if (remSec <= 5 && remSec >= 1 && remSec < state.lastCountdownSec) {
      state.lastCountdownSec = remSec;
      state.events.push({ type: 'countdown', sec: remSec });
    }
    if (state.elapsed >= BOOTH_BLITZ_SECONDS) {
      state.elapsed = BOOTH_BLITZ_SECONDS;
      state.phase = 'gameover';
      state.holding = false;
      state.holdDuration = 0;
      state.gameoverTimer = 0;
      state.events.push({ type: 'buzzer' });
      return;
    }
    if (state.event) {
      state.event.t += dt;
      // Keep final rush active through the end of the 60s blitz
      if (state.event.kind !== 'rush' && state.event.t >= EVENT_TIME) state.event = null;
    }
    state.shiftTier = Math.max(state.shiftTier, currentPhaseTier(state));
  } else {
    if (state.event) {
      state.event.t += dt;
      if (state.event.t >= (state.event.kind === 'gala' ? GALA_TIME : EVENT_TIME)) state.event = null;
    }
    const reached = currentPhaseTier(state);
    const overtime = state.shiftTier >= 3 && state.elapsed - state.shiftStart >= SHIFT_LEN_AFTER_3;
    if (!state.tutorial && (reached > state.shiftTier || overtime)) {
      state.shiftTier = Math.max(state.shiftTier, reached);
      if (state.shiftNo + 1 === WIN_SHIFT && !state.sunrise) openDawn(state);
      else openBreak(state);
      return;
    }
  }

  if (state.holding) {
    state.holdDuration += dt;
  }
  if (!state.boothBlitz && !state.tutorial && state.criticTimer > 0) state.criticTimer -= dt;

  if (!state.tutorial && !state.scriptedDoubleDone && (state.elapsed >= 18 || state.deliveries >= 2)) {
    state.scriptedDoubleDone = true;
    const fCab = yToFloorFloat(state.cab.y);
    const lowFloor = fCab > 3 ? 1 : 2;
    const highFloor = fCab > 3 ? 4 : 5;
    if (!state.waiting.some((g) => g.floor === lowFloor)) {
      spawnGuest(state, { floor: lowFloor, dest: 5, patience: 10.5 });
    }
    if (!state.waiting.some((g) => g.floor === highFloor)) {
      spawnGuest(state, { floor: highFloor, dest: 1, patience: 14.5 });
    }
    addPopup(state, WIDTH * 0.5, SHAFT_TOP + 64, 'DOUBLE MANIFEST!', state.theme === 'sky' ? '#0B2545' : '#7C1D26', 1.4);
  }

  if (state.cab.state === 'parked') {
    state.cab.parkTimer -= dt;
    state.cab.doorOpen = Math.min(1, state.cab.doorOpen + dt * 6);

    const holdOverride = state.holding && state.holdDuration >= 0.16 && !state.cab.jammed;
    if (state.cab.parkTimer <= 0 || holdOverride) {
      state.cab.jammed = false;
      state.cab.state = 'moving';
      state.cab.doorOpen = 0;
      if (state.holding) {
        state.cab.vy = -120;
        state.cab.squash = 0.18;
      }
    }
  } else {
    state.cab.doorOpen = Math.max(0, state.cab.doorOpen - dt * 8);
    if (state.holding) {
      const winch = state.mods.winch * (state.cab.passengers.some((p) => p.heavy) ? HEAVY_WINCH : 1);
      state.cab.vy = Math.max(-MAX_UP_SPEED * winch, state.cab.vy - HOIST_ACCEL * winch * dt);
    } else {
      state.cab.vy = Math.min(MAX_DOWN_SPEED, state.cab.vy + GRAVITY_ACCEL * dt);
    }
    state.cab.y += state.cab.vy * dt;

    if (state.cab.y <= floorY(FLOORS)) {
      state.cab.y = floorY(FLOORS);
      if (state.cab.vy < 0) {
        state.cab.vy = 0;
        state.cab.squash = -0.15;
      }
      if (!state.holding && isTargetFloor(state, FLOORS)) {
        parkAtFloor(state, FLOORS, stopQuality(state, false));
      }
    }

    if (state.cab.y >= floorY(1)) {
      state.cab.y = floorY(1);
      if (state.cab.vy > 0) {
        state.cab.vy = 0;
        state.cab.squash = -0.18;
      }
      if (!state.holding && isTargetFloor(state, 1)) {
        parkAtFloor(state, 1, stopQuality(state, false));
      }
    }
  }

  stepShaftThings(state, dt);
  if (state.tutorial) return;

  for (let i = state.waiting.length - 1; i >= 0; i--) {
    const g = state.waiting[i];
    g.patience -= dt;
    if (g.patience <= 0) {
      state.waiting.splice(i, 1);
      state.combo = 0;
      state.shake = 14;
      state.flashFloor = g.floor;
      state.flashTimer = 0.5;
      state.flashKind = 'miss';
      state.events.push({ type: 'miss' });

      if (state.boothBlitz) {
        state.walkouts += 1;
        state.score = Math.max(0, state.score - WALKOUT_PENALTY);
        addPopup(state, WIDTH * 0.5, floorY(g.floor) - 90, `WALKOUT -$${WALKOUT_PENALTY}`, '#B91C1C', 1.2);
      } else {
        state.hearts -= g.critic ? CRITIC_BAD : 1;
        if (state.mission?.kind === 'nomiss' && !state.mission.done) state.mission.failed = true;
        addPopup(state, WIDTH * 0.5, floorY(g.floor) - 90, g.critic ? 'BAD REVIEW! -2 ♥' : 'GUEST LEFT! -1 ♥', '#B91C1C', 1.2);
        if (state.hearts <= 0) {
          state.phase = 'gameover';
          state.banner = null;
          state.holding = false;
          state.gameoverTimer = 0;
          state.events.push({ type: 'gameover' });
          return;
        }
      }
    }
  }

  const tier = currentPhaseTier(state);
  const rushing = isRush(state);
  const targetQueue = (tier === 1 ? 1 : tier === 2 ? 2 : 3) + (rushing ? 1 : 0);
  state.spawnTimer -= dt * (rushing ? 1.6 : 1);
  if (state.waiting.length === 0) {
    spawnGuest(state);
    state.spawnTimer = tier === 1 ? 3.2 : 2.3;
  } else if (state.spawnTimer <= 0 && state.waiting.length < targetQueue) {
    spawnGuest(state);
    state.spawnTimer = tier === 1 ? 4.2 : tier === 2 ? 3.1 : 2.4;
  }
}

function openBreak(state: BellhopState): void {
  settleMission(state);
  state.shiftNo += 1;
  state.shiftStart = state.elapsed;
  state.phase = 'break';
  state.holding = false;
  state.holdDuration = 0;
  state.banner = null;
  state.event = null;
  const owned = (id: UpgradeId) => state.upgrades.filter((u) => u === id).length;
  const pool = (Object.keys(UPGRADES) as UpgradeId[]).filter((id) => owned(id) < 2);
  const cards: UpgradeId[] = [];
  while (cards.length < 3 && pool.length) cards.push(pool.splice(Math.floor(state.rng() * pool.length), 1)[0]);
  state.brk = { shift: state.shiftNo, cards, cursor: 0, tick: 0, t: 0, picked: -1, result: null };
  state.events.push({ type: 'shift', tier: state.shiftTier, shiftNo: state.shiftNo });
  if (!cards.length) closeBreak(state);
}

export function upgradePrice(state: BellhopState, id: UpgradeId): number {
  return Math.round((UPGRADES[id].price * (1 + 0.75 * state.upgrades.length)) / 10) * 10;
}

export function stopRoulette(state: BellhopState): void {
  const b = state.brk;
  if (!b || b.picked >= 0 || b.t < BREAK_ARM) return;
  b.picked = b.cursor;
  const id = b.cards[b.cursor];
  const price = upgradePrice(state, id);
  if (state.wallet < price) {
    b.result = 'broke';
    state.events.push({ type: 'nope' });
    return;
  }
  state.wallet -= price;
  b.paid = price;
  state.upgrades.push(id);
  const m = state.mods;
  if (id === 'gold') m.tol *= 1.3;
  else if (id === 'winch') m.winch *= 1.2;
  else if (id === 'cab') m.cap += 1;
  else if (id === 'coffee') {
    m.patience *= 1.25;
    for (const g of state.waiting) {
      g.maxPatience *= 1.25;
      g.patience *= 1.25;
    }
  } else if (id === 'straps') m.jam *= 0.5;
  else if (id === 'heart') {
    state.maxHearts += 1;
    state.hearts += 1;
  }
  b.result = 'bought';
  state.events.push({ type: 'buy', id });
}

function stepBreak(state: BellhopState, dt: number): void {
  const b = state.brk;
  if (!b) return;
  b.t += dt;
  if (b.picked < 0) {
    b.tick += dt;
    if (b.tick >= ROULETTE_STEP) {
      b.tick -= ROULETTE_STEP;
      b.cursor = (b.cursor + 1) % b.cards.length;
      state.events.push({ type: 'tick' });
    }
    if (b.t >= BREAK_AUTO) stopRoulette(state);
    return;
  }
  b.reveal = (b.reveal ?? 0) + dt;
  if (b.reveal >= BREAK_REVEAL) closeBreak(state);
}

function openDawn(state: BellhopState): void {
  settleMission(state);
  state.mission = null;
  state.phase = 'dawn';
  state.sunrise = true;
  state.dawn = { t: 0 };
  state.holding = false;
  state.holdDuration = 0;
  state.banner = null;
  state.event = null;
  state.events.push({ type: 'dawn' });
}

export function eventKind(shiftNo: number): EventKind | null {
  if (shiftNo < 4) return null;
  if (shiftNo === GALA_SHIFT) return 'gala';
  return EVENT_ORDER[(shiftNo - 4 - (shiftNo > GALA_SHIFT ? 1 : 0)) % EVENT_ORDER.length];
}

function closeBreak(state: BellhopState): void {
  state.phase = 'playing';
  state.brk = null;
  state.holding = false;
  if (state.cab.state === 'moving') state.cab.vy = 0;
  state.banner = { tier: state.shiftNo, t: 0 };
  const kind = eventKind(state.shiftNo);
  if (kind) {
    state.event = { kind, t: 0 };
    if (kind === 'party' || kind === 'gala') state.event.floor = 2 + Math.floor(state.rng() * 4);
  }
  state.mission = null;
  if (state.shiftNo >= MISSION_FROM) {
    const mk = MISSION_ORDER[(state.shiftNo - MISSION_FROM) % MISSION_ORDER.length];
    state.mission = { kind: mk, goal: MISSION_GOAL[mk], n: 0, done: false, failed: false };
  }
}

function cabSpans(state: BellhopState, y: number): boolean {
  return y >= state.cab.y - CAB_H && y <= state.cab.y;
}

function stepShaftThings(state: BellhopState, dt: number): void {
  const freeLanes = () => LANE_Y.filter((y) => !cabSpans(state, y) && !state.pickups.some((p) => p.y === y));
  if (state.shiftTier >= 2) {
    state.itemTimer -= dt;
    if (state.itemTimer <= 0 && state.pickups.length < 2) {
      const lanes = freeLanes();
      if (lanes.length) {
        const y = lanes[Math.floor(state.rng() * lanes.length)];
        state.pickups.push({ kind: state.rng() < 0.18 && !state.goldKey ? 'key' : 'coin', y, t: 0 });
      }
      state.itemTimer = 5 + state.rng() * 3;
    }
  }
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    p.t += dt;
    if (state.cab.state === 'moving' && cabSpans(state, p.y)) {
      state.pickups.splice(i, 1);
      if (p.kind === 'coin') {
        const tip = COIN_TIP * (isRush(state) ? 2 : 1);
        missionProgress(state, 'coins', 1);
        addTips(state, tip);
        addPopup(state, WIDTH * 0.5, p.y - 20, '+' + tip + ' TIP', '#B87A19', 0.8);
        emitBurst(state, WIDTH * 0.5, p.y, '#F2C94C', 8, 'coin');
        state.events.push({ type: 'coin' });
      } else {
        state.goldKey = true;
        addPopup(state, WIDTH * 0.5, p.y - 20, 'GOLD KEY: NEXT STOP PERFECT', '#7C1D26', 1.4);
        emitBurst(state, WIDTH * 0.5, p.y, '#F2C94C', 14, 'star');
        state.events.push({ type: 'key' });
      }
    } else if (p.t >= PICKUP_LIFE) {
      state.pickups.splice(i, 1);
    }
  }

  if (state.shiftTier >= 3) {
    if (!state.pigeon) {
      state.pigeonTimer -= dt;
      if (state.pigeonTimer <= 0) {
        const lanes = LANE_Y.filter((y) => !cabSpans(state, y));
        if (lanes.length) {
          state.pigeon = {
            y: lanes[Math.floor(state.rng() * lanes.length)],
            t: 0,
            hit: false,
            dir: state.rng() < 0.5 ? 1 : -1,
          };
          state.events.push({ type: 'coo' });
        }
        state.pigeonTimer = 9 + state.rng() * 5;
      }
    } else {
      const pg = state.pigeon;
      pg.t += dt;
      const x = pigeonX(pg);
      if (!pg.hit && x > SHAFT_X0 && x < SHAFT_X1 && state.cab.state === 'moving' && cabSpans(state, pg.y)) {
        pg.hit = true;
        state.cab.vy = 260;
        state.cab.squash = 0.3;
        state.combo = 0;
        state.shake = 10;
        addPopup(state, WIDTH * 0.5, pg.y - 20, 'PIGEON! COO!', '#7C1D26', 1.0);
        emitBurst(state, x, pg.y, '#F4F1EA', 10, 'spark');
        state.events.push({ type: 'pigeon' });
      }
      if (pg.t >= PIGEON_TIME) state.pigeon = null;
    }
  }
}

export function pigeonX(pg: Pigeon): number {
  const p = pg.t / PIGEON_TIME;
  const x = -40 + p * (WIDTH + 80);
  return pg.dir > 0 ? x : WIDTH - x;
}

export function drainEvents(state: BellhopState): GameEvent[] {
  const out = state.events.slice();
  state.events.length = 0;
  return out;
}
