// Instanced pixel renderer for GRAND BELLHOP: SKY TOWER.
// Every mutable buffer, animation clock, walker list, and FX queue lives inside createShaftRenderer()
// so Left and Right shafts render independently with zero shared-state bleed.

import {
  BANNER_TIME,
  BOOTH_BLITZ_SECONDS,
  CAB_H,
  CAB_W,
  DAWN_ARM,
  FLOORS,
  MISSION_TIPS,
  PICKUP_LIFE,
  STORY_PAGES,
  UPGRADES,
  WIN_SHIFT,
  currentPhaseTier,
  floorY,
  getFloorMeta,
  isRush,
  isTargetFloor,
  maxCapacity,
  nearestCatchFloor,
  pigeonX,
  tolGood,
  tolPerfect,
  upgradePrice,
  yToFloorFloat,
  type BellhopState,
  type GuestArchetype,
  type Mission,
  type ThemeId,
  type UpgradeId,
} from '../sim/bellhop-engine.ts';

export const NATIVE_W = 180;
export const NATIVE_H = 320;
const S = 4; // 720x1280 sim coords / 4 = 180x320 native pixel buffer
const W = NATIVE_W;
const H = NATIVE_H;
const SHAFT_L = 61;
const SHAFT_R = 119;
const SHAFT_CX = 90;
const TOP = 24;
const BOT = 264;

interface Palette {
  ink: string;
  ink2: string;
  shaft: string;
  shaft2: string;
  primary: string;
  primaryD: string;
  primaryL: string;
  gold: string;
  brass: string;
  brassD: string;
  brassDD: string;
  cream: string;
  cream2: string;
  teal: string;
  tealD: string;
  green: string;
  greenD: string;
  greenL: string;
  purple: string;
  purpleD: string;
  orange: string;
  red: string;
  sky: string;
  skyL: string;
  white: string;
  wood: string;
  woodD: string;
  woodL: string;
  pink: string;
  choc: string;
  leaf: string;
  leafD: string;
  hair: string;
  pants: string;
  terra: string;
  consoleBg: string;
  consoleStripe: string;
  btnGlow: string;
  btnHi: string;
  btnMid: string;
  btnDown: string;
  cabTop: string;
  accent: string;
}

const HOTEL_PALETTE: Palette = {
  ink: '#1e1916', ink2: '#2b1f1b', shaft: '#231915', shaft2: '#2e211c',
  primary: '#7c1d26', primaryD: '#4a1018', primaryL: '#a8323e',
  gold: '#f2c94c', brass: '#d99b26', brassD: '#9e6e1b', brassDD: '#5e3f0e',
  cream: '#fbf4e4', cream2: '#e9dcbc', teal: '#25637a', tealD: '#173f4e',
  green: '#3a7d5c', greenD: '#24513b', greenL: '#7fc29b', purple: '#6b2d5c', purpleD: '#3b1d36',
  orange: '#d97724', red: '#d62f2f', sky: '#8fcbe0', skyL: '#cdeaf2', white: '#ffffff',
  wood: '#6e3b22', woodD: '#45230f', woodL: '#9a5a32', pink: '#f2a3b3', choc: '#5a3020',
  leaf: '#4f8a3c', leafD: '#2f5a26', hair: '#4a2e1e', pants: '#2b1f1b', terra: '#b8562e',
  consoleBg: '#45230f', consoleStripe: '#6e3b22',
  btnGlow: '#f2c94c', btnHi: '#ffe48f', btnMid: '#f2c94c', btnDown: '#b88218',
  cabTop: '#4a1018', accent: '#f2c94c',
};

const SKY_PALETTE: Palette = {
  ink: '#0f172a', ink2: '#172540', shaft: '#0d1b32', shaft2: '#16294a',
  primary: '#0b2545', primaryD: '#061529', primaryL: '#00aeef',
  gold: '#f2c94c', brass: '#0284c7', brassD: '#0369a1', brassDD: '#0b2545',
  cream: '#fbf4e4', cream2: '#e5ecf4', teal: '#0e7490', tealD: '#155e75',
  green: '#16a34a', greenD: '#14532d', greenL: '#4ade80', purple: '#1d4ed8', purpleD: '#0f2557',
  orange: '#f59e0b', red: '#ef4444', sky: '#38bdf8', skyL: '#bae6fd', white: '#ffffff',
  wood: '#1e3a5f', woodD: '#0f223d', woodL: '#2c5282', pink: '#f472b6', choc: '#5a3020',
  leaf: '#22c55e', leafD: '#15803d', hair: '#33221a', pants: '#0f172a', terra: '#0284c7',
  consoleBg: '#08162b', consoleStripe: '#142c50',
  btnGlow: '#00aeef', btnHi: '#7dd3fc', btnMid: '#38bdf8', btnDown: '#0284c7',
  cabTop: '#0b2545', accent: '#00aeef',
};

const SKINS = ['#f3c9a0', '#d69a6c', '#9c6440'];

const FONT: Record<string, string> = {
  A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',
  F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',
  K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',
  P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',
  U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',
  Z:'111001010100111','0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110',
  '4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111',
  '9':'111101111001110','$':'011110111011110','+':'000010111010000','-':'000000111000000','=':'000111000111000',
  '.':'000000000000010',':':'000010000010000','!':'010010010000010','/':'001001010100100','(':'010100100100010',
  ')':'010001001001010','>':'100010001010100','<':'001010100010001','^':'010111010010010','v':'010010010111010',
  '*':'000101010101000','#':'101111101111101','\'':'010010000000000',',':'000000000010100','?':'110001010000010',
  '%':'101001010100101','@':'101111111111010',' ':'000000000000000',
};

const FONT_M: Record<string, string> = {
  '0': '.##.|#..#|#.##|##.#|#..#|.##.',
  '1': '.#.|##.|.#.|.#.|.#.|###',
  '2': '.##.|#..#|..#.|.#..|#...|####',
  '3': '###.|...#|.##.|...#|...#|###.',
  '4': '#..#|#..#|####|...#|...#|...#',
  '5': '####|#...|###.|...#|...#|###.',
  '6': '.##.|#...|###.|#..#|#..#|.##.',
  '7': '####|...#|..#.|.#..|.#..|.#..',
  '8': '.##.|#..#|.##.|#..#|#..#|.##.',
  '9': '.##.|#..#|#..#|.###|...#|.##.',
  A: '.##.|#..#|#..#|####|#..#|#..#',
  B: '###.|#..#|###.|#..#|#..#|###.',
  C: '.###|#...|#...|#...|#...|.###',
  D: '###.|#..#|#..#|#..#|#..#|###.',
  E: '####|#...|###.|#...|#...|####',
  F: '####|#...|###.|#...|#...|#...',
  G: '.###|#...|#...|#.##|#..#|.###',
  H: '#..#|#..#|####|#..#|#..#|#..#',
  I: '###|.#.|.#.|.#.|.#.|###',
  J: '...#|...#|...#|...#|#..#|.##.',
  K: '#..#|#.#.|##..|#.#.|#..#|#..#',
  L: '#...|#...|#...|#...|#...|####',
  M: '#...#|##.##|#.#.#|#...#|#...#|#...#',
  N: '#..#|##.#|#.##|#..#|#..#|#..#',
  O: '.##.|#..#|#..#|#..#|#..#|.##.',
  P: '###.|#..#|#..#|###.|#...|#...',
  Q: '.##.|#..#|#..#|#..#|#.#.|.#.#',
  R: '###.|#..#|#..#|###.|#.#.|#..#',
  S: '.###|#...|.##.|...#|...#|###.',
  T: '###|.#.|.#.|.#.|.#.|.#.',
  U: '#..#|#..#|#..#|#..#|#..#|.##.',
  V: '#...#|#...#|#...#|.#.#.|.#.#.|..#..',
  W: '#...#|#...#|#...#|#.#.#|##.##|#...#',
  X: '#..#|#..#|.##.|.##.|#..#|#..#',
  Y: '#.#|#.#|#.#|.#.|.#.|.#.',
  Z: '####|...#|..#.|.#..|#...|####',
  '$': '.#.|###|#..|###|..#|###',
  '+': '...|. #.|###|.#.|...|...'.replace(' ', ''),
  '-': '...|...|###|...|...|...',
  '=': '...|###|...|###|...|...',
  '.': '.|.|.|.|.|#',
  ':': '.|#|.|.|#|.',
  '!': '#|#|#|#|.|#',
  '/': '...#|..#.|..#.|.#..|.#..|#...',
  '(': '.#|#.|#.|#.|#.|.#',
  ')': '#.|.#|.#|.#|.#|#.',
  '>': '#..|.#.|..#|.#.|#..|...',
  '<': '..#|.#.|#..|.#.|..#|...',
  '*': '...|#.#|.#.|#.#|...|...',
  "'": '#|#|.|.|.|.',
  ',': '..|..|..|..|.#|#.',
  '?': '###.|...#|.##.|.#..|....|.#..',
  '%': '#..#|...#|..#.|.#..|#...|#..%',
  '#': '.#.#|####|.#.#|####|.#.#|....',
  ' ': '..|..|..|..|..|..',
};
const FM_ROWS: Record<string, string[]> = Object.fromEntries(
  Object.entries(FONT_M).map(([k, v]) => [k, v.replaceAll('%', '#').split('|')]),
);
const glyphM = (ch: string): string[] | undefined => FM_ROWS[ch] ?? FM_ROWS[ch.toUpperCase()];

const HATS: Record<GuestArchetype['hat'], string[]> = {
  tophat: ['...kkk...', '...kkk...', '...kak...', '.kkkkkkk.'],
  toque: ['..wwwww..', '.wwwwwww.', '..wwwww..', '..kkkkk..'],
  feather: ['......a..', '.....a...', '..hhhhh..', '.hhhhhhh.'],
  goggles: ['.........', '..ccccc..', '.ccccccc.', '.ccaaacc.'],
  pillbox: ['.........', '...ccc...', '..ccccc..', '..aaaaa..'],
  fedora: ['.........', '...kkk...', '..kkkkk..', '.kkaaakk.'],
};
const BODY = ['..sssss..', '..seses..', '..sssss..', '...aaa...', '..ccccc..', '.cccaccc.', 'scccacccs', '.cccaccc.', '.ccccccc.', '..pp.pp..', '..pp.pp..', '.kkk.kkk.'];
const BODY_WALK = ['..sssss..', '..seses..', '..sssss..', '...aaa...', '..ccccc..', '.cccaccc.', 'scccacccs', '.cccaccc.', '.ccccccc.', '..pp.pp..', '.pp...pp.', 'kkk...kkk'];
const BODY_DRESS = ['..sssss..', '..seses..', '..sssss..', '...aaa...', '..ccccc..', '.cccaccc.', 'scccacccs', '..ccccc..', '.ccccccc.', 'ccccccccc', '...s.s...', '..kk.kk..'];

const STAR = ['...g...', '...g...', 'ggggggg', '.ggggg.', '..ggg..', '.gg.gg.', 'gg...gg'];
const HEART = ['.kk.kk.', 'kffkffk', 'kfffffk', '.kfffk.', '..kfk..', '...k...'];
const NOTE = ['..kk', '..k.', '..k.', 'kkk.', 'kk..'];
const SUITCASE = ['..kkk..', '.k...k.', 'kooooook', 'kobooook', 'kooooook', 'kkkkkkkk'];
const BIRD_A = ['.rr..', 'rrrro', '.ggg.', '..y..'];
const BIRD_B = ['.rr..', 'rrrro', 'ggg..', '.gy..'];
const FLY_A = ['g...g', '.ggg.', '..g..'];
const FLY_B = ['.....', 'ggggg', '..g..'];
const CLOUD = ['...ww....', '.wwwwww..', 'wwwwwwwww', '.wwwwwww.'];
const KEY = ['.kkk......', 'kg.gk.....', 'kg.gkkkkkk', 'kg.gk..k.k', '.kkk......'];
const PIGEON_A = ['....kk...', '...kwwk..', 'kkkwwwwko', '.kwwggwk.', '..kwwwk..', '...k.k...'];
const PIGEON_B = ['.........', 'k..kk....', 'kk.kwwk..', 'kwwwwwwko', '.kwwggwk.', '...k.k...'];
const MANAGER = ['..kkkkk..', '.kssssk..', 'kssssssk.', 'ksekseskk', 'kssssssk.', 'kmmmmmmk.', '.ksmmsk..', '..kssk...', '.kccwcck.', 'kcccwccck'];

const SKY_STAGES = {
  sunset: { bands: ['#e8875a', '#f2b07a', '#f7d9a8'], cloud: '#fbd3c0', sun: true, stars: false, city: '#8a5a6e' },
  dusk: { bands: ['#4a3a6e', '#8a5a86', '#d98a7a'], cloud: '#b07a9a', sun: false, stars: true, city: '#3b2f52' },
  night: { bands: ['#0b2545', '#173763', '#234a7e'], cloud: '#3a5d8a', sun: false, stars: true, city: '#07172e' },
  predawn: { bands: ['#2a2a5a', '#6a4a7a', '#c4807a'], cloud: '#8a6a8a', sun: false, stars: true, city: '#2a2440' },
  morning: { bands: ['#f2a65a', '#f7c98a', '#fbe8c0'], cloud: '#fff0dc', sun: true, stars: false, city: '#9a6a5a' },
  esports: { bands: ['#0077b6', '#00aeef', '#7dd3fc'], cloud: '#e0f2fe', sun: true, stars: false, city: '#0b2545' },
};

export function clockLabel(shiftNo: number): string {
  const h = (20 + shiftNo - 1) % 24;
  const h12 = h % 12 || 12;
  return h12 + (h < 12 ? ' AM' : ' PM');
}

function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return '#' + [ch(n >> 16), ch((n >> 8) & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
}

const SH_CACHE = new Map<string, string>();
const sh = (hex: string, f: number): string => {
  const k = hex + f;
  const hit = SH_CACHE.get(k);
  if (hit) return hit;
  const val = shade(hex, f);
  SH_CACHE.set(k, val);
  return val;
};

interface Walker {
  id: number;
  kind: 'in' | 'out' | 'huff';
  arch: GuestArchetype;
  floor: number;
  t0: number;
  skin: string;
  say?: string;
}

interface Flyer {
  x0: number;
  y0: number;
  t: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  c: string;
  life: number;
}

export interface ShaftRendererOptions {
  theme?: ThemeId;
  roleLabel?: string;
  accentColor?: string;
  ghostMode?: boolean;
}

export interface ShaftRenderer {
  render(ctx: CanvasRenderingContext2D, state: BellhopState, opts?: { muted?: boolean; roleLabel?: string; accentColor?: string; ghostMode?: boolean }): void;
  setTheme(theme: ThemeId): void;
  resetFx(): void;
}

export function createShaftRenderer(initial: ShaftRendererOptions = {}): ShaftRenderer {
  let theme: ThemeId = initial.theme ?? 'sky';
  let defaultRole = initial.roleLabel ?? 'P1';
  let defaultAccent = initial.accentColor ?? '#00aeef';
  let defaultGhost = Boolean(initial.ghostMode);

  // Per-instance offscreen buffer & animation state (ZERO module-level mutation!)
  let off: HTMLCanvasElement | OffscreenCanvas | null = null;
  let g: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null = null;
  let T = 0;

  let walkers: Walker[] = [];
  let prevWait = new Map<number, BellhopState['waiting'][number]>();
  let prevPax = new Map<number, BellhopState['cab']['passengers'][number]>();
  let lastElapsed = 0;

  let lastT = 0;
  let shownScore = 0;
  let tipsBump = 0;
  let prevScore = 0;
  let prevCab: 'parked' | 'moving' = 'parked';
  let prevVy = 0;
  let prevHold = false;
  let flyers: Flyer[] = [];
  let puffs: Puff[] = [];
  let ripples: number[] = [];

  const P = (): Palette => (theme === 'hotel' ? HOTEL_PALETTE : SKY_PALETTE);

  function R(x: number, y: number, w: number, h: number, c: string): void {
    if (!g) return;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }

  function A(alpha: number, fn: () => void): void {
    if (!g) return;
    const prev = g.globalAlpha;
    g.globalAlpha = prev * alpha;
    fn();
    g.globalAlpha = prev;
  }

  const tw = (s: string | number, k = 1): number =>
    k === 1
      ? [...String(s)].reduce((acc, ch) => acc + (glyphM(ch)?.[0].length ?? 3) + 1, 0) - 1
      : String(s).length * 4 * k - k;

  function text(str: string | number, x: number, y: number, c: string, k = 1, align: 'left' | 'center' | 'right' = 'left'): number {
    if (!g) return 0;
    const s = String(str);
    const w = tw(s, k);
    let sx = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    g.fillStyle = c;
    const yy = Math.round(y);
    for (const ch0 of s) {
      const gm = k === 1 ? glyphM(ch0) : null;
      if (gm) {
        for (let r = 0; r < 6; r++) {
          for (let col = 0; col < gm[r].length; col++) {
            if (gm[r][col] === '#') g.fillRect(sx + col, yy + r, 1, 1);
          }
        }
        sx += gm[0].length + 1;
        continue;
      }
      const gl = FONT[ch0] ?? FONT[ch0.toUpperCase()];
      if (gl) {
        for (let i = 0; i < 15; i++) {
          if (gl[i] === '1') g.fillRect(sx + (i % 3) * k, yy + (k === 1 ? 1 : 0) + Math.floor(i / 3) * k, k, k);
        }
      }
      sx += 4 * k;
    }
    return w;
  }

  function textS(str: string | number, x: number, y: number, c: string, sc: string, k = 1, align: 'left' | 'center' | 'right' = 'left'): number {
    text(str, x, y + k, sc, k, align);
    return text(str, x, y, c, k, align);
  }

  function spr(rows: string[], pal: Record<string, string>, x: number, y: number, k = 1, outline: string | null = null): void {
    if (!g) return;
    x = Math.round(x);
    y = Math.round(y);
    if (outline) {
      g.fillStyle = outline;
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] === '.') continue;
          g.fillRect(x + (c - 1) * k, y + r * k, k, k);
          g.fillRect(x + (c + 1) * k, y + r * k, k, k);
          g.fillRect(x + c * k, y + (r - 1) * k, k, k);
          g.fillRect(x + c * k, y + (r + 1) * k, k, k);
        }
      }
    }
    for (let r = 0; r < rows.length; r++) {
      for (let c = 0; c < rows[r].length; c++) {
        const col = pal[rows[r][c]];
        if (col) {
          g.fillStyle = col;
          g.fillRect(x + c * k, y + r * k, k, k);
        }
      }
    }
  }

  function disc(cx: number, cy: number, r: number, c: string): void {
    if (!g) return;
    g.fillStyle = c;
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
      g.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
    }
  }

  function ring(cx: number, cy: number, r: number, c: string): void {
    if (!g) return;
    g.fillStyle = c;
    const n = Math.max(12, Math.round(r * 7));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
    }
  }

  function line(x0: number, y0: number, x1: number, y1: number, c: string): void {
    if (!g) return;
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    g.fillStyle = c;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * e;
      if (e2 >= dy) {
        e += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        e += dx;
        y0 += sy;
      }
    }
  }

  function pill(x: number, y: number, w: number, h: number, fill: string, border: string): void {
    R(x + 1, y, w - 2, h, border);
    R(x, y + 1, w, h - 2, border);
    R(x + 1, y + 1, w - 2, h - 2, fill);
  }

  function person(
    hat: GuestArchetype['hat'],
    coat: string,
    accent: string,
    skin: string,
    x: number,
    y: number,
    opts: { walk?: boolean; angry?: boolean; dress?: boolean; k?: number } = {},
  ): void {
    const C = P();
    const k = opts.k ?? 1;
    const body = opts.dress ? BODY_DRESS : opts.walk ? BODY_WALK : BODY;
    const rows = HATS[hat].concat(body);
    const pal = { k: C.ink, a: accent, c: coat, s: opts.angry ? '#e8907a' : skin, e: C.ink, w: C.white, h: C.hair, p: C.pants };
    spr(rows, pal, x - 4 * k, y - 16 * k, k, C.ink);
  }

  function wallpaper(x: number, y: number, w: number, h: number, base: string, step = 5): void {
    R(x, y, w, h, base);
    const d = sh(base, -0.05);
    for (let i = x + 2; i < x + w; i += step) R(i, y, 1, h, d);
  }

  function landing(meta: { floor: number; wall: string; trim: string }, fy: number, state: BellhopState): void {
    const C = P();
    const top = fy - 48;
    wallpaper(0, top, SHAFT_L - 2, 48, sh(meta.wall, -0.03));
    R(0, top, SHAFT_L, 1, C.ink);
    R(0, top + 1, SHAFT_L, 2, meta.trim);
    R(0, top + 3, SHAFT_L, 1, C.brass);
    R(0, fy - 14, SHAFT_L - 2, 1, C.brass);
    R(0, fy - 13, SHAFT_L - 2, 10, C.woodL);
    for (let i = 2; i < SHAFT_L - 4; i += 9) {
      R(i, fy - 11, 7, 6, C.wood);
      R(i, fy - 11, 7, 1, sh(C.wood, -0.3));
    }
    R(0, fy - 3, SHAFT_L - 2, 3, C.primary);
    for (let i = 1; i < SHAFT_L - 2; i += 4) R(i, fy - 2, 1, 1, C.gold);
    // room door
    R(3, fy - 31, 13, 28, C.woodD);
    R(4, fy - 30, 11, 27, C.wood);
    R(5, fy - 28, 9, 10, C.woodL);
    R(5, fy - 16, 9, 11, C.woodL);
    R(13, fy - 17, 1, 2, C.gold);
    // floor plaque (highlight active DROP / waiting PICK / current cab floor)
    const isDrop = state.cab.passengers.some((p) => p.dest === meta.floor);
    const isWait = state.waiting.some((g0) => g0.floor === meta.floor);
    const isCabHere = Math.abs(yToFloorFloat(state.cab.y) - meta.floor) < 0.35;
    R(3, top + 7, 13, 10, isDrop ? C.white : isWait ? C.gold : C.brass);
    R(4, top + 8, 11, 8, isDrop ? C.gold : isWait ? C.green : C.primary);
    text(meta.floor + 'F', 9.5, top + 9, isDrop ? C.ink : isWait ? C.white : C.gold, 1, 'center');
    if (isCabHere) R(17, top + 7, 2, 10, C.accent);
    // sconce
    const lit = 0.55 + 0.1 * Math.sin(T * 3 + meta.floor);
    A(lit * 0.35, () => disc(24, top + 11, 4, C.accent));
    R(23, top + 9, 3, 3, C.cream);
    R(23, top + 12, 3, 1, C.brass);
    R(24, top + 13, 1, 3, C.brassD);
    // call panel
    const waiting = state.waiting.some((g0) => g0.floor === meta.floor);
    R(54, fy - 24, 4, 8, C.brassD);
    R(55, fy - 23, 2, 2, waiting && Math.floor(T * 4) % 2 ? C.gold : C.ink2);
    R(55, fy - 20, 2, 2, C.ink2);
    R(SHAFT_L - 2, top, 2, 48, C.brassD);
    R(SHAFT_L - 2, top, 1, 48, C.brass);
  }

  function roomBase(meta: { wall: string; trim: string }, fy: number, wall: string, stripes = true): void {
    const C = P();
    const top = fy - 48;
    if (stripes) wallpaper(SHAFT_R, top, W - SHAFT_R, 48, wall);
    else R(SHAFT_R, top, W - SHAFT_R, 48, wall);
    R(SHAFT_R, top, W - SHAFT_R, 1, C.ink);
    R(SHAFT_R, top + 1, W - SHAFT_R, 2, meta.trim);
    R(SHAFT_R, top + 3, W - SHAFT_R, 1, C.brass);
  }

  function roomTail(meta: { name: string; trim: string }, fy: number, floorCol: string): void {
    const C = P();
    const top = fy - 48;
    A(0.08, () => R(SHAFT_R, top + 4, W - SHAFT_R, 40, C.ink));
    R(SHAFT_R, fy - 4, W - SHAFT_R, 1, sh(meta.trim, -0.25));
    R(SHAFT_R, fy - 3, W - SHAFT_R, 3, floorCol);
    for (let i = SHAFT_R + 3; i < W; i += 7) R(i, fy - 3, 1, 3, sh(floorCol, -0.2));
    const lw = tw(meta.name);
    R(SHAFT_R + 3, top + 5, lw + 4, 9, C.ink);
    R(SHAFT_R + 4, top + 5, lw + 2, 8, meta.trim);
    text(meta.name, SHAFT_R + 5, top + 6, C.cream);
    R(SHAFT_R, top, 2, 48, C.brassD);
    R(SHAFT_R + 1, top, 1, 48, C.brass);
  }

  function drawLobby(meta: { name: string; wall: string; trim: string }, fy: number, state: BellhopState): void {
    const C = P();
    const top = fy - 48;
    roomBase(meta, fy, meta.wall);
    R(150, top + 4, 1, 6, C.brassD);
    R(145, top + 10, 11, 2, C.brass);
    for (let i = 0; i < 5; i++) {
      const tw0 = (Math.floor(T * 5) + i) % 4 === 0;
      R(146 + i * 2, top + 12, 1, 2, tw0 ? C.white : C.gold);
    }
    A(0.18, () => disc(150, top + 12, 7, C.accent));
    R(158, top + 17, 17, 10, C.woodD);
    R(159, top + 18, 15, 8, C.wood);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) R(160 + c * 4, top + 19 + r * 4, 1, 2, C.gold);
    const sway = Math.round(Math.sin(T * 1.3));
    spr(['...l...l..', '.ll.l.ll..', 'l..lll..l.', '...lLl....', '..l.L.l...', '....L.....', '....L.....'], { l: C.leaf, L: C.leafD }, 122 + sway, fy - 22);
    R(123, fy - 15, 8, 1, C.terra);
    R(124, fy - 14, 6, 10, C.terra);
    R(124, fy - 11, 6, 1, sh(C.terra, -0.3));
    R(136, fy - 16, 40, 2, C.brass);
    R(137, fy - 14, 38, 10, C.wood);
    for (let i = 139; i < 173; i += 6) R(i, fy - 13, 4, 8, C.woodL);
    const hop = state.flashKind === 'bell' && state.flashTimer > 0 ? 1 : 0;
    R(146, fy - 18 - hop, 5, 2, C.gold);
    R(148, fy - 19 - hop, 1, 1, C.gold);
    R(145, fy - 17, 7, 1, C.brassD);
    roomTail(meta, fy, C.primaryD);
  }

  function drawCafe(meta: { name: string; wall: string; trim: string }, fy: number): void {
    const C = P();
    const top = fy - 48;
    roomBase(meta, fy, meta.wall);
    for (const lx of [134, 164]) {
      R(lx, top + 4, 1, 5, C.ink);
      R(lx - 3, top + 9, 7, 2, theme === 'sky' ? C.brass : C.green);
      R(lx - 2, top + 11, 5, 1, C.gold);
      A(0.2, () => disc(lx, top + 14, 4, C.accent));
    }
    R(139, top + 15, 24, 12, C.woodD);
    R(140, top + 16, 22, 10, C.ink2);
    text(theme === 'sky' ? 'CAFE' : 'CAKE', 151, top + 17, C.cream, 1, 'center');
    R(143, top + 24, 9, 1, theme === 'sky' ? C.sky : C.pink);
    R(154, top + 24, 5, 1, C.gold);
    R(123, fy - 13, 52, 10, C.woodL);
    R(123, fy - 13, 52, 1, C.brass);
    for (let i = 126; i < 172; i += 8) R(i, fy - 11, 6, 6, C.wood);
    A(0.55, () => R(123, fy - 23, 52, 10, C.skyL));
    R(123, fy - 24, 52, 1, C.cream);
    R(123, fy - 23, 1, 10, C.cream);
    R(174, fy - 23, 1, 10, C.cream);
    R(126, fy - 18, 7, 4, theme === 'sky' ? C.sky : C.pink);
    R(126, fy - 19, 7, 1, C.cream);
    R(129, fy - 20, 1, 1, C.gold);
    R(136, fy - 18, 7, 4, C.choc);
    R(136, fy - 19, 7, 1, sh(C.choc, 0.3));
    const mac = [theme === 'sky' ? C.sky : C.pink, C.greenL, C.gold, C.cream2];
    for (let i = 0; i < 4; i++) R(146 + i * 3, fy - 16, 2, 2, mac[i]);
    R(166, fy - 19, 6, 5, C.cream);
    R(166, fy - 19, 6, 1, C.white);
    R(168, fy - 27, 3, 3, C.white);
    R(171, fy - 26, 1, 1, C.white);
    R(167, fy - 24, 5, 1, C.cream2);
    for (let i = 0; i < 3; i++) {
      const p = (T * 0.8 + i / 3) % 1;
      A(1 - p, () => R(169 + Math.round(Math.sin(T * 3 + i * 2)), fy - 29 - Math.round(p * 9), 1, 1, C.white));
    }
    roomTail(meta, fy, C.woodL);
  }

  function drawPartyRoom(meta: { name: string; wall: string; trim: string }, fy: number): void {
    const C = P();
    const top = fy - 48;
    roomBase(meta, fy, theme === 'sky' ? C.purpleD : HOTEL_PALETTE.purpleD);
    A(0.12 + 0.03 * Math.sin(T * 2), () => {
      for (let y = top + 4; y < fy - 3; y++) {
        const hw = 3 + (y - top) * 0.33;
        R(150 - hw, y, hw * 2, 1, theme === 'sky' ? C.skyL : C.cream);
      }
    });
    if (theme === 'sky') {
      // Big booth watch-party screen + cheering casters
      R(124, top + 14, 34, 18, C.ink);
      R(125, top + 15, 32, 16, '#08203e');
      for (let i = 0; i < 6; i++) {
        const bh = 3 + ((Math.floor(T * 6) + i * 3) % 8);
        R(128 + i * 4, top + 29 - bh, 3, bh, i % 2 ? C.sky : C.gold);
      }
      const beat = Math.floor(T * 2.5) % 2;
      person('fedora', C.primary, C.sky, SKINS[2], 164, fy - 3 - beat);
      for (let i = 0; i < 3; i++) {
        const p = (T * 0.55 + i / 3) % 1;
        A(1 - p, () => spr(NOTE, { k: C.gold }, 158 + i * 5, fy - 22 - Math.round(p * 16)));
      }
    } else {
      R(122, fy - 14, 22, 6, C.ink);
      line(122, fy - 14, 137, fy - 25, C.ink);
      line(123, fy - 14, 138, fy - 25, C.ink);
      R(124, fy - 9, 18, 2, C.cream);
      for (let i = 125; i < 142; i += 2) R(i, fy - 9, 1, 1, C.ink);
      R(124, fy - 8, 1, 5, C.ink);
      R(141, fy - 8, 1, 5, C.ink);
      const beat = Math.floor(T * 2.2) % 2;
      person('fedora', C.purple, C.gold, SKINS[2], 152, fy - 3 - beat);
      R(155, fy - 13 - beat, 2, 1, C.gold);
      R(156, fy - 12 - beat, 1, 4, C.gold);
      R(155, fy - 8 - beat, 3, 1, C.gold);
      for (let i = 0; i < 3; i++) {
        const p = (T * 0.45 + i / 3) % 1;
        A(1 - p, () => spr(NOTE, { k: C.gold }, 160 + i * 4 + Math.round(Math.sin(T * 2 + i) * 2), fy - 22 - Math.round(p * 18)));
      }
    }
    R(163, fy - 11, 12, 1, C.woodL);
    R(168, fy - 10, 2, 7, C.wood);
    R(166, fy - 4, 6, 1, C.wood);
    R(169, fy - 14, 1, 3, C.cream);
    R(169, fy - 15 - (Math.floor(T * 8) % 2), 1, 1, C.gold);
    roomTail(meta, fy, C.primaryD);
  }

  function drawLounge(meta: { name: string; wall: string; trim: string }, fy: number): void {
    const C = P();
    const top = fy - 48;
    roomBase(meta, fy, meta.wall);
    R(123, top + 12, 22, 25, C.white);
    R(125, top + 14, 18, 22, C.sky);
    R(126, top + 12, 16, 1, C.sky);
    R(125, top + 13, 18, 1, C.skyL);
    R(133, top + 14, 1, 22, C.white);
    R(125, top + 24, 18, 1, C.white);
    spr(CLOUD.slice(0, 3), { w: C.skyL }, 127, top + 17);
    const bx = 125 + ((T * 7) % 22);
    if (bx < 141) spr(Math.floor(T * 6) % 2 ? FLY_A : FLY_B, { g: C.ink2 }, bx, top + 20 + Math.round(Math.sin(T * 3)));
    // Birdcage / trophy case
    R(160, top + 4, 1, 7, C.brassD);
    R(156, top + 12, 9, 1, C.brass);
    R(154, top + 13, 13, 1, C.brass);
    for (let x = 153; x <= 167; x += 2) R(x, top + 14, 1, 17, C.brass);
    R(152, top + 31, 17, 2, C.brassD);
    R(152, top + 30, 17, 1, C.gold);
    const hopX = Math.floor(T * 1.5) % 2 ? 156 : 161;
    spr(Math.floor(T * 4) % 2 ? BIRD_A : BIRD_B, { r: theme === 'sky' ? C.sky : C.red, o: C.orange, g: C.green, y: C.gold }, hopX, top + 20 - (Math.floor(T * 3) % 2));
    spr(['l.l.l.l', '.lLlLl.', 'l.lLl.l', '..lLl..'], { l: C.leaf, L: C.leafD }, 170, fy - 11);
    R(171, fy - 7, 6, 4, C.terra);
    roomTail(meta, fy, C.woodL);
  }

  function skyOf(state: BellhopState) {
    if (state.phase === 'dawn') return SKY_STAGES.morning;
    if (state.boothBlitz) return isRush(state) ? SKY_STAGES.sunset : SKY_STAGES.esports;
    const n = state.phase === 'title' || state.phase === 'story' ? 1 : state.shiftNo;
    return n <= 1 ? SKY_STAGES.sunset : n === 2 ? SKY_STAGES.dusk : n < WIN_SHIFT - 2 ? SKY_STAGES.night : n < WIN_SHIFT ? SKY_STAGES.predawn : SKY_STAGES.morning;
  }

  function drawTerrace(meta: { name: string; wall: string; trim: string }, fy: number, state: BellhopState): void {
    const C = P();
    const top = fy - 48;
    const sk = skyOf(state);
    roomBase(meta, fy, sk.bands[2], false);
    for (let y = top + 4; y < fy - 10; y++) {
      const p = (y - top) / 38;
      R(SHAFT_R, y, W - SHAFT_R, 1, sk.bands[p < 0.35 ? 0 : p < 0.6 ? 1 : 2]);
    }
    if (sk.sun) {
      disc(168, top + 24, 5, C.orange);
      disc(168, top + 24, 3, C.gold);
    } else {
      disc(166, top + 12, 4, C.cream);
      disc(168, top + 11, 3, sk.bands[0]);
    }
    if (sk.stars) {
      for (let i = 0; i < 9; i++) {
        if ((i + Math.floor(T * 2)) % 4) R(SHAFT_R + 4 + ((i * 23) % 52), top + 6 + ((i * 11) % 18), 1, 1, C.cream);
      }
    }
    if (g) {
      g.save();
      g.beginPath();
      g.rect(SHAFT_R, top + 4, W - SHAFT_R, 40);
      g.clip();
      spr(CLOUD, { w: sk.cloud }, SHAFT_R - 10 + ((T * 3) % 75), top + 9);
      spr(CLOUD, { w: sk.cloud }, SHAFT_R - 10 + ((T * 2 + 40) % 75), top + 18);
      g.restore();
    }
    const skyline = [[121, 8], [127, 12], [133, 6], [139, 15], [146, 9], [152, 18], [160, 7], [165, 11], [172, 14]];
    for (const [x, h] of skyline) {
      R(x, fy - 11 - h, 6, h, sk.city);
      if (h > 10) R(x + 2, fy - 8 - h, 1, 1, C.cream);
      if (!sk.sun) {
        for (let yy = fy - 9 - h; yy < fy - 12; yy += 3) {
          if ((x + yy) % 2) R(x + 1 + ((x + yy) % 4), yy, 1, 1, C.gold);
        }
      }
    }
    R(151, fy - 30, 1, 27, C.cream2);
    for (let r = 0; r < 6; r++) {
      const hw = 2 + r * 2;
      for (let x = -hw; x < hw; x++) R(151 + x, fy - 34 + r, 1, 1, Math.floor((x + 20) / 3) % 2 ? C.primary : C.cream);
    }
    R(144, fy - 11, 15, 1, C.white);
    R(146, fy - 10, 1, 7, C.cream2);
    R(156, fy - 10, 1, 7, C.cream2);
    R(SHAFT_R, fy - 11, W - SHAFT_R, 1, C.cream);
    for (let x = SHAFT_R + 1; x < W; x += 3) R(x, fy - 10, 1, 7, C.cream2);
    roomTail(meta, fy, C.woodL);
  }

  function drawShaft(state: BellhopState): void {
    const C = P();
    R(SHAFT_L, TOP, SHAFT_R - SHAFT_L, BOT - TOP, C.shaft);
    for (let y = TOP; y < BOT; y += 6) {
      A(0.45, () => {
        R(SHAFT_L, y, SHAFT_R - SHAFT_L, 1, C.shaft2);
        const o = (y / 6) % 2 ? 0 : 6;
        for (let x = SHAFT_L + o; x < SHAFT_R; x += 12) R(x, y + 1, 1, 5, C.shaft2);
      });
    }
    R(SHAFT_L + 2, TOP, 2, BOT - TOP, C.brassDD);
    R(SHAFT_L + 2, TOP, 1, BOT - TOP, C.brassD);
    R(SHAFT_R - 4, TOP, 2, BOT - TOP, C.brassDD);
    R(SHAFT_R - 4, TOP, 1, BOT - TOP, C.brassD);
    disc(SHAFT_CX, TOP + 3, 3, C.brassD);
    R(SHAFT_CX, TOP + 3, 1, 1, C.ink);

    const cabY = state.cab.y / S;
    const p = (BOT - cabY) / (BOT - floorY(FLOORS) / S);
    const cwy = Math.round(BOT - 20 - p * (BOT - TOP - 40));
    R(108, TOP, 1, cwy - TOP, C.brassD);
    R(105, cwy, 7, 14, C.ink2);
    R(106, cwy + 1, 5, 12, '#6b7280');
    for (let i = 0; i < 3; i++) R(106, cwy + 3 + i * 4, 5, 1, C.ink2);

    for (let f = 1; f <= FLOORS; f++) {
      const fy = Math.round(floorY(f) / S);
      R(SHAFT_L, fy, SHAFT_R - SHAFT_L, 1, sh(C.brassD, -0.2));
      if (isTargetFloor(state, f)) {
        const riding = state.cab.passengers.some((p0) => p0.dest === f);
        const gt = Math.round(tolGood(state) / S);
        const pt = Math.round(tolPerfect(state) / S);
        A(riding ? 0.46 : 0.42, () => R(SHAFT_L + 5, fy - gt, SHAFT_R - SHAFT_L - 10, gt * 2 + 1, riding ? C.gold : C.green));
        A(0.86, () => R(SHAFT_L + 5, fy - pt, SHAFT_R - SHAFT_L - 10, pt * 2 + 1, C.gold));
        R(SHAFT_L + 5, fy - pt, SHAFT_R - SHAFT_L - 10, 1, C.white);
        R(SHAFT_L + 5, fy + pt, SHAFT_R - SHAFT_L - 10, 1, C.white);
        const blink = Math.floor(T * 4) % 2;
        spr(['k..', 'kk.', 'kkk', 'kk.', 'k..'], { k: C.gold }, SHAFT_L + 5 + blink, fy - 2);
        spr(['..k', '.kk', 'kkk', '.kk', '..k'], { k: C.gold }, SHAFT_R - 8 - blink, fy - 2);
      }
      if (state.flashTimer > 0 && state.flashFloor === f) {
        const a = Math.min(0.7, state.flashTimer * 1.4);
        const col = state.flashKind === 'perfect' ? C.gold : state.flashKind === 'miss' ? C.red : C.greenL;
        A(a, () => R(SHAFT_L + 3, fy - 11, SHAFT_R - SHAFT_L - 6, 22, col));
      }
    }
  }

  function targetPills(state: BellhopState): void {
    const C = P();
    for (let f = 1; f <= FLOORS; f++) {
      if (!isTargetFloor(state, f)) continue;
      const fy = Math.round(floorY(f) / S);
      const riding = state.cab.passengers.some((p) => p.dest === f);
      const label = (riding ? 'DROP ' : 'PICK ') + f + 'F';
      const w = tw(label) + 6;
      pill(SHAFT_CX - Math.floor(w / 2), fy - 5, w, 10, C.ink, C.gold);
      text(label, SHAFT_CX, fy - 3, C.gold, 1, 'center');
    }
  }

  function waitingGuest(g0: BellhopState['waiting'][number], state: BellhopState): void {
    const C = P();
    const fy = Math.round(floorY(g0.floor) / S);
    const pct = Math.max(0, Math.min(1, g0.patience / g0.maxPatience));
    const angry = pct < 0.3;
    const bob = Math.round(Math.sin(state.elapsed * 4.2 + g0.bobSeed));
    const jitter = angry && Math.floor(T * 12) % 2 ? 1 : 0;
    const skin = SKINS[Math.floor(g0.bobSeed * 10) % 3];
    const a = g0.arch;
    person(a.hat, a.coat, a.accent, skin, 40 + jitter, fy - 3 + Math.min(0, bob), { dress: a.dress, angry });
    if (g0.heavy) spr(SUITCASE, { k: C.ink, o: C.orange, b: C.brass }, 49 + jitter, fy - 9);
    if (g0.critic) {
      pill(2, fy - 46, 18, 15, Math.floor(T * 3) % 2 ? C.primary : C.ink2, C.gold);
      spr(STAR, { g: C.gold }, 6, fy - 42, 1, C.ink);
      pill(1, fy - 56, 30, 9, C.gold, C.primary);
      text('CRITIC', 16, fy - 55, C.primary, 1, 'center');
    }
    if (pct < 0.55) {
      const d = (T * 1.6 + g0.bobSeed) % 1;
      A(1 - d, () => R(45 + jitter, fy - 19 + Math.round(d * 6), 1, 2, C.sky));
    }
    if (angry && Math.floor(T * 3) % 2) {
      pill(44, fy - 30, 7, 10, C.cream, C.red);
      text('!', 47.5, fy - 28, C.red, 1, 'center');
    }
    const up = g0.dest > g0.floor;
    pill(21, fy - 45, 30, 13, up ? C.primary : C.teal, C.gold);
    const ax = 25;
    const ay = fy - 42;
    for (let r = 0; r < 4; r++) {
      const rr = up ? r : 3 - r;
      R(ax + 3 - rr, ay + r * 2, rr * 2 + 1, 2, C.cream);
    }
    text(g0.dest + 'F', 41, fy - 43, C.cream, 2, 'center');
    R(21, fy - 31, 30, 4, C.ink);
    R(22, fy - 30, Math.max(1, Math.round(28 * pct)), 2, pct > 0.48 ? C.greenL : pct > 0.24 ? C.gold : C.red);
  }

  function drawCab(state: BellhopState, hidden: Set<number>, isGhost: boolean): { x: number; y: number; w: number; h: number; bot: number } {
    const C = P();
    const sq = state.cab.squash;
    const w = Math.round((CAB_W / S) * (1 - sq * 0.55));
    const h = Math.round((CAB_H / S) * (1 + sq));
    const bot = Math.round(state.cab.y / S);
    const x = SHAFT_CX - Math.floor(w / 2) + 1;
    const y = bot - h;

    const wob = Math.abs(state.cab.vy) > 300 ? Math.floor(T * 30) % 2 : 0;
    R(SHAFT_CX - 8 + wob, TOP + 3, 1, y - TOP - 3, C.brassD);
    R(SHAFT_CX + 8 - wob, TOP + 3, 1, y - TOP - 3, C.brassD);

    const vy = state.cab.vy;
    if (Math.abs(vy) > 220) {
      A(Math.min(0.6, (Math.abs(vy) - 220) / 300), () => {
        for (let i = 0; i < 4; i++) {
          const sx = SHAFT_L + 6 + ((i * 37 + Math.floor(T * 60)) % (SHAFT_R - SHAFT_L - 12));
          const sy = vy < 0 ? bot + 2 + i * 3 : y - 8 - i * 3;
          if (sx < x - 1 || sx > x + w) R(sx, sy, 1, 6, C.cream);
        }
      });
    }

    A(isGhost ? 0.78 : 1, () => {
      R(x + 1, y, w - 2, h, C.ink);
      R(x, y + 1, w, h - 2, C.ink);
      R(x + 1, y + 1, w - 2, h - 2, C.cabTop);
      R(x + 3, y + 1, w - 6, 4, C.brass);
      for (let i = 0; i < 5; i++) R(SHAFT_CX - 8 + i * 4, y + 2, 1, 3, C.brassD);
      const lamp = state.cab.state === 'moving' ? (Math.floor(T * 8) % 2 ? C.white : C.gold) : C.gold;
      R(SHAFT_CX, y + 1, 2, 2, lamp);

      const ix = x + 3;
      const iy = y + 6;
      const iw = w - 6;
      const ih = h - 9;
      R(ix, iy, iw, ih, C.cream);
      R(ix, iy + Math.floor(ih / 2), iw, Math.ceil(ih / 2), C.cream2);
      R(ix, iy + Math.floor(ih / 2), iw, 1, C.brass);
      A(0.25, () => R(ix + 2, iy, iw - 4, 2, C.white));

      const floorLine = y + h - 3;
      person('pillbox', C.primary, C.gold, SKINS[0], ix + 5, floorLine);
      R(ix + 10, floorLine - 13, 4, 6, C.brassD);
      if (state.holding) line(ix + 12, floorLine - 10, ix + 12, floorLine - 15, C.ink);
      else line(ix + 12, floorLine - 10, ix + 15, floorLine - 13, C.ink);

      const pax = state.cab.passengers;
      const slots = pax.length === 1 ? [ix + iw - 12] : [ix + iw - 20, ix + iw - 9];
      pax.forEach((p, i) => {
        if (hidden.has(p.id)) return;
        const sk = SKINS[(p.id * 7) % 3];
        const px = slots[i] ?? ix + iw - 9;
        person(p.arch.hat, p.arch.coat, p.arch.accent, sk, px, floorLine, { dress: p.arch.dress });
        if (p.critic) spr(STAR, { g: C.gold }, px + 1, floorLine - 25 - (Math.floor(T * 3) % 2), 1, C.ink);
        if (p.heavy) spr(SUITCASE, { k: C.ink, o: C.orange, b: C.brass }, px - 6, floorLine - 6);
      });
      if (state.cab.jammed) {
        const jg = Math.round(Math.sin(state.elapsed * 32));
        spr(SUITCASE, { k: C.ink, o: C.orange, b: C.brass }, ix + 14 + jg, floorLine - 6);
      }

      const slide = Math.round((1 - state.cab.doorOpen) * (iw / 2));
      if (slide > 1) {
        for (const [sx] of [[ix], [ix + iw - slide]]) {
          A(0.12, () => R(sx, iy, slide, ih, C.brassDD));
          for (let k = 0; k < slide; k += 5) R(sx + k, iy, 1, ih, C.brass);
        }
      }
      R(x + 2, bot - 2, w - 4, 2, C.gold);
    });

    if (state.cab.jammed) {
      const lbl = 'JAMMED! TAP';
      const bw = tw(lbl) + 6;
      pill(SHAFT_CX - Math.floor(bw / 2), y - 12, bw, 10, C.gold, C.primary);
      text(lbl, SHAFT_CX, y - 10, C.primary, 1, 'center');
    } else if (state.cab.passengers.length) {
      const lbl = '> ' + state.cab.passengers.map((p) => p.dest + 'F').join(' ');
      const big = tw(lbl, 2) + 6 <= 64;
      const bw = tw(lbl, big ? 2 : 1) + 6;
      const bh = big ? 14 : 10;
      pill(SHAFT_CX - Math.floor(bw / 2), y - bh - 2, bw, bh, C.primary, C.gold);
      text(lbl, SHAFT_CX, y - bh, C.cream, big ? 2 : 1, 'center');
    }
    return { x, y, w, h, bot };
  }

  function shaftThings(state: BellhopState): void {
    const C = P();
    if (state.phase !== 'playing' && state.phase !== 'break') return;
    for (const p of state.pickups) {
      const y = Math.round(p.y / S);
      const bob = Math.round(Math.sin(T * 4 + p.y) * 1.5);
      if (p.t > PICKUP_LIFE - 2 && Math.floor(T * 8) % 2) continue;
      A(0.3 + 0.15 * Math.sin(T * 6), () => disc(SHAFT_CX, y + bob, 7, C.gold));
      if (p.kind === 'coin') {
        const w = [5, 3, 1, 3][Math.floor(T * 8) % 4];
        R(SHAFT_CX - Math.floor(w / 2) - 1, y - 4 + bob, w + 2, 9, C.ink);
        R(SHAFT_CX - Math.floor(w / 2), y - 3 + bob, w, 7, C.gold);
        if (w > 2) R(SHAFT_CX - Math.floor(w / 2), y - 3 + bob, 1, 7, C.white);
      } else {
        spr(KEY, { k: C.ink, g: C.gold }, SHAFT_CX - 5, y - 2 + bob);
      }
    }
    const pg = state.pigeon;
    if (pg && !pg.hit) {
      const x = Math.round(pigeonX(pg) / S);
      const y = Math.round(pg.y / S) - 6;
      const rows = Math.floor(T * 10) % 2 ? PIGEON_A : PIGEON_B;
      const pal = { k: C.ink, w: '#b9b3ad', g: C.greenL, o: C.orange };
      spr(pg.dir > 0 ? rows : rows.map((r) => [...r].reverse().join('')), pal, x - 9, y, 2);
    }
  }

  function eventWorld(state: BellhopState): void {
    const C = P();
    const ev = state.event;
    if (!ev || state.phase !== 'playing') return;
    if (ev.kind === 'blackout') {
      const flick = ev.t < 0.6 ? (Math.floor(ev.t * 20) % 2 ? 0.2 : 0.85) : 0.86;
      A(flick, () => R(0, TOP, W, BOT - TOP, '#0b0807'));
      for (let f = 1; f <= FLOORS; f++) {
        if (!isTargetFloor(state, f)) continue;
        const fy = Math.round(floorY(f) / S);
        const pt = Math.round(tolPerfect(state) / S);
        A(0.75 + 0.2 * Math.sin(T * 8), () => R(SHAFT_L + 5, fy - pt, SHAFT_R - SHAFT_L - 10, pt * 2 + 1, C.gold));
      }
    }
    if ((ev.kind === 'party' || ev.kind === 'gala') && ev.floor) {
      const fy = Math.round(floorY(ev.floor) / S);
      const top = fy - 44;
      const hue = [C.pink, C.gold, C.greenL, C.sky][Math.floor(T * 6) % 4];
      A(0.38, () => R(SHAFT_R + 1, top, W - SHAFT_R - 1, 44, hue));
      for (let i = 0; i < 14; i++) {
        const cx = SHAFT_R + 3 + ((i * 37 + Math.floor(T * 30)) % (W - SHAFT_R - 6));
        const cy = top + ((i * 13 + Math.floor(T * 40) * (1 + (i % 3))) % 42);
        R(cx, cy, 1, 2, [C.pink, C.gold, C.greenL, C.red][i % 4]);
      }
      pill(W - 34, top + 14, 32, 12, C.gold, C.primary);
      text(ev.kind === 'gala' ? 'GALA' : 'PARTY', W - 18, top + 15, C.primary, 1, 'center');
      pill(W - 26, top + 27, 18, 10, C.primary, C.gold);
      text('x3', W - 17, top + 28, C.gold, 1, 'center');
    }
  }

  function trackWalkers(state: BellhopState): void {
    if (state.phase === 'title' || state.elapsed < lastElapsed) {
      walkers = [];
      prevWait = new Map();
      prevPax = new Map();
    }
    lastElapsed = state.elapsed;
    const paxNow = new Map(state.cab.passengers.map((p) => [p.id, p]));
    const waitNow = new Map(state.waiting.map((g0) => [g0.id, g0]));
    for (const [id, g0] of prevWait) {
      if (waitNow.has(id)) continue;
      const boarded = paxNow.has(id);
      walkers.push({
        id,
        kind: boarded ? 'in' : 'huff',
        arch: g0.arch,
        floor: g0.floor,
        t0: T,
        skin: boarded ? SKINS[(id * 7) % 3] : SKINS[Math.floor(g0.bobSeed * 10) % 3],
      });
    }
    for (const [id, p] of prevPax) {
      if (paxNow.has(id)) continue;
      walkers.push({
        id,
        kind: 'out',
        arch: p.arch,
        floor: state.cab.parkedFloor,
        t0: T,
        skin: SKINS[(id * 7) % 3],
        say: state.flashKind === 'perfect' ? 'BRAVO!' : 'THANKS!',
      });
    }
    prevWait = waitNow;
    prevPax = paxNow;
    walkers = walkers.filter((w) => T - w.t0 < (w.kind === 'in' ? 0.42 : w.kind === 'out' ? 0.75 : 0.85));
  }

  function drawWalkers(box: { x: number; w: number; bot: number }): void {
    const C = P();
    for (const w of walkers) {
      const len = w.kind === 'in' ? 0.42 : w.kind === 'out' ? 0.75 : 0.85;
      const p = Math.max(0, Math.min(1, (T - w.t0) / len));
      const fy = Math.round(floorY(w.floor) / S);
      let x = 40;
      let y = fy - 3;
      const say = w.kind === 'huff' ? 'HMPH!' : w.say;
      if (w.kind === 'in') {
        x = 40 + (box.x + box.w - 15 - 40) * p;
        y = box.bot - 3;
      } else if (w.kind === 'out') {
        x = box.x + box.w - 15 + (9 - (box.x + box.w - 15)) * p;
      } else {
        x = 40 - 54 * p;
      }
      const a = w.kind === 'in' ? 1 : 1 - Math.max(0, Math.min(1, (p - 0.8) / 0.2));
      A(a, () => {
        person(w.arch.hat, w.arch.coat, w.arch.accent, w.skin, Math.round(x), y - (Math.floor((T - w.t0) * 10) % 2), {
          walk: !w.arch.dress && Math.floor((T - w.t0) * 10) % 2 === 0,
          dress: w.arch.dress,
          angry: w.kind === 'huff',
        });
        if (say) {
          const bw = tw(say) + 6;
          const bx = Math.max(1, Math.min(SHAFT_L - bw, Math.round(x) - Math.floor(bw / 2)));
          pill(bx, y - 32, bw, 10, C.cream, w.kind === 'huff' ? C.red : C.primary);
          text(say, bx + bw / 2, y - 30, w.kind === 'huff' ? C.red : C.primary, 1, 'center');
        }
      });
    }
  }

  function motionFx(state: BellhopState, box: { x: number; y: number; w: number; h: number; bot: number }, dt: number): void {
    const C = P();
    if (state.score < prevScore || state.phase === 'title') {
      shownScore = state.score;
      flyers = [];
    } else if (state.score > prevScore) {
      const n = Math.max(1, Math.min(6, Math.ceil((state.score - prevScore) / 60)));
      for (let i = 0; i < n; i++) flyers.push({ x0: SHAFT_CX + (i % 3) * 4 - 4, y0: box.y + box.h / 2, t: -i * 0.05 });
    }
    prevScore = state.score;
    const landed = flyers.length === 0;
    if (landed || state.score < shownScore) shownScore += (state.score - shownScore) * Math.min(1, dt * 8);
    if (Math.abs(state.score - shownScore) < 1) shownScore = state.score;
    tipsBump = Math.max(0, tipsBump - dt);
    for (const f of flyers) f.t += dt;
    flyers = flyers.filter((f) => {
      if (f.t >= 0.55) {
        tipsBump = 0.25;
        return false;
      }
      return true;
    });
    for (const f of flyers) {
      if (f.t < 0) continue;
      const p = f.t / 0.55;
      const e = p * p * (3 - 2 * p);
      const x = f.x0 + (14 - f.x0) * e;
      const y = f.y0 + (14 - f.y0) * e - Math.sin(p * Math.PI) * 30;
      const cx = Math.round(x);
      const cy = Math.round(y);
      const wv = [5, 3, 1, 3][Math.floor((f.t + 1) * 14) % 4];
      R(cx - Math.floor(wv / 2) - 1, cy - 4, wv + 2, 9, C.ink);
      R(cx - Math.floor(wv / 2), cy - 3, wv, 7, C.gold);
    }

    if (state.phase === 'playing') {
      if (prevCab === 'moving' && state.cab.state === 'parked') {
        for (let i = 0; i < 8; i++) {
          puffs.push({
            x: box.x + (i < 4 ? 2 : box.w - 2),
            y: box.bot - 1,
            vx: (i < 4 ? -1 : 1) * (8 + (i % 4) * 7),
            vy: -4 - (i % 3) * 4,
            t: 0,
            c: C.cream2,
            life: 0.45,
          });
        }
      }
      const atEnd = state.cab.y <= floorY(FLOORS) + 0.5 || state.cab.y >= floorY(1) - 0.5;
      if (atEnd && Math.abs(prevVy) > 150 && Math.abs(state.cab.vy) < 1) {
        const yy = state.cab.y <= floorY(FLOORS) + 0.5 ? box.y : box.bot;
        for (let i = 0; i < 10; i++) {
          puffs.push({
            x: SHAFT_CX + (i - 5) * 4,
            y: yy,
            vx: (i - 5) * 9,
            vy: (yy === box.y ? 1 : -1) * (10 + (i % 3) * 8),
            t: 0,
            c: i % 2 ? C.gold : C.white,
            life: 0.3,
          });
        }
      }
    }
    prevCab = state.cab.state;
    prevVy = state.cab.vy;
    for (const p of puffs) {
      p.t += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 30 * dt;
    }
    puffs = puffs.filter((p) => p.t < p.life);
    for (const p of puffs) A(1 - p.t / p.life, () => R(Math.round(p.x), Math.round(p.y), 2, 1, p.c));
  }

  function fx(state: BellhopState, box: { x: number; y: number; w: number; h: number }): void {
    const C = P();
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      const px = Math.round(pt.x / S);
      const py = Math.round(pt.y / S);
      A(a, () => {
        if (pt.kind === 'star') {
          R(px - 1, py, 3, 1, pt.color);
          R(px, py - 1, 1, 3, pt.color);
          R(px, py, 1, 1, C.white);
        } else if (pt.kind === 'coin') {
          R(px - 1, py - 1, 3, 3, C.ink);
          R(px, py - 1, 1, 3, C.gold);
          R(px - 1, py, 3, 1, C.gold);
        } else {
          R(px, py, pt.size > 6 ? 2 : 1, pt.size > 6 ? 2 : 1, pt.color);
        }
      });
    }
    if (state.flashKind === 'perfect' && state.flashTimer > 0) {
      const p = 1 - state.flashTimer / 0.55;
      A(1 - p, () => {
        ring(SHAFT_CX, box.y + box.h / 2, 8 + p * 40, C.gold);
        ring(SHAFT_CX, box.y + box.h / 2, 4 + p * 26, C.white);
      });
      const yy = box.y - 26 - Math.round(p * 6);
      A(Math.min(1, state.flashTimer * 4), () => textS('DING!', SHAFT_CX, yy, C.gold, C.primaryD, 3, 'center'));
    }
    // Pin only the latest transient feedback toast in a single ceiling row above all cabs/targets
    const latestPop = state.popups[state.popups.length - 1];
    if (latestPop) {
      const a = Math.min(1, latestPop.life * 2);
      const txt = latestPop.text.replace('♥', '<3').replace('→', '>');
      const w = tw(txt) + 6;
      const x = Math.max(2, Math.min(W - 2 - w, Math.round(SHAFT_CX - w / 2)));
      const py = TOP + 1;
      A(a, () => {
        pill(x, py, w, 10, C.cream, latestPop.color);
        text(txt, x + 3, py + 2, latestPop.color);
      });
    }
  }

  function hud(state: BellhopState, roleLabel: string, accentColor: string, ghostMode: boolean): void {
    const C = P();
    R(0, 0, W, TOP, C.primary);
    for (let x = 2; x < W; x += 6) R(x, 1, 2, 1, C.primaryL);
    R(0, TOP - 3, W, 1, C.gold);
    R(0, TOP - 2, W, 2, C.brassD);

    // Always display exact live score with 2px separation from role label and 1px clearance above gold border
    text(state.boothBlitz ? roleLabel : 'TIPS', 4, 1, state.boothBlitz ? accentColor : C.gold);
    textS('$' + state.score, 4, 9, tipsBump > 0 && Math.floor(T * 20) % 2 ? C.gold : C.cream, C.primaryD, 2);

    const mult = Math.min(4, 1 + Math.floor(state.combo / 2));
    const hot = state.combo >= 2;
    const rush = isRush(state);
    pill(64, 3, 46, 17, hot ? C.gold : rush ? C.orange : C.primaryD, hot || rush ? C.white : C.primaryL);
    text(hot ? 'STREAK ' + state.combo : rush ? 'RUSH 2X' : 'COMBO', 87, 4, hot ? C.primaryD : rush ? C.ink : C.gold, 1, 'center');
    text('x' + mult * (rush ? 2 : 1), 87, 11, hot ? C.ink : C.cream, 1, 'center');

    if (state.boothBlitz) {
      const rem = Math.max(0, BOOTH_BLITZ_SECONDS - state.elapsed);
      if (ghostMode) {
        pill(116, 4, 60, 15, C.primaryD, '#38bdf8');
        text('GHOST', 146, 8, '#7dd3fc', 1, 'center');
      } else {
        pill(116, 4, 60, 15, rem <= 10 ? '#7f1d1d' : C.primaryD, rem <= 10 ? C.red : C.gold);
        text(rem.toFixed(1) + 'S', 146, 8, rem <= 10 ? '#fca5a5' : C.cream, 1, 'center');
      }
      if (state.walkouts > 0) {
        R(0, TOP - 3, Math.min(W, state.walkouts * 18), 1, C.red);
      }
      if (rush) {
        R(0, TOP - 3, W, 1, Math.floor(T * 8) % 2 ? C.white : C.orange);
      }
    } else {
      if (state.event && state.phase === 'playing') {
        const left = Math.max(0, 1 - state.event.t / 12);
        R(0, TOP - 3, Math.round(W * left), 1, Math.floor(T * 6) % 2 ? C.white : C.orange);
      }
      for (let i = 0; i < state.maxHearts; i++) {
        const alive = i < state.hearts;
        const pulse = alive && state.hearts === 1 && Math.floor(T * 4) % 2;
        spr(HEART, { k: C.ink, f: alive ? (pulse ? C.white : C.gold) : C.primaryD }, 118 + i * 10, 7);
      }
      if (state.goldKey) spr(KEY, { k: C.ink, g: Math.floor(T * 4) % 2 ? C.white : C.gold }, 118 + state.maxHearts * 10, 8);
    }
  }

  function consolePanel(state: BellhopState, roleLabel: string): void {
    const C = P();
    R(0, BOT, W, H - BOT, C.consoleBg);
    R(0, BOT, W, 1, C.gold);
    R(0, BOT + 1, W, 1, C.brassD);
    for (let x = 0; x < W; x += 8) R(x, H - 3, 4, 1, C.consoleStripe);

    const dx = 29;
    const dy = 297;
    disc(dx, dy, 21, C.brassD);
    disc(dx, dy, 19, C.cream);
    R(dx - 22, dy + 2, 45, 22, C.consoleBg);
    R(dx - 21, dy + 2, 43, 2, C.brass);
    const ff = yToFloorFloat(state.cab.y);
    for (let f = 1; f <= FLOORS; f++) {
      const a = Math.PI * 1.08 + ((f - 1) / (FLOORS - 1)) * (Math.PI * 0.84);
      const near = Math.abs(ff - f) < 0.3;
      text(String(f), dx + Math.cos(a) * 13.5, dy + Math.sin(a) * 13.5 - 2, near ? C.primary : C.ink, 1, 'center');
    }
    const na = Math.PI * 1.08 + ((ff - 1) / (FLOORS - 1)) * (Math.PI * 0.84);
    line(dx, dy, dx + Math.cos(na) * 6.5, dy + Math.sin(na) * 6.5, C.primary);
    disc(dx, dy, 2, C.brass);
    text('FL ' + Math.round(ff) + 'F', dx, dy + 6, C.gold, 1, 'center');

    const bx = 94;
    const by = 292;
    const press = Math.round(state.buttonDepress * 2);
    const isPassive = roleLabel === 'BOT' || roleLabel === 'GHOST' || roleLabel === 'AI-1' || roleLabel === 'AI-2';

    if (isPassive) {
      disc(bx, by + 1, 21, C.brassDD);
      disc(bx, by + 1, 19, C.ink2);
      const top = roleLabel === 'GHOST' ? 'GHOST' : 'AUTO';
      const sub = state.holding ? 'HOIST' : 'GLIDE';
      text(top, bx, by - 5, '#7dd3fc', 1, 'center');
      text(sub, bx, by + 4, '#cbd5e1', 1, 'center');
    } else {
      if (state.phase !== 'playing' || state.cab.state === 'parked') {
        A(0.25 + 0.2 * Math.sin(T * 5), () => disc(bx, by + 1, 27, C.btnGlow));
      }
      const faceCol = theme === 'sky'
        ? (state.holding ? '#082f49' : '#0c4a6e')
        : (state.holding ? '#4a1018' : '#7c1d26');
      disc(bx, by + 2, 24, C.ink);
      disc(bx, by + 2, 23, C.brassDD);
      disc(bx, by + 2 + press, 21, state.holding ? C.btnDown : C.brassD);
      disc(bx, by + press, 20, faceCol);
      R(bx - 5, by - 16 + press, 10, 2, C.white);

      let top = 'HOLD';
      let sub = 'TO HOIST';
      if (state.phase === 'gameover') {
        top = 'DONE';
        sub = 'FINISH';
      } else if (state.phase === 'dawn') {
        top = 'HOLD';
        sub = 'OVERTIME';
      } else if (state.phase === 'break') {
        top = 'TAP';
        sub = 'TO STOP';
      } else if (state.phase === 'story') {
        top = state.story && state.story.page < STORY_PAGES - 1 ? 'TAP' : 'HOLD';
        sub = state.story && state.story.page < STORY_PAGES - 1 ? 'NEXT' : 'START';
      } else if (state.cab.state === 'parked') {
        top = 'TAP';
        sub = state.cab.jammed ? 'BELL!' : 'OR HOLD';
      } else if (state.holding) {
        top = 'LET GO';
        sub = 'ON GOLD';
      }
      const k = tw(top, 2) <= 34 ? 2 : 1;
      text(top, bx, by - 7 + press, C.white, k, 'center');
      text(sub, bx, by + 5 + press, C.gold, 1, 'center');
    }

    pill(126, 272, 50, 40, C.ink2, C.brassD);
    if (state.boothBlitz) {
      text('VIP ' + state.deliveries, 151, 276, C.gold, 1, 'center');
      text('PERF ' + state.perfectLandings, 151, 285, C.cream, 1, 'center');
      text('MISS ' + state.walkouts, 151, 294, state.walkouts > 0 ? '#fca5a5' : C.cream2, 1, 'center');
      text('SEAT ' + state.cab.passengers.length + '/' + maxCapacity(state), 151, 303, C.accent, 1, 'center');
    } else {
      text(clockLabel(state.phase === 'dawn' ? WIN_SHIFT : state.shiftNo), 151, 276, C.gold, 1, 'center');
      text('CAB ' + maxCapacity(state) + ' VIP', 151, 285, C.cream, 1, 'center');
      const toGo = WIN_SHIFT - state.shiftNo;
      text(state.sunrise ? 'OVERTIME' : 'DAWN ' + toGo + 'H', 151, 294, state.sunrise ? C.orange : C.cream2, 1, 'center');
      for (let i = 0; i < 3; i++) R(137 + i * 10, 303, 6, 4, i < currentPhaseTier(state) ? C.gold : C.brassDD);
    }
  }

  function buttonFx(state: BellhopState, dt: number, roleLabel: string): void {
    const C = P();
    const isPassive = roleLabel === 'BOT' || roleLabel === 'GHOST' || roleLabel === 'AI-1' || roleLabel === 'AI-2';
    if (isPassive) {
      ripples = [];
      prevHold = state.holding;
      return;
    }
    const bx = 94;
    const by = 293;
    if (state.holding && !prevHold) ripples.push(0);
    prevHold = state.holding;
    ripples = ripples.map((t) => t + dt).filter((t) => t < 0.4);
    for (const t of ripples) A(1 - t / 0.4, () => ring(bx, by, 21 + t * 14, C.accent));
  }

  function banner(state: BellhopState): void {
    const C = P();
    const b = state.banner;
    if (!b || state.phase !== 'playing') return;
    const inT = Math.min(1, b.t / 0.22);
    const outT = Math.min(1, Math.max(0, (BANNER_TIME - b.t) / 0.3));
    const ox = Math.round((1 - inT) * -W + (1 - outT) * W);
    const y = 44;
    const h = 33;
    A(0.92, () => R(ox, y, W, h, C.primaryD));
    R(ox, y, W, 1, C.gold);
    R(ox, y + h - 1, W, 1, C.gold);
    textS((b.tier >= WIN_SHIFT ? 'OVERTIME' : 'SHIFT ' + b.tier) + ' - ' + clockLabel(b.tier), ox + W / 2, y + 3, C.gold, C.ink, 2, 'center');
    spr(MANAGER, { k: C.ink, s: SKINS[0], e: C.ink, m: C.hair, c: C.ink2, w: C.cream }, ox + 5, y + 15);
    text(b.tier === 1 ? 'KEEP VIPS HAPPY TILL 6 AM!' : 'STEADY HANDS, BELLHOP.', ox + W / 2 + 6, y + 20, C.cream, 1, 'center');
  }

  function missionLabel(m: Mission): string {
    return { perfect: 'PERFECT x' + m.goal, deliver: 'DELIVER ' + m.goal, nomiss: 'NO WALKOUT', coins: 'COINS x' + m.goal, streak: 'STREAK ' + m.goal + 'x' }[m.kind];
  }

  function missionPill(state: BellhopState): void {
    const C = P();
    const m = state.mission;
    if (!m || state.phase !== 'playing' || state.banner) return;
    const head = m.done ? 'DONE! +$' + MISSION_TIPS : m.failed ? 'MISSED' : m.kind === 'nomiss' ? 'MISSION' : 'MISSION ' + m.n + '/' + m.goal;
    const x = SHAFT_R + 2;
    const w = W - x - 1;
    A(m.failed ? 0.6 : 1, () => {
      pill(x, TOP + 1, w, 18, m.done ? C.green : m.failed ? C.primaryD : C.ink2, m.done ? C.greenL : C.gold);
      text(head, x + w / 2, TOP + 3, m.done ? C.white : m.failed ? C.pink : C.cream, 1, 'center');
      text(missionLabel(m), x + w / 2, TOP + 11, m.done ? C.white : m.failed ? C.pink : C.gold, 1, 'center');
    });
  }

  function shop(state: BellhopState): void {
    const C = P();
    const b = state.brk;
    if (state.phase !== 'break' || !b) return;
    A(0.62, () => R(0, TOP, W, BOT - TOP, C.ink));
    A(0.94, () => R(0, 48, W, 162, C.primaryD));
    R(0, 48, W, 1, C.gold);
    R(0, 209, W, 1, C.gold);
    textS('TIP SHOP', W / 2, 56, C.gold, C.primaryD, 2, 'center');
    text('YOUR TIPS $' + state.wallet, W / 2, 74, C.gold, 1, 'center');
    b.cards.forEach((id: UpgradeId, i: number) => {
      const up = UPGRADES[id];
      const price = b.picked === i && b.result === 'bought' ? (b.paid ?? 0) : upgradePrice(state, id);
      const x = 6 + i * 57;
      const sel = i === b.cursor;
      const y = 92 - (sel && b.picked < 0 ? 3 : 0);
      A(b.picked >= 0 && i !== b.picked ? 0.35 : 1, () => {
        if (sel) R(x - 2, y - 2, 54, 82, C.gold);
        R(x, y, 50, 78, C.cream);
        R(x + 1, y + 1, 48, 76, C.cream);
        text(up.name[0], x + 25, y + 18, C.ink, 1, 'center');
        text(up.name[1], x + 25, y + 27, C.ink, 1, 'center');
        text(up.desc, x + 25, y + 40, C.primary, 1, 'center');
        const ok = state.wallet >= price || (b.picked === i && b.result === 'bought');
        pill(x + 9, y + 56, 32, 11, ok ? C.green : C.primaryD, ok ? C.greenD : C.red);
        text('$' + price, x + 25, y + 58, ok ? C.white : C.pink, 1, 'center');
      });
    });
    text(b.picked < 0 ? 'TAP TO STOP!' : b.result === 'bought' ? 'UPGRADE INSTALLED!' : 'TOO PRICEY!', W / 2, 186, C.gold, 1, 'center');
  }

  function dawnCard(state: BellhopState): void {
    const C = P();
    if (state.phase !== 'dawn' || !state.dawn) return;
    const t = state.dawn.t;
    A(Math.min(0.42, t * 1.2), () => R(0, TOP, W, BOT - TOP, C.orange));
    const cx = 16;
    const cy = 54;
    const cw = 148;
    const ch = 136;
    R(cx - 2, cy - 2, cw + 4, ch + 4, C.ink);
    R(cx - 1, cy - 1, cw + 2, ch + 2, C.gold);
    R(cx, cy, cw, ch, C.primary);
    R(cx + 2, cy + 2, cw - 4, ch - 4, C.cream);
    text('6 AM - SUNRISE!', W / 2, cy + 8, C.brassD, 1, 'center');
    textS('SUNRISE!', W / 2, cy + 18, C.primary, C.cream2, 2, 'center');
    text('OPENING NIGHT CLEARED', W / 2, cy + 36, C.ink, 1, 'center');
    const rows: Array<[string, string]> = [
      ['TIPS', '$' + state.score],
      ['VIPS', String(state.deliveries)],
      ['PERFECTS', String(state.perfectLandings)],
      ['RAVES', String(state.raves)],
    ];
    rows.forEach(([label, val], i) => {
      if (t < 0.25 + i * 0.1) return;
      const ry = cy + 52 + i * 11;
      text(label, cx + 12, ry, C.ink2);
      text(val, cx + cw - 12, ry, C.primary, 1, 'right');
      R(cx + 12, ry + 7, cw - 24, 1, C.cream2);
    });
    for (let i = 0; i < 14; i++) {
      const px = cx + 6 + ((i * 29 + Math.floor(T * 18)) % (cw - 12));
      const py = cy + 3 + ((i * 11 + Math.floor(T * 24) * (1 + (i % 2))) % 18);
      R(px, py, 2, 2, [C.gold, C.accent, C.pink, C.greenL][i % 4]);
    }
    if (t >= DAWN_ARM && Math.floor(T * 2.5) % 2) {
      pill(30, cy + 112, 120, 14, C.primary, C.gold);
      text('HOLD = OVERTIME', W / 2, cy + 116, C.gold, 1, 'center');
    }
  }

  function hints(state: BellhopState, box: { y: number; bot: number }): void {
    const C = P();
    if (state.phase !== 'playing') return;
    if (state.cab.jammed && state.bellRings === 0) {
      const w = tw('TAP BELL!') + 6;
      pill(62 - w, BOT + 3, w, 10, C.gold, C.primary);
      text('TAP BELL!', 62 - w / 2, BOT + 5, C.primary, 1, 'center');
    } else if (state.elapsed < 10 && state.deliveries === 0 && state.holding) {
      const near = nearestCatchFloor(state);
      if (near) {
        const w = tw('LET GO!') + 6;
        const hy = box.y >= TOP + 22 ? Math.max(TOP + 4, box.y - 16) : Math.min(BOT - 12, box.bot + 4);
        pill(SHAFT_CX - Math.floor(w / 2), hy, w, 10, C.gold, C.ink);
        text('LET GO!', SHAFT_CX, hy + 2, C.ink, 1, 'center');
      }
    }
  }

  function resetFx(): void {
    walkers = [];
    prevWait = new Map();
    prevPax = new Map();
    lastElapsed = 0;
    shownScore = 0;
    prevScore = 0;
    tipsBump = 0;
    prevCab = 'parked';
    prevVy = 0;
    prevHold = false;
    flyers = [];
    puffs = [];
    ripples = [];
  }

  return {
    setTheme(next: ThemeId) {
      theme = next;
    },
    resetFx,
    render(ctx, state, opts = {}) {
      if (!off) {
        off = typeof OffscreenCanvas !== 'undefined'
          ? new OffscreenCanvas(W, H)
          : Object.assign(document.createElement('canvas'), { width: W, height: H });
        g = off.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
      }
      if (!g) return;

      const roleLabel = opts.roleLabel ?? defaultRole;
      const accentColor = opts.accentColor ?? defaultAccent;
      const ghostMode = opts.ghostMode ?? defaultGhost;

      T = (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
      const rdt = lastT === 0 ? 1 / 60 : Math.min(0.05, Math.max(0, T - lastT));
      lastT = T;

      const C = P();
      g.save();
      g.fillStyle = C.ink;
      g.fillRect(0, 0, W, H);
      if (state.shake > 0.1) {
        g.translate(Math.round((Math.random() - 0.5) * state.shake / 2), Math.round((Math.random() - 0.5) * state.shake / 2));
      }

      const floorMeta = getFloorMeta(theme);
      for (const meta of floorMeta) {
        const fy = Math.round(floorY(meta.floor) / S);
        landing(meta, fy, state);
        if (meta.floor === 1) drawLobby(meta, fy, state);
        else if (meta.floor === 2) drawCafe(meta, fy);
        else if (meta.floor === 3) drawPartyRoom(meta, fy);
        else if (meta.floor === 4) drawLounge(meta, fy);
        else drawTerrace(meta, fy, state);
      }

      drawShaft(state);
      eventWorld(state);
      shaftThings(state);
      for (const g0 of state.waiting) waitingGuest(g0, state);
      targetPills(state);
      trackWalkers(state);
      const hidden = new Set(walkers.filter((w) => w.kind === 'in').map((w) => w.id));
      const box = drawCab(state, hidden, ghostMode);
      drawWalkers(box);
      motionFx(state, box, rdt);
      fx(state, box);
      g.restore();

      hud(state, roleLabel, accentColor, ghostMode);
      consolePanel(state, roleLabel);
      buttonFx(state, rdt, roleLabel);
      hints(state, box);
      banner(state);
      missionPill(state);
      shop(state);
      dawnCard(state);

      if (ghostMode) {
        A(0.14, () => R(0, TOP, W, BOT - TOP, '#38bdf8'));
      }
      if (state.flashKind === 'perfect' && state.flashTimer > 0.42) {
        A((state.flashTimer - 0.42) * 2.2, () => R(0, 0, W, H, C.white));
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      let z = 1;
      if (state.flashKind === 'perfect' && state.flashTimer > 0.35) {
        z = 1 + 0.05 * Math.min(1, (state.flashTimer - 0.35) / 0.2);
      }
      const sw = W / z;
      const shh = H / z;
      const sx = Math.max(0, Math.min(W - sw, SHAFT_CX - sw / 2));
      const sy = Math.max(0, Math.min(H - shh, box.bot - 17 - shh / 2));
      ctx.drawImage(off as CanvasImageSource, sx, sy, sw, shh, 0, 0, ctx.canvas.width, ctx.canvas.height);
    },
  };
}
