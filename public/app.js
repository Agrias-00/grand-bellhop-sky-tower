// content/contests/2027-cloud9-jetbrains/bellhop-app/src/sim/bellhop-engine.ts
var WIDTH = 720;
var SHAFT_TOP = 96;
var SHAFT_BOTTOM = 1056;
var FLOOR_HEIGHT = 192;
var FLOORS = 5;
var CAB_H = 136;
var CAB_W = 196;
var PERFECT_TOLERANCE = 13;
var GOOD_TOLERANCE = 32;
var HOIST_ACCEL = 1650;
var GRAVITY_ACCEL = 1020;
var MAX_UP_SPEED = 460;
var MAX_DOWN_SPEED = 380;
var SHIFT_LEN_AFTER_3 = 25;
var EVENT_TIME = 12;
var BOOTH_BLITZ_SECONDS = 60;
var FINAL_RUSH_AT = 40;
var WALKOUT_PENALTY = 150;
var WIN_SHIFT = 11;
var DAWN_ARM = 1.2;
var GALA_SHIFT = 5;
var GALA_TIME = 18;
var STORY_PAGES = 3;
var STORY_PAGE_TIME = 4.5;
var STORY_ARM = 0.35;
var MISSION_FROM = 3;
var MISSION_TIPS = 250;
var MISSION_ORDER = ["perfect", "deliver", "nomiss", "coins", "streak"];
var MISSION_GOAL = { perfect: 3, deliver: 3, nomiss: 1, coins: 2, streak: 3 };
var CRITIC_FROM = 3;
var CRITIC_TIPS = 400;
var CRITIC_BAD = 2;
var HEAVY_FROM = 6;
var HEAVY_WINCH = 0.75;
var LANE_Y = [1, 2, 3, 4].map((f) => SHAFT_BOTTOM - (f - 1) * FLOOR_HEIGHT - FLOOR_HEIGHT / 2);
var PICKUP_LIFE = 9;
var COIN_TIP = 60;
var PIGEON_TIME = 2.6;
var SHAFT_X0 = 244;
var SHAFT_X1 = 476;
var ROULETTE_STEP = 0.16;
var BREAK_ARM = 0.45;
var BREAK_AUTO = 7;
var BREAK_REVEAL = 1.2;
var POPUP_TOP = 130;
var POPUP_GAP = 36;
var BANNER_TIME = 3;
var GAMEOVER_ARM = 0.9;
var TUTORIAL_OUTRO = 2.8;
var UPGRADES = {
  gold: { name: ["WIDE", "GOLD"], desc: "BANDS +30%", price: 300 },
  winch: { name: ["TURBO", "WINCH"], desc: "LIFT +20%", price: 250 },
  cab: { name: ["BIG", "CAB"], desc: "SEATS +1", price: 500 },
  coffee: { name: ["COFFEE", "CART"], desc: "WAIT +25%", price: 200 },
  straps: { name: ["STRONG", "STRAPS"], desc: "JAMS -50%", price: 200 },
  heart: { name: ["EXTRA", "HEART"], desc: "HEARTS +1", price: 400 }
};
var EVENT_ORDER = ["rush", "blackout", "party"];
var SKY_ARCHETYPES = [
  { id: "caster", title: "Caster", coat: "#0B2545", accent: "#00AEEF", hat: "fedora" },
  { id: "coach", title: "Coach", coat: "#F4F6FA", accent: "#0284C7", hat: "goggles" },
  { id: "superfan", title: "Superfan", coat: "#0077B6", accent: "#F2C94C", hat: "feather", dress: true },
  { id: "captain", title: "Captain", coat: "#1E3A5F", accent: "#22C55E", hat: "tophat" }
];
var HOTEL_ARCHETYPES = [
  { id: "baron", title: "Baron", coat: "#7C1D26", accent: "#F2C94C", hat: "tophat" },
  { id: "chef", title: "Chef", coat: "#F4F1EA", accent: "#D97724", hat: "toque" },
  { id: "diva", title: "Diva", coat: "#1D4E5F", accent: "#E8A838", hat: "feather", dress: true },
  { id: "aviator", title: "Aviator", coat: "#5D4037", accent: "#3A7D5C", hat: "goggles" }
];
var SKY_FLOOR_META = [
  { floor: 1, name: "FAN LOBBY", short: "1F", wall: "#F2F8FD", trim: "#0B2545" },
  { floor: 2, name: "MERCH CAFE", short: "2F", wall: "#EEF8F4", trim: "#0E7490" },
  { floor: 3, name: "WATCH PARTY", short: "3F", wall: "#F1F5FE", trim: "#1D4ED8" },
  { floor: 4, name: "PRO LOUNGE", short: "4F", wall: "#ECF6FA", trim: "#0369A1" },
  { floor: 5, name: "SKY STAGE", short: "5F", wall: "#FBF5E4", trim: "#0284C7" }
];
var HOTEL_FLOOR_META = [
  { floor: 1, name: "LOBBY", short: "1F", wall: "#F8EFDA", trim: "#8B2635" },
  { floor: 2, name: "PATISSERIE", short: "2F", wall: "#EBF4EC", trim: "#3A7D5C" },
  { floor: 3, name: "JAZZ LOUNGE", short: "3F", wall: "#F7ECD9", trim: "#6B2D5C" },
  { floor: 4, name: "AVIARY", short: "4F", wall: "#EAF3F6", trim: "#25637A" },
  { floor: 5, name: "TERRACE", short: "5F", wall: "#FBF3DC", trim: "#B87A19" }
];
function getFloorMeta(theme2 = "sky") {
  return theme2 === "hotel" ? HOTEL_FLOOR_META : SKY_FLOOR_META;
}
function getGuestArchetypes(theme2 = "sky") {
  return theme2 === "hotel" ? HOTEL_ARCHETYPES : SKY_ARCHETYPES;
}
function isRush(state) {
  return state.event?.kind === "rush" || state.event?.kind === "gala";
}
function partyFloor(state) {
  return state.event?.kind === "party" || state.event?.kind === "gala" ? state.event.floor ?? 0 : 0;
}
function freshMods() {
  return { tol: 1, winch: 1, cap: 0, patience: 1, jam: 1 };
}
function tolPerfect(state) {
  return PERFECT_TOLERANCE * state.mods.tol;
}
function tolGood(state) {
  return GOOD_TOLERANCE * state.mods.tol;
}
function addTips(state, n) {
  state.score += n;
  state.wallet += n;
  if (!state.tutorial) state.bestScore = Math.max(state.bestScore, state.score);
}
function floorY(floor) {
  return SHAFT_BOTTOM - (floor - 1) * FLOOR_HEIGHT;
}
function yToFloorFloat(y) {
  return 1 + (SHAFT_BOTTOM - y) / FLOOR_HEIGHT;
}
function makeRng(seed = 20261129) {
  let s = seed >>> 0;
  return () => {
    s = s * 1664525 + 1013904223 >>> 0;
    return s / 4294967296;
  };
}
function createGame({
  seed = 20261129,
  bestScore = 0,
  tutorial = false,
  story = false,
  boothBlitz = false,
  theme: theme2 = "sky"
} = {}) {
  const state = {
    seed,
    rng: makeRng(seed),
    theme: theme2,
    boothBlitz,
    phase: "title",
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
      state: "parked",
      parkedFloor: 1,
      parkTimer: 0,
      doorOpen: 1,
      jammed: false,
      squash: 0,
      passengers: []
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
    flashKind: "",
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
    dawn: null
  };
  spawnGuest(state, { floor: 2, dest: 4, patience: 16 });
  return state;
}
function maxCapacity(state) {
  const expand = state.boothBlitz ? state.elapsed >= 20 || state.deliveries >= 2 : state.elapsed >= 40 || state.deliveries >= 5;
  return (expand ? 2 : 1) + (state.mods?.cap ?? 0);
}
function currentPhaseTier(state) {
  if (state.boothBlitz) {
    if (state.elapsed >= 36 || state.deliveries >= 5) return 3;
    if (state.elapsed >= 18 || state.deliveries >= 2) return 2;
    return 1;
  }
  if (state.elapsed >= 40 || state.deliveries >= 5) return 3;
  if (state.elapsed >= 18 || state.deliveries >= 2) return 2;
  return 1;
}
function isTargetFloor(state, floor) {
  if (state.cab.passengers.some((p) => p.dest === floor)) return true;
  if (state.cab.passengers.length < maxCapacity(state)) {
    return state.waiting.some((g) => g.floor === floor);
  }
  return false;
}
function nearestCatchFloor(state) {
  let best = null;
  for (let f = 1; f <= FLOORS; f++) {
    const dy = Math.abs(state.cab.y - floorY(f));
    if (dy <= tolGood(state) && isTargetFloor(state, f)) {
      if (!best || dy < best.dy) best = { floor: f, dy };
    }
  }
  return best;
}
function spawnGuest(state, opts = {}) {
  const occupied = new Set(state.waiting.map((g) => g.floor));
  const candidates = [1, 2, 3, 4, 5].filter((f) => !occupied.has(f) && f !== state.lastSpawnFloor);
  if (!candidates.length && opts.floor === void 0) return null;
  const floor = opts.floor ?? candidates[Math.floor(state.rng() * candidates.length)];
  const destChoices = [1, 2, 3, 4, 5].filter((f) => f !== floor);
  const pf = partyFloor(state);
  const party = pf && pf !== floor && state.rng() < 0.5;
  const dest = opts.dest ?? (party ? pf : destChoices[Math.floor(state.rng() * destChoices.length)]);
  const tier = currentPhaseTier(state);
  const late = Math.max(9.5, 11 - 0.4 * Math.max(0, state.shiftNo - 3));
  const basePatience = tier === 1 ? 15.5 : tier === 2 ? 13.5 : late;
  const patience = opts.patience ?? basePatience * state.mods.patience;
  const scripted = opts.floor !== void 0;
  const critic = opts.critic ?? (!state.boothBlitz && !scripted && !state.tutorial && state.shiftNo >= CRITIC_FROM && state.criticTimer <= 0 && !hasCritic(state));
  if (critic && !opts.critic) state.criticTimer = 28 + state.rng() * 10;
  const heavy = opts.heavy ?? (!state.boothBlitz && !critic && !scripted && state.shiftNo >= HEAVY_FROM && state.rng() < 0.2);
  const archetypes = getGuestArchetypes(state.theme);
  const arch = archetypes[Math.floor(state.rng() * archetypes.length)];
  const guest = {
    id: state.nextGuestId++,
    arch,
    floor,
    dest,
    patience,
    maxPatience: patience,
    bobSeed: state.rng() * Math.PI * 2,
    critic,
    heavy
  };
  if (critic) addPopup(state, WIDTH * 0.5, floorY(floor) - 120, "CRITIC! PERFECT STOP = RAVE", "#B87A19", 1.8);
  state.waiting.push(guest);
  state.lastSpawnFloor = floor;
  return guest;
}
function hasCritic(state) {
  return state.waiting.some((g) => g.critic) || state.cab.passengers.some((p) => p.critic);
}
function missionProgress(state, kind, n, best = false) {
  const m = state.mission;
  if (!m || m.kind !== kind || m.done || m.failed) return;
  m.n = best ? Math.max(m.n, n) : m.n + n;
  if (m.n >= m.goal) completeMission(state);
}
function completeMission(state) {
  const m = state.mission;
  if (!m) return;
  m.done = true;
  m.n = m.goal;
  addTips(state, MISSION_TIPS);
  const heal = state.hearts < state.maxHearts;
  if (heal) state.hearts += 1;
  addPopup(state, WIDTH * 0.5, SHAFT_TOP + 80, heal ? "MISSION DONE! +250 +1 HEART" : "MISSION DONE! +250", "#3A7D5C", 1.6);
  state.events.push({ type: "mission" });
}
function settleMission(state) {
  const m = state.mission;
  if (!m || m.done || m.failed) return;
  if (m.kind === "nomiss") completeMission(state);
  else m.failed = true;
}
function addPopup(state, x, y, text, color = "#7C1D26", life = 1.1) {
  const busy = (yy) => state.popups.some((p) => Math.abs(p.x - x) < 200 && Math.abs(p.y - yy) < POPUP_GAP);
  let up = y;
  while (busy(up)) up -= POPUP_GAP;
  if (up >= POPUP_TOP) y = up;
  else while (busy(y)) y += POPUP_GAP;
  state.popups.push({ x, y, text, color, life, maxLife: life });
}
function emitBurst(state, x, y, color, count = 12, kind = "spark") {
  for (let i = 0; i < count; i++) {
    const angle = Math.PI * 2 * i / count + state.rng() * 0.4;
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
      kind
    });
  }
}
function resetForNewShift(state) {
  if (state.boothBlitz) {
    state.rng = makeRng(state.seed);
    state.nextGuestId = 1;
  }
  state.phase = "playing";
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
  state.cab.state = "moving";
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
  state.events.push({ type: "start" });
}
function startBlitzMatch(state) {
  state.boothBlitz = true;
  state.tutorialPending = false;
  state.storyPending = false;
  resetForNewShift(state);
  state.holding = false;
  state.holdDuration = 0;
}
function stopQuality(state, perfectHit) {
  const keyed = state.goldKey;
  if (keyed) state.goldKey = false;
  return keyed || perfectHit ? "perfect" : "good";
}
function parkAtFloor(state, floor, quality) {
  state.cab.y = floorY(floor);
  state.cab.vy = 0;
  state.cab.state = "parked";
  state.cab.parkedFloor = floor;
  state.cab.doorOpen = 1;
  state.cab.squash = -0.28;
  const rush = isRush(state) ? 2 : 1;
  let tipMult = rush;
  if (quality === "perfect") {
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    state.perfectLandings += 1;
    tipMult = Math.min(4, 1 + Math.floor(state.combo / 2)) * rush;
    const bonus = 150 * tipMult;
    addTips(state, bonus);
    state.flashFloor = floor;
    state.flashTimer = 0.55;
    state.flashKind = "perfect";
    addPopup(
      state,
      WIDTH * 0.5,
      floorY(floor) - 146,
      state.combo >= 2 ? `PERFECT x${state.combo} +${bonus}` : `PERFECT +${bonus}`,
      "#B87A19"
    );
    emitBurst(state, WIDTH * 0.5, floorY(floor) - 54, "#F2C94C", 16, "star");
    state.events.push({ type: "ding", combo: state.combo });
    missionProgress(state, "perfect", 1);
    missionProgress(state, "streak", state.combo, true);
  } else {
    state.combo = 0;
    const bonus = 80 * rush;
    addTips(state, bonus);
    state.flashFloor = floor;
    state.flashTimer = 0.35;
    state.flashKind = "good";
    addPopup(state, WIDTH * 0.5, floorY(floor) - 105, `GOOD STOP +${bonus}`, "#3A7D5C");
    state.events.push({ type: "door" });
  }
  const staying = [];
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
    addPopup(state, WIDTH * 0.5, floorY(floor) - 178, `VIP DELIVERED +${fareHere}`, state.theme === "sky" ? "#0B2545" : "#7C1D26");
    emitBurst(state, WIDTH * 0.5, floorY(floor) - 70, state.theme === "sky" ? "#00AEEF" : "#7C1D26", 12, "coin");
    state.events.push({ type: "deliver", count: deliveredHere });
    missionProgress(state, "deliver", deliveredHere);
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
      boardedAt: state.elapsed
    });
    boarded = true;
    addPopup(state, WIDTH * 0.5, floorY(floor) - 70, `BOARDED \u2192 ${g.dest}F`, "#1E1916");
  }
  const tier = currentPhaseTier(state);
  const canJam = tier >= 2 && (boarded || deliveredHere > 0) && state.rng() < 0.34 * state.mods.jam;
  state.cab.jammed = canJam;
  state.cab.parkTimer = canJam ? 1.7 : 0.52;
  const tut = state.tutorial;
  if (tut?.step === "board" && boarded) setTutorialStep(state, "deliver");
  else if (tut?.step === "deliver" && deliveredHere > 0) {
    setTutorialStep(state, "bell");
    state.cab.jammed = true;
    state.cab.parkTimer = Infinity;
  }
}
function review(state, floor, quality) {
  if (quality === "perfect") {
    state.raves += 1;
    addTips(state, CRITIC_TIPS);
    const heal = state.hearts < state.maxHearts;
    if (heal) state.hearts += 1;
    addPopup(state, WIDTH * 0.5, floorY(floor) - 210, heal ? "RAVE REVIEW! +400 +1 HEART" : "RAVE REVIEW! +400", "#B87A19", 1.6);
    emitBurst(state, WIDTH * 0.5, floorY(floor) - 90, "#F2C94C", 20, "star");
    state.events.push({ type: "rave" });
  } else {
    addPopup(state, WIDTH * 0.5, floorY(floor) - 210, "CRITIC: MEH. NO RAVE", "#5D4037", 1.4);
    state.events.push({ type: "meh" });
  }
}
function setTutorialStep(state, step) {
  if (!state.tutorial) return;
  state.tutorial.step = step;
  state.tutorial.t = 0;
  state.events.push({ type: "tutorial", step });
}
function startTutorial(state) {
  resetForNewShift(state);
  state.banner = null;
  state.tutorialPending = false;
  state.tutorial = { step: "board", t: 0 };
}
function beginPlay(state) {
  state.holding = true;
  state.holdDuration = 0;
  if (state.tutorialPending) startTutorial(state);
  else resetForNewShift(state);
}
function turnStoryPage(state) {
  if (!state.story) return;
  state.story.page += 1;
  state.story.t = 0;
  if (state.story.page < STORY_PAGES) return;
  state.story = null;
  state.events.push({ type: "storyDone" });
  beginPlay(state);
}
function pressStart(state) {
  if (state.phase === "title") {
    if (state.storyPending) {
      state.storyPending = false;
      state.phase = "story";
      state.story = { page: 0, t: 0 };
      state.events.push({ type: "story" });
      return;
    }
    beginPlay(state);
    return;
  }
  if (state.phase === "story") {
    if (state.story && state.story.t >= STORY_ARM) turnStoryPage(state);
    return;
  }
  if (state.phase === "dawn") {
    if (state.dawn && state.dawn.t >= DAWN_ARM) {
      state.dawn = null;
      openBreak(state);
    }
    return;
  }
  if (state.phase === "break") {
    stopRoulette(state);
    return;
  }
  if (state.phase === "gameover") {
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
function pressEnd(state) {
  if (!state.holding) return;
  const dur = state.holdDuration;
  state.holding = false;
  state.holdDuration = 0;
  if (state.phase !== "playing") return;
  if (state.cab.state === "parked") {
    if (dur < 0.24) {
      state.bellRings += 1;
      for (const g of state.waiting) {
        g.patience = Math.min(g.maxPatience, g.patience + 1.5);
      }
      if (state.cab.jammed) {
        state.cab.jammed = false;
        if (state.tutorial?.step === "bell") setTutorialStep(state, "done");
        addTips(state, 100);
        addPopup(state, WIDTH * 0.5, state.cab.y - 110, "BELL CLEAR! +100", "#B87A19");
        emitBurst(state, WIDTH * 0.5, state.cab.y - 60, "#F2C94C", 10, "spark");
      } else {
        addPopup(state, WIDTH * 0.5, state.cab.y - 105, "BELL! +1.5s PATIENCE", "#3A7D5C", 0.9);
      }
      state.cab.parkTimer = 0.08;
      state.flashFloor = state.cab.parkedFloor;
      state.flashTimer = 0.28;
      state.flashKind = "bell";
      state.events.push({ type: "bell" });
    }
    return;
  }
  const catchHit = nearestCatchFloor(state);
  if (catchHit) {
    parkAtFloor(state, catchHit.floor, stopQuality(state, catchHit.dy <= tolPerfect(state)));
  }
}
function stepGame(state, rawDt) {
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
  if (state.phase === "title") {
    state.elapsed += dt;
    return;
  }
  if (state.phase === "gameover") {
    state.gameoverTimer += dt;
    return;
  }
  if (state.phase === "break") {
    stepBreak(state, dt);
    return;
  }
  if (state.phase === "story" && state.story) {
    state.story.t += dt;
    if (state.story.page < STORY_PAGES - 1 && state.story.t >= STORY_PAGE_TIME) turnStoryPage(state);
    return;
  }
  if (state.phase === "dawn" && state.dawn) {
    state.dawn.t += dt;
    return;
  }
  if (state.tutorial) {
    state.tutorial.t += dt;
    if (state.tutorial.step === "done" && state.tutorial.t >= TUTORIAL_OUTRO) {
      state.tutorial = null;
      const held = state.holding;
      resetForNewShift(state);
      state.holding = held;
      state.events.push({ type: "tutorialDone" });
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
      state.event = { kind: "rush", t: 0 };
      addPopup(state, WIDTH * 0.5, SHAFT_TOP + 64, "FINAL RUSH! 2X TIPS!", "#D97724", 1.9);
      state.events.push({ type: "rush" });
    }
    const remaining = BOOTH_BLITZ_SECONDS - state.elapsed;
    const remSec = Math.ceil(remaining);
    if (remSec <= 5 && remSec >= 1 && remSec < state.lastCountdownSec) {
      state.lastCountdownSec = remSec;
      state.events.push({ type: "countdown", sec: remSec });
    }
    if (state.elapsed >= BOOTH_BLITZ_SECONDS) {
      state.elapsed = BOOTH_BLITZ_SECONDS;
      state.phase = "gameover";
      state.holding = false;
      state.holdDuration = 0;
      state.gameoverTimer = 0;
      state.events.push({ type: "buzzer" });
      return;
    }
    if (state.event) {
      state.event.t += dt;
      if (state.event.kind !== "rush" && state.event.t >= EVENT_TIME) state.event = null;
    }
    state.shiftTier = Math.max(state.shiftTier, currentPhaseTier(state));
  } else {
    if (state.event) {
      state.event.t += dt;
      if (state.event.t >= (state.event.kind === "gala" ? GALA_TIME : EVENT_TIME)) state.event = null;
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
    addPopup(state, WIDTH * 0.5, SHAFT_TOP + 64, "DOUBLE MANIFEST!", state.theme === "sky" ? "#0B2545" : "#7C1D26", 1.4);
  }
  if (state.cab.state === "parked") {
    state.cab.parkTimer -= dt;
    state.cab.doorOpen = Math.min(1, state.cab.doorOpen + dt * 6);
    const holdOverride = state.holding && state.holdDuration >= 0.16 && !state.cab.jammed;
    if (state.cab.parkTimer <= 0 || holdOverride) {
      state.cab.jammed = false;
      state.cab.state = "moving";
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
      state.flashKind = "miss";
      state.events.push({ type: "miss" });
      if (state.boothBlitz) {
        state.walkouts += 1;
        state.score = Math.max(0, state.score - WALKOUT_PENALTY);
        addPopup(state, WIDTH * 0.5, floorY(g.floor) - 90, `WALKOUT -$${WALKOUT_PENALTY}`, "#B91C1C", 1.2);
      } else {
        state.hearts -= g.critic ? CRITIC_BAD : 1;
        if (state.mission?.kind === "nomiss" && !state.mission.done) state.mission.failed = true;
        addPopup(state, WIDTH * 0.5, floorY(g.floor) - 90, g.critic ? "BAD REVIEW! -2 \u2665" : "GUEST LEFT! -1 \u2665", "#B91C1C", 1.2);
        if (state.hearts <= 0) {
          state.phase = "gameover";
          state.banner = null;
          state.holding = false;
          state.gameoverTimer = 0;
          state.events.push({ type: "gameover" });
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
function openBreak(state) {
  settleMission(state);
  state.shiftNo += 1;
  state.shiftStart = state.elapsed;
  state.phase = "break";
  state.holding = false;
  state.holdDuration = 0;
  state.banner = null;
  state.event = null;
  const owned = (id) => state.upgrades.filter((u) => u === id).length;
  const pool = Object.keys(UPGRADES).filter((id) => owned(id) < 2);
  const cards = [];
  while (cards.length < 3 && pool.length) cards.push(pool.splice(Math.floor(state.rng() * pool.length), 1)[0]);
  state.brk = { shift: state.shiftNo, cards, cursor: 0, tick: 0, t: 0, picked: -1, result: null };
  state.events.push({ type: "shift", tier: state.shiftTier, shiftNo: state.shiftNo });
  if (!cards.length) closeBreak(state);
}
function upgradePrice(state, id) {
  return Math.round(UPGRADES[id].price * (1 + 0.75 * state.upgrades.length) / 10) * 10;
}
function stopRoulette(state) {
  const b = state.brk;
  if (!b || b.picked >= 0 || b.t < BREAK_ARM) return;
  b.picked = b.cursor;
  const id = b.cards[b.cursor];
  const price = upgradePrice(state, id);
  if (state.wallet < price) {
    b.result = "broke";
    state.events.push({ type: "nope" });
    return;
  }
  state.wallet -= price;
  b.paid = price;
  state.upgrades.push(id);
  const m = state.mods;
  if (id === "gold") m.tol *= 1.3;
  else if (id === "winch") m.winch *= 1.2;
  else if (id === "cab") m.cap += 1;
  else if (id === "coffee") {
    m.patience *= 1.25;
    for (const g of state.waiting) {
      g.maxPatience *= 1.25;
      g.patience *= 1.25;
    }
  } else if (id === "straps") m.jam *= 0.5;
  else if (id === "heart") {
    state.maxHearts += 1;
    state.hearts += 1;
  }
  b.result = "bought";
  state.events.push({ type: "buy", id });
}
function stepBreak(state, dt) {
  const b = state.brk;
  if (!b) return;
  b.t += dt;
  if (b.picked < 0) {
    b.tick += dt;
    if (b.tick >= ROULETTE_STEP) {
      b.tick -= ROULETTE_STEP;
      b.cursor = (b.cursor + 1) % b.cards.length;
      state.events.push({ type: "tick" });
    }
    if (b.t >= BREAK_AUTO) stopRoulette(state);
    return;
  }
  b.reveal = (b.reveal ?? 0) + dt;
  if (b.reveal >= BREAK_REVEAL) closeBreak(state);
}
function openDawn(state) {
  settleMission(state);
  state.mission = null;
  state.phase = "dawn";
  state.sunrise = true;
  state.dawn = { t: 0 };
  state.holding = false;
  state.holdDuration = 0;
  state.banner = null;
  state.event = null;
  state.events.push({ type: "dawn" });
}
function eventKind(shiftNo) {
  if (shiftNo < 4) return null;
  if (shiftNo === GALA_SHIFT) return "gala";
  return EVENT_ORDER[(shiftNo - 4 - (shiftNo > GALA_SHIFT ? 1 : 0)) % EVENT_ORDER.length];
}
function closeBreak(state) {
  state.phase = "playing";
  state.brk = null;
  state.holding = false;
  if (state.cab.state === "moving") state.cab.vy = 0;
  state.banner = { tier: state.shiftNo, t: 0 };
  const kind = eventKind(state.shiftNo);
  if (kind) {
    state.event = { kind, t: 0 };
    if (kind === "party" || kind === "gala") state.event.floor = 2 + Math.floor(state.rng() * 4);
  }
  state.mission = null;
  if (state.shiftNo >= MISSION_FROM) {
    const mk = MISSION_ORDER[(state.shiftNo - MISSION_FROM) % MISSION_ORDER.length];
    state.mission = { kind: mk, goal: MISSION_GOAL[mk], n: 0, done: false, failed: false };
  }
}
function cabSpans(state, y) {
  return y >= state.cab.y - CAB_H && y <= state.cab.y;
}
function stepShaftThings(state, dt) {
  const freeLanes = () => LANE_Y.filter((y) => !cabSpans(state, y) && !state.pickups.some((p) => p.y === y));
  if (state.shiftTier >= 2) {
    state.itemTimer -= dt;
    if (state.itemTimer <= 0 && state.pickups.length < 2) {
      const lanes = freeLanes();
      if (lanes.length) {
        const y = lanes[Math.floor(state.rng() * lanes.length)];
        state.pickups.push({ kind: state.rng() < 0.18 && !state.goldKey ? "key" : "coin", y, t: 0 });
      }
      state.itemTimer = 5 + state.rng() * 3;
    }
  }
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const p = state.pickups[i];
    p.t += dt;
    if (state.cab.state === "moving" && cabSpans(state, p.y)) {
      state.pickups.splice(i, 1);
      if (p.kind === "coin") {
        const tip = COIN_TIP * (isRush(state) ? 2 : 1);
        missionProgress(state, "coins", 1);
        addTips(state, tip);
        addPopup(state, WIDTH * 0.5, p.y - 20, "+" + tip + " TIP", "#B87A19", 0.8);
        emitBurst(state, WIDTH * 0.5, p.y, "#F2C94C", 8, "coin");
        state.events.push({ type: "coin" });
      } else {
        state.goldKey = true;
        addPopup(state, WIDTH * 0.5, p.y - 20, "GOLD KEY: NEXT STOP PERFECT", "#7C1D26", 1.4);
        emitBurst(state, WIDTH * 0.5, p.y, "#F2C94C", 14, "star");
        state.events.push({ type: "key" });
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
            dir: state.rng() < 0.5 ? 1 : -1
          };
          state.events.push({ type: "coo" });
        }
        state.pigeonTimer = 9 + state.rng() * 5;
      }
    } else {
      const pg = state.pigeon;
      pg.t += dt;
      const x = pigeonX(pg);
      if (!pg.hit && x > SHAFT_X0 && x < SHAFT_X1 && state.cab.state === "moving" && cabSpans(state, pg.y)) {
        pg.hit = true;
        state.cab.vy = 260;
        state.cab.squash = 0.3;
        state.combo = 0;
        state.shake = 10;
        addPopup(state, WIDTH * 0.5, pg.y - 20, "PIGEON! COO!", "#7C1D26", 1);
        emitBurst(state, x, pg.y, "#F4F1EA", 10, "spark");
        state.events.push({ type: "pigeon" });
      }
      if (pg.t >= PIGEON_TIME) state.pigeon = null;
    }
  }
}
function pigeonX(pg) {
  const p = pg.t / PIGEON_TIME;
  const x = -40 + p * (WIDTH + 80);
  return pg.dir > 0 ? x : WIDTH - x;
}
function drainEvents(state) {
  const out = state.events.slice();
  state.events.length = 0;
  return out;
}

// content/contests/2027-cloud9-jetbrains/bellhop-app/src/sim/bellhop-ai.ts
var AI_TIER_LABEL = {
  rookie: "ROOKIE BELL",
  ace: "ACE PORTER",
  master: "SKY ACE"
};
function createAiMemory() {
  return {
    bellTapTimer: 0,
    cooldown: 0,
    lastDecisionHold: false,
    targetFloor: null,
    missBias: 0
  };
}
var TIER_PARAMS = {
  rookie: {
    leadSec: 0.18,
    reactionSec: 0.28,
    perfectChance: 0.12,
    slopPx: 22,
    bellDelaySec: 0.42,
    missRate: 0.28
  },
  ace: {
    leadSec: 0.06,
    reactionSec: 0.05,
    perfectChance: 0.72,
    slopPx: 7,
    bellDelaySec: 0.09,
    missRate: 0.03
  },
  master: {
    leadSec: 0.03,
    reactionSec: 0.02,
    perfectChance: 0.96,
    slopPx: 2,
    bellDelaySec: 0.03,
    missRate: 0
  }
};
function chooseTargetFloor(state) {
  let bestFloor = null;
  let bestScore = -Infinity;
  for (const p of state.cab.passengers) {
    const dist = Math.abs(state.cab.y - floorY(p.dest));
    const score = 1200 - dist * 0.65;
    if (score > bestScore) {
      bestScore = score;
      bestFloor = p.dest;
    }
  }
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
function decideAiHold(state, rng, tier, mem, dt) {
  if (state.phase !== "playing") {
    mem.bellTapTimer = 0;
    mem.lastDecisionHold = false;
    return { hold: false };
  }
  const cfg = TIER_PARAMS[tier];
  if (state.cab.state === "parked") {
    if (state.cab.jammed) {
      if (mem.bellTapTimer > 0) {
        mem.bellTapTimer -= dt;
        const hold2 = mem.bellTapTimer > cfg.bellDelaySec;
        mem.lastDecisionHold = hold2;
        return { hold: hold2 };
      }
      mem.bellTapTimer = 0.08 + cfg.bellDelaySec;
      mem.lastDecisionHold = true;
      return { hold: true };
    }
    mem.bellTapTimer = 0;
    const target2 = chooseTargetFloor(state);
    if (target2 !== null && floorY(target2) < state.cab.y - 4) {
      mem.targetFloor = target2;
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
  const catchHit = nearestCatchFloor(state);
  if (catchHit && catchHit.floor === target && mem.missBias === 0 && (tier !== "rookie" || mem.cooldown <= 0)) {
    const isPerfectAim = rng() < cfg.perfectChance;
    const aimOk = isPerfectAim ? catchHit.dy <= Math.max(4, tolPerfect(state) - cfg.slopPx * 0.15) : catchHit.dy >= tolPerfect(state) * 0.85 && catchHit.dy <= tolGood(state);
    if (aimOk) {
      if (state.holding) {
        mem.lastDecisionHold = false;
        mem.cooldown = cfg.reactionSec;
        return { hold: false };
      }
      mem.lastDecisionHold = true;
      return { hold: true };
    }
  } else if (catchHit && catchHit.floor === target && mem.missBias === 1) {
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
    hold = !state.holding;
  }
  if (hold !== mem.lastDecisionHold) {
    mem.lastDecisionHold = hold;
    mem.cooldown = cfg.reactionSec;
  }
  return { hold };
}

// content/contests/2027-cloud9-jetbrains/bellhop-app/src/sim/booth-match.ts
var FIXED_DT = 1 / 60;
var BLITZ_TICKS = Math.round(BOOTH_BLITZ_SECONDS / FIXED_DT);
function createBoothMatch({
  mode: mode2,
  seed = 20270112,
  rivalTier: rivalTier2 = "ace",
  ghost = null,
  theme: theme2 = "sky",
  bestScore = 0,
  attract = false,
  leftAiSeed,
  rightAiSeed
}) {
  const effectiveSeed = mode2 === "solo-ghost" && ghost ? ghost.seed : seed >>> 0;
  const isBlitz = mode2 !== "classic";
  const left = createGame({
    seed: effectiveSeed,
    bestScore,
    boothBlitz: isBlitz,
    theme: theme2,
    tutorial: false,
    story: false
  });
  const right = createGame({
    seed: effectiveSeed,
    bestScore: ghost?.score ?? 0,
    boothBlitz: true,
    theme: theme2,
    tutorial: false,
    story: false
  });
  if (isBlitz) {
    startBlitzMatch(left);
    startBlitzMatch(right);
    drainEvents(left);
    drainEvents(right);
  } else {
    pressStart(left);
    left.holding = false;
    left.holdDuration = 0;
    drainEvents(left);
  }
  return {
    mode: mode2,
    seed: effectiveSeed,
    theme: theme2,
    rivalTier: rivalTier2,
    tick: 0,
    finished: false,
    winner: null,
    left,
    right,
    leftPrevHold: false,
    rightPrevHold: false,
    rightAi: createAiMemory(),
    rightAiRng: makeRng((rightAiSeed ?? effectiveSeed ^ 2730041149) >>> 0),
    leftAi: createAiMemory(),
    leftAiRng: makeRng((leftAiSeed ?? effectiveSeed ^ 1369949067) >>> 0),
    attract,
    ghostPlayback: mode2 === "solo-ghost" ? ghost : null,
    ghostCursor: 0,
    ghostHold: false,
    recordedTransitions: [],
    lastRecordedHold: 0
  };
}
function applyHoldEdge(state, prev, next) {
  if (next && !prev) pressStart(state);
  else if (!next && prev) pressEnd(state);
}
function stepBoothMatch(match2, leftInputDown, rightInputDown) {
  if (match2.finished) {
    return { leftEvents: [], rightEvents: [], finishedNow: false, winner: match2.winner };
  }
  if (match2.mode === "classic") {
    const leftHold2 = match2.attract ? decideAiHold(match2.left, match2.leftAiRng, match2.rivalTier, match2.leftAi, FIXED_DT).hold : leftInputDown;
    applyHoldEdge(match2.left, match2.leftPrevHold, leftHold2);
    match2.leftPrevHold = leftHold2;
    stepGame(match2.left, FIXED_DT);
    match2.tick += 1;
    const leftEvents2 = drainEvents(match2.left);
    let finishedNow2 = false;
    if (match2.left.phase === "gameover") {
      match2.finished = true;
      match2.winner = "p1";
      finishedNow2 = true;
    }
    return { leftEvents: leftEvents2, rightEvents: [], finishedNow: finishedNow2, winner: match2.winner };
  }
  const leftHold = match2.attract ? decideAiHold(match2.left, match2.leftAiRng, match2.rivalTier, match2.leftAi, FIXED_DT).hold : leftInputDown;
  const bit = leftHold ? 1 : 0;
  if (bit !== match2.lastRecordedHold) {
    match2.recordedTransitions.push([match2.tick, bit]);
    match2.lastRecordedHold = bit;
  }
  let rightHold = false;
  if (match2.mode === "duo" && !match2.attract) {
    rightHold = rightInputDown;
  } else if (match2.mode === "solo-ghost" && match2.ghostPlayback && !match2.attract) {
    const tr = match2.ghostPlayback.transitions;
    while (match2.ghostCursor < tr.length && tr[match2.ghostCursor][0] <= match2.tick) {
      match2.ghostHold = tr[match2.ghostCursor][1] === 1;
      match2.ghostCursor += 1;
    }
    rightHold = match2.ghostHold;
  } else {
    rightHold = decideAiHold(match2.right, match2.rightAiRng, match2.rivalTier, match2.rightAi, FIXED_DT).hold;
  }
  applyHoldEdge(match2.left, match2.leftPrevHold, leftHold);
  match2.leftPrevHold = leftHold;
  applyHoldEdge(match2.right, match2.rightPrevHold, rightHold);
  match2.rightPrevHold = rightHold;
  stepGame(match2.left, FIXED_DT);
  stepGame(match2.right, FIXED_DT);
  match2.tick += 1;
  const leftEvents = drainEvents(match2.left);
  const rightEvents = drainEvents(match2.right);
  let finishedNow = false;
  if (match2.left.phase === "gameover" && match2.right.phase === "gameover") {
    match2.finished = true;
    finishedNow = true;
    if (match2.left.score > match2.right.score) match2.winner = "p1";
    else if (match2.right.score > match2.left.score) match2.winner = "p2";
    else match2.winner = "draw";
  }
  return { leftEvents, rightEvents, finishedNow, winner: match2.winner };
}
function extractGhostRecording(match2, initials = "SKY") {
  return {
    seed: match2.seed,
    initials,
    score: match2.left.score,
    deliveries: match2.left.deliveries,
    perfectLandings: match2.left.perfectLandings,
    totalTicks: match2.tick,
    transitions: match2.recordedTransitions.map(([t, b]) => [t, b])
  };
}
function generateStarterGhost(seed = 20270112, theme2 = "sky", tier = "ace", initials = "SKY") {
  const rec = createBoothMatch({
    mode: "solo-bot",
    seed,
    rivalTier: tier,
    theme: theme2,
    attract: true,
    leftAiSeed: (seed ^ 739982445) >>> 0,
    rightAiSeed: (seed ^ 430494961) >>> 0
  });
  let guard = 0;
  while (!rec.finished && guard < BLITZ_TICKS + 60) {
    stepBoothMatch(rec, false, false);
    guard += 1;
  }
  return extractGhostRecording(rec, initials);
}

// content/contests/2027-cloud9-jetbrains/bellhop-app/src/booth/booth-ops.ts
var IDLE_RESET_MS = 15e3;
var VERDICT_IDLE_RESET_MS = 3e4;
var BOOTH_STREAK_CAP = 3;
var STORAGE_KEY = "sky-tower-bellhop:leaderboard-v1";
var GHOST_STORAGE_KEY = "sky-tower-bellhop:ghost-v1";
var LEET_MAP = { "0": "O", "1": "I", "3": "E", "4": "A", "5": "S", "7": "T" };
function normalizeForFilter(raw) {
  return String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3).split("").map((ch) => LEET_MAP[ch] ?? ch).join("");
}
var BLOCKED_INITIALS = /* @__PURE__ */ new Set([
  "ASS",
  "FUK",
  "FCK",
  "FUC",
  "SHT",
  "SHI",
  "SEX",
  "CUM",
  "DIK",
  "DIC",
  "KKK",
  "NIG",
  "FAG",
  "CNT",
  "BCH",
  "TIT",
  "PUS",
  "WTF",
  "GAY",
  "HOE"
]);
function sanitizeInitials(raw) {
  const cleaned = String(raw ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3).padEnd(3, "A");
  return isBlockedInitials(cleaned) ? "SKY" : cleaned;
}
function isBlockedInitials(initials) {
  const norm = String(initials ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
  return BLOCKED_INITIALS.has(norm) || BLOCKED_INITIALS.has(normalizeForFilter(norm));
}
function isTopTenScore(score, entries) {
  if (entries.length < 10) return score > 0;
  const lowest = entries[entries.length - 1]?.score ?? 0;
  return score > lowest;
}
function recordLeaderboardScore(entries, initials, score, opponent, nowIso = (/* @__PURE__ */ new Date()).toISOString()) {
  const safe = {
    initials: sanitizeInitials(initials),
    score: Math.round(score),
    opponent: String(opponent).slice(0, 12),
    timestamp: nowIso
  };
  return [...entries, safe].sort((a, b) => b.score - a.score).slice(0, 10);
}
function loadLeaderboard() {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (row) => Boolean(row) && typeof row === "object" && typeof row.initials === "string" && typeof row.score === "number" && Number.isFinite(row.score) && typeof row.opponent === "string" && typeof row.timestamp === "string"
    ).map((row) => ({ ...row, initials: sanitizeInitials(row.initials) })).sort((a, b) => b.score - a.score).slice(0, 10);
  } catch {
    return [];
  }
}
function saveLeaderboard(entries) {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, 10)));
  } catch {
  }
}
function isValidGhostRecording(raw) {
  if (!raw || typeof raw !== "object") return false;
  const g = raw;
  if (typeof g.seed !== "number" || !Number.isFinite(g.seed)) return false;
  if (typeof g.initials !== "string") return false;
  if (typeof g.score !== "number" || !Number.isFinite(g.score)) return false;
  if (typeof g.totalTicks !== "number" || !Number.isFinite(g.totalTicks)) return false;
  if (!Array.isArray(g.transitions)) return false;
  return g.transitions.every(
    (item) => Array.isArray(item) && item.length === 2 && typeof item[0] === "number" && Number.isFinite(item[0]) && (item[1] === 0 || item[1] === 1)
  );
}
function loadBestGhost() {
  try {
    const raw = globalThis.localStorage?.getItem(GHOST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!isValidGhostRecording(parsed)) return null;
    return {
      ...parsed,
      initials: sanitizeInitials(parsed.initials)
    };
  } catch {
    return null;
  }
}
function saveBestGhost(ghost) {
  try {
    globalThis.localStorage?.setItem(GHOST_STORAGE_KEY, JSON.stringify(ghost));
  } catch {
  }
}
function shouldTriggerIdleReset({
  nowMs,
  lastInputMs: lastInputMs2,
  anyKeyHeld,
  attractMode: attractMode2,
  timeoutMs = IDLE_RESET_MS
}) {
  if (attractMode2 || anyKeyHeld) return false;
  return nowMs - lastInputMs2 >= timeoutMs;
}
function computeBoothGrade(input) {
  if (input.mode === "classic") {
    if (input.sunrise) {
      return { rank: "S", title: "SUNRISE LEGEND", subtitle: "6 AM Opening Night Cleared!", accent: "#f2c94c", badgeBg: "#422006" };
    }
    if (input.score >= 8e3) {
      return { rank: "A", title: "NIGHT CAPTAIN", subtitle: "Master of the Late Shift", accent: "#7dd3fc", badgeBg: "#0c4a6e" };
    }
    if (input.score >= 3500) {
      return { rank: "B", title: "STEADY BELLHOP", subtitle: "Smooth Stops All Night", accent: "#86efac", badgeBg: "#14532d" };
    }
    return { rank: "C", title: "OPENING SHIFT", subtitle: "Warm Up Those Cables!", accent: "#e2e8f0", badgeBg: "#1e293b" };
  }
  if (input.score >= 12e3 || input.won && input.score >= 9e3 && input.perfectLandings >= 6) {
    return { rank: "S", title: "SKY TOWER MVP", subtitle: "Crowd-Stopping Precision!", accent: "#f2c94c", badgeBg: "#422006" };
  }
  if (input.score >= 7e3 || input.won && input.score >= 4500) {
    return { rank: "A", title: "ACE BELLHOP", subtitle: "Broadcast-Ready Hoist Control", accent: "#7dd3fc", badgeBg: "#0c4a6e" };
  }
  if (input.score >= 3e3 || input.deliveries >= 4) {
    return { rank: "B", title: "PRO PORTER", subtitle: "Solid 60s Booth Run", accent: "#86efac", badgeBg: "#14532d" };
  }
  return { rank: "C", title: "ROOKIE SHIFT", subtitle: "Hit Gold Bands for Combos!", accent: "#e2e8f0", badgeBg: "#1e293b" };
}

// content/contests/2027-cloud9-jetbrains/bellhop-app/src/render/shaft-renderer.ts
var NATIVE_W = 180;
var NATIVE_H = 320;
var S = 4;
var W = NATIVE_W;
var H = NATIVE_H;
var SHAFT_L = 61;
var SHAFT_R = 119;
var SHAFT_CX = 90;
var TOP = 24;
var BOT = 264;
var HOTEL_PALETTE = {
  ink: "#1e1916",
  ink2: "#2b1f1b",
  shaft: "#231915",
  shaft2: "#2e211c",
  primary: "#7c1d26",
  primaryD: "#4a1018",
  primaryL: "#a8323e",
  gold: "#f2c94c",
  brass: "#d99b26",
  brassD: "#9e6e1b",
  brassDD: "#5e3f0e",
  cream: "#fbf4e4",
  cream2: "#e9dcbc",
  teal: "#25637a",
  tealD: "#173f4e",
  green: "#3a7d5c",
  greenD: "#24513b",
  greenL: "#7fc29b",
  purple: "#6b2d5c",
  purpleD: "#3b1d36",
  orange: "#d97724",
  red: "#d62f2f",
  sky: "#8fcbe0",
  skyL: "#cdeaf2",
  white: "#ffffff",
  wood: "#6e3b22",
  woodD: "#45230f",
  woodL: "#9a5a32",
  pink: "#f2a3b3",
  choc: "#5a3020",
  leaf: "#4f8a3c",
  leafD: "#2f5a26",
  hair: "#4a2e1e",
  pants: "#2b1f1b",
  terra: "#b8562e",
  consoleBg: "#45230f",
  consoleStripe: "#6e3b22",
  btnGlow: "#f2c94c",
  btnHi: "#ffe48f",
  btnMid: "#f2c94c",
  btnDown: "#b88218",
  cabTop: "#4a1018",
  accent: "#f2c94c"
};
var SKY_PALETTE = {
  ink: "#0f172a",
  ink2: "#172540",
  shaft: "#0d1b32",
  shaft2: "#16294a",
  primary: "#0b2545",
  primaryD: "#061529",
  primaryL: "#00aeef",
  gold: "#f2c94c",
  brass: "#0284c7",
  brassD: "#0369a1",
  brassDD: "#0b2545",
  cream: "#fbf4e4",
  cream2: "#e5ecf4",
  teal: "#0e7490",
  tealD: "#155e75",
  green: "#16a34a",
  greenD: "#14532d",
  greenL: "#4ade80",
  purple: "#1d4ed8",
  purpleD: "#0f2557",
  orange: "#f59e0b",
  red: "#ef4444",
  sky: "#38bdf8",
  skyL: "#bae6fd",
  white: "#ffffff",
  wood: "#1e3a5f",
  woodD: "#0f223d",
  woodL: "#2c5282",
  pink: "#f472b6",
  choc: "#5a3020",
  leaf: "#22c55e",
  leafD: "#15803d",
  hair: "#33221a",
  pants: "#0f172a",
  terra: "#0284c7",
  consoleBg: "#08162b",
  consoleStripe: "#142c50",
  btnGlow: "#00aeef",
  btnHi: "#7dd3fc",
  btnMid: "#38bdf8",
  btnDown: "#0284c7",
  cabTop: "#0b2545",
  accent: "#00aeef"
};
var SKINS = ["#f3c9a0", "#d69a6c", "#9c6440"];
var FONT = {
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  D: "110101101101110",
  E: "111100110100111",
  F: "111100110100100",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  J: "001001001101010",
  K: "101101110101101",
  L: "100100100100111",
  M: "101111111101101",
  N: "110101101101101",
  O: "010101101101010",
  P: "110101110100100",
  Q: "010101101110011",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  V: "101101101101010",
  W: "101101111111101",
  X: "101101010101101",
  Y: "101101010010010",
  Z: "111001010100111",
  "0": "111101101101111",
  "1": "010110010010111",
  "2": "110001010100111",
  "3": "110001010001110",
  "4": "101101111001001",
  "5": "111100110001110",
  "6": "011100111101111",
  "7": "111001010010010",
  "8": "111101111101111",
  "9": "111101111001110",
  "$": "011110111011110",
  "+": "000010111010000",
  "-": "000000111000000",
  "=": "000111000111000",
  ".": "000000000000010",
  ":": "000010000010000",
  "!": "010010010000010",
  "/": "001001010100100",
  "(": "010100100100010",
  ")": "010001001001010",
  ">": "100010001010100",
  "<": "001010100010001",
  "^": "010111010010010",
  "v": "010010010111010",
  "*": "000101010101000",
  "#": "101111101111101",
  "'": "010010000000000",
  ",": "000000000010100",
  "?": "110001010000010",
  "%": "101001010100101",
  "@": "101111111111010",
  " ": "000000000000000"
};
var FONT_M = {
  "0": ".##.|#..#|#.##|##.#|#..#|.##.",
  "1": ".#.|##.|.#.|.#.|.#.|###",
  "2": ".##.|#..#|..#.|.#..|#...|####",
  "3": "###.|...#|.##.|...#|...#|###.",
  "4": "#..#|#..#|####|...#|...#|...#",
  "5": "####|#...|###.|...#|...#|###.",
  "6": ".##.|#...|###.|#..#|#..#|.##.",
  "7": "####|...#|..#.|.#..|.#..|.#..",
  "8": ".##.|#..#|.##.|#..#|#..#|.##.",
  "9": ".##.|#..#|#..#|.###|...#|.##.",
  A: ".##.|#..#|#..#|####|#..#|#..#",
  B: "###.|#..#|###.|#..#|#..#|###.",
  C: ".###|#...|#...|#...|#...|.###",
  D: "###.|#..#|#..#|#..#|#..#|###.",
  E: "####|#...|###.|#...|#...|####",
  F: "####|#...|###.|#...|#...|#...",
  G: ".###|#...|#...|#.##|#..#|.###",
  H: "#..#|#..#|####|#..#|#..#|#..#",
  I: "###|.#.|.#.|.#.|.#.|###",
  J: "...#|...#|...#|...#|#..#|.##.",
  K: "#..#|#.#.|##..|#.#.|#..#|#..#",
  L: "#...|#...|#...|#...|#...|####",
  M: "#...#|##.##|#.#.#|#...#|#...#|#...#",
  N: "#..#|##.#|#.##|#..#|#..#|#..#",
  O: ".##.|#..#|#..#|#..#|#..#|.##.",
  P: "###.|#..#|#..#|###.|#...|#...",
  Q: ".##.|#..#|#..#|#..#|#.#.|.#.#",
  R: "###.|#..#|#..#|###.|#.#.|#..#",
  S: ".###|#...|.##.|...#|...#|###.",
  T: "###|.#.|.#.|.#.|.#.|.#.",
  U: "#..#|#..#|#..#|#..#|#..#|.##.",
  V: "#...#|#...#|#...#|.#.#.|.#.#.|..#..",
  W: "#...#|#...#|#...#|#.#.#|##.##|#...#",
  X: "#..#|#..#|.##.|.##.|#..#|#..#",
  Y: "#.#|#.#|#.#|.#.|.#.|.#.",
  Z: "####|...#|..#.|.#..|#...|####",
  "$": ".#.|###|#..|###|..#|###",
  "+": "...|. #.|###|.#.|...|...".replace(" ", ""),
  "-": "...|...|###|...|...|...",
  "=": "...|###|...|###|...|...",
  ".": ".|.|.|.|.|#",
  ":": ".|#|.|.|#|.",
  "!": "#|#|#|#|.|#",
  "/": "...#|..#.|..#.|.#..|.#..|#...",
  "(": ".#|#.|#.|#.|#.|.#",
  ")": "#.|.#|.#|.#|.#|#.",
  ">": "#..|.#.|..#|.#.|#..|...",
  "<": "..#|.#.|#..|.#.|..#|...",
  "*": "...|#.#|.#.|#.#|...|...",
  "'": "#|#|.|.|.|.",
  ",": "..|..|..|..|.#|#.",
  "?": "###.|...#|.##.|.#..|....|.#..",
  "%": "#..#|...#|..#.|.#..|#...|#..%",
  "#": ".#.#|####|.#.#|####|.#.#|....",
  " ": "..|..|..|..|..|.."
};
var FM_ROWS = Object.fromEntries(
  Object.entries(FONT_M).map(([k, v]) => [k, v.replaceAll("%", "#").split("|")])
);
var glyphM = (ch) => FM_ROWS[ch] ?? FM_ROWS[ch.toUpperCase()];
var HATS = {
  tophat: ["...kkk...", "...kkk...", "...kak...", ".kkkkkkk."],
  toque: ["..wwwww..", ".wwwwwww.", "..wwwww..", "..kkkkk.."],
  feather: ["......a..", ".....a...", "..hhhhh..", ".hhhhhhh."],
  goggles: [".........", "..ccccc..", ".ccccccc.", ".ccaaacc."],
  pillbox: [".........", "...ccc...", "..ccccc..", "..aaaaa.."],
  fedora: [".........", "...kkk...", "..kkkkk..", ".kkaaakk."]
};
var BODY = ["..sssss..", "..seses..", "..sssss..", "...aaa...", "..ccccc..", ".cccaccc.", "scccacccs", ".cccaccc.", ".ccccccc.", "..pp.pp..", "..pp.pp..", ".kkk.kkk."];
var BODY_WALK = ["..sssss..", "..seses..", "..sssss..", "...aaa...", "..ccccc..", ".cccaccc.", "scccacccs", ".cccaccc.", ".ccccccc.", "..pp.pp..", ".pp...pp.", "kkk...kkk"];
var BODY_DRESS = ["..sssss..", "..seses..", "..sssss..", "...aaa...", "..ccccc..", ".cccaccc.", "scccacccs", "..ccccc..", ".ccccccc.", "ccccccccc", "...s.s...", "..kk.kk.."];
var STAR = ["...g...", "...g...", "ggggggg", ".ggggg.", "..ggg..", ".gg.gg.", "gg...gg"];
var HEART = [".kk.kk.", "kffkffk", "kfffffk", ".kfffk.", "..kfk..", "...k..."];
var NOTE = ["..kk", "..k.", "..k.", "kkk.", "kk.."];
var SUITCASE = ["..kkk..", ".k...k.", "kooooook", "kobooook", "kooooook", "kkkkkkkk"];
var BIRD_A = [".rr..", "rrrro", ".ggg.", "..y.."];
var BIRD_B = [".rr..", "rrrro", "ggg..", ".gy.."];
var FLY_A = ["g...g", ".ggg.", "..g.."];
var FLY_B = [".....", "ggggg", "..g.."];
var CLOUD = ["...ww....", ".wwwwww..", "wwwwwwwww", ".wwwwwww."];
var KEY = [".kkk......", "kg.gk.....", "kg.gkkkkkk", "kg.gk..k.k", ".kkk......"];
var PIGEON_A = ["....kk...", "...kwwk..", "kkkwwwwko", ".kwwggwk.", "..kwwwk..", "...k.k..."];
var PIGEON_B = [".........", "k..kk....", "kk.kwwk..", "kwwwwwwko", ".kwwggwk.", "...k.k..."];
var MANAGER = ["..kkkkk..", ".kssssk..", "kssssssk.", "ksekseskk", "kssssssk.", "kmmmmmmk.", ".ksmmsk..", "..kssk...", ".kccwcck.", "kcccwccck"];
var SKY_STAGES = {
  sunset: { bands: ["#e8875a", "#f2b07a", "#f7d9a8"], cloud: "#fbd3c0", sun: true, stars: false, city: "#8a5a6e" },
  dusk: { bands: ["#4a3a6e", "#8a5a86", "#d98a7a"], cloud: "#b07a9a", sun: false, stars: true, city: "#3b2f52" },
  night: { bands: ["#0b2545", "#173763", "#234a7e"], cloud: "#3a5d8a", sun: false, stars: true, city: "#07172e" },
  predawn: { bands: ["#2a2a5a", "#6a4a7a", "#c4807a"], cloud: "#8a6a8a", sun: false, stars: true, city: "#2a2440" },
  morning: { bands: ["#f2a65a", "#f7c98a", "#fbe8c0"], cloud: "#fff0dc", sun: true, stars: false, city: "#9a6a5a" },
  esports: { bands: ["#0077b6", "#00aeef", "#7dd3fc"], cloud: "#e0f2fe", sun: true, stars: false, city: "#0b2545" }
};
function clockLabel(shiftNo) {
  const h = (20 + shiftNo - 1) % 24;
  const h12 = h % 12 || 12;
  return h12 + (h < 12 ? " AM" : " PM");
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f)));
  return "#" + [ch(n >> 16), ch(n >> 8 & 255), ch(n & 255)].map((v) => v.toString(16).padStart(2, "0")).join("");
}
var SH_CACHE = /* @__PURE__ */ new Map();
var sh = (hex, f) => {
  const k = hex + f;
  const hit = SH_CACHE.get(k);
  if (hit) return hit;
  const val = shade(hex, f);
  SH_CACHE.set(k, val);
  return val;
};
function createShaftRenderer(initial = {}) {
  let theme2 = initial.theme ?? "sky";
  let defaultRole = initial.roleLabel ?? "P1";
  let defaultAccent = initial.accentColor ?? "#00aeef";
  let defaultGhost = Boolean(initial.ghostMode);
  let off = null;
  let g = null;
  let T = 0;
  let walkers = [];
  let prevWait = /* @__PURE__ */ new Map();
  let prevPax = /* @__PURE__ */ new Map();
  let lastElapsed = 0;
  let lastT = 0;
  let shownScore = 0;
  let tipsBump = 0;
  let prevScore = 0;
  let prevCab = "parked";
  let prevVy = 0;
  let prevHold = false;
  let flyers = [];
  let puffs = [];
  let ripples = [];
  const P = () => theme2 === "hotel" ? HOTEL_PALETTE : SKY_PALETTE;
  function R(x, y, w, h, c) {
    if (!g) return;
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function A(alpha, fn) {
    if (!g) return;
    const prev = g.globalAlpha;
    g.globalAlpha = prev * alpha;
    fn();
    g.globalAlpha = prev;
  }
  const tw = (s, k = 1) => k === 1 ? [...String(s)].reduce((acc, ch) => acc + (glyphM(ch)?.[0].length ?? 3) + 1, 0) - 1 : String(s).length * 4 * k - k;
  function text(str, x, y, c, k = 1, align = "left") {
    if (!g) return 0;
    const s = String(str);
    const w = tw(s, k);
    let sx = Math.round(align === "center" ? x - w / 2 : align === "right" ? x - w : x);
    g.fillStyle = c;
    const yy = Math.round(y);
    for (const ch0 of s) {
      const gm = k === 1 ? glyphM(ch0) : null;
      if (gm) {
        for (let r = 0; r < 6; r++) {
          for (let col = 0; col < gm[r].length; col++) {
            if (gm[r][col] === "#") g.fillRect(sx + col, yy + r, 1, 1);
          }
        }
        sx += gm[0].length + 1;
        continue;
      }
      const gl = FONT[ch0] ?? FONT[ch0.toUpperCase()];
      if (gl) {
        for (let i = 0; i < 15; i++) {
          if (gl[i] === "1") g.fillRect(sx + i % 3 * k, yy + (k === 1 ? 1 : 0) + Math.floor(i / 3) * k, k, k);
        }
      }
      sx += 4 * k;
    }
    return w;
  }
  function textS(str, x, y, c, sc, k = 1, align = "left") {
    text(str, x, y + k, sc, k, align);
    return text(str, x, y, c, k, align);
  }
  function spr(rows, pal, x, y, k = 1, outline = null) {
    if (!g) return;
    x = Math.round(x);
    y = Math.round(y);
    if (outline) {
      g.fillStyle = outline;
      for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
          if (rows[r][c] === ".") continue;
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
  function disc(cx, cy, r, c) {
    if (!g) return;
    g.fillStyle = c;
    for (let dy = -r; dy <= r; dy++) {
      const dx = Math.floor(Math.sqrt(r * r - dy * dy) + 0.35);
      g.fillRect(Math.round(cx - dx), Math.round(cy + dy), dx * 2 + 1, 1);
    }
  }
  function ring(cx, cy, r, c) {
    if (!g) return;
    g.fillStyle = c;
    const n = Math.max(12, Math.round(r * 7));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
    }
  }
  function line(x0, y0, x1, y1, c) {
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
    for (; ; ) {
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
  function pill(x, y, w, h, fill, border) {
    R(x + 1, y, w - 2, h, border);
    R(x, y + 1, w, h - 2, border);
    R(x + 1, y + 1, w - 2, h - 2, fill);
  }
  function person(hat, coat, accent, skin, x, y, opts = {}) {
    const C = P();
    const k = opts.k ?? 1;
    const body = opts.dress ? BODY_DRESS : opts.walk ? BODY_WALK : BODY;
    const rows = HATS[hat].concat(body);
    const pal = { k: C.ink, a: accent, c: coat, s: opts.angry ? "#e8907a" : skin, e: C.ink, w: C.white, h: C.hair, p: C.pants };
    spr(rows, pal, x - 4 * k, y - 16 * k, k, C.ink);
  }
  function wallpaper(x, y, w, h, base, step = 5) {
    R(x, y, w, h, base);
    const d = sh(base, -0.05);
    for (let i = x + 2; i < x + w; i += step) R(i, y, 1, h, d);
  }
  function landing(meta, fy, state) {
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
    R(3, fy - 31, 13, 28, C.woodD);
    R(4, fy - 30, 11, 27, C.wood);
    R(5, fy - 28, 9, 10, C.woodL);
    R(5, fy - 16, 9, 11, C.woodL);
    R(13, fy - 17, 1, 2, C.gold);
    const isDrop = state.cab.passengers.some((p) => p.dest === meta.floor);
    const isWait = state.waiting.some((g0) => g0.floor === meta.floor);
    const isCabHere = Math.abs(yToFloorFloat(state.cab.y) - meta.floor) < 0.35;
    R(3, top + 7, 13, 10, isDrop ? C.white : isWait ? C.gold : C.brass);
    R(4, top + 8, 11, 8, isDrop ? C.gold : isWait ? C.green : C.primary);
    text(meta.floor + "F", 9.5, top + 9, isDrop ? C.ink : isWait ? C.white : C.gold, 1, "center");
    if (isCabHere) R(17, top + 7, 2, 10, C.accent);
    const lit = 0.55 + 0.1 * Math.sin(T * 3 + meta.floor);
    A(lit * 0.35, () => disc(24, top + 11, 4, C.accent));
    R(23, top + 9, 3, 3, C.cream);
    R(23, top + 12, 3, 1, C.brass);
    R(24, top + 13, 1, 3, C.brassD);
    const waiting = state.waiting.some((g0) => g0.floor === meta.floor);
    R(54, fy - 24, 4, 8, C.brassD);
    R(55, fy - 23, 2, 2, waiting && Math.floor(T * 4) % 2 ? C.gold : C.ink2);
    R(55, fy - 20, 2, 2, C.ink2);
    R(SHAFT_L - 2, top, 2, 48, C.brassD);
    R(SHAFT_L - 2, top, 1, 48, C.brass);
  }
  function roomBase(meta, fy, wall, stripes = true) {
    const C = P();
    const top = fy - 48;
    if (stripes) wallpaper(SHAFT_R, top, W - SHAFT_R, 48, wall);
    else R(SHAFT_R, top, W - SHAFT_R, 48, wall);
    R(SHAFT_R, top, W - SHAFT_R, 1, C.ink);
    R(SHAFT_R, top + 1, W - SHAFT_R, 2, meta.trim);
    R(SHAFT_R, top + 3, W - SHAFT_R, 1, C.brass);
  }
  function roomTail(meta, fy, floorCol) {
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
  function drawLobby(meta, fy, state) {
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
    spr(["...l...l..", ".ll.l.ll..", "l..lll..l.", "...lLl....", "..l.L.l...", "....L.....", "....L....."], { l: C.leaf, L: C.leafD }, 122 + sway, fy - 22);
    R(123, fy - 15, 8, 1, C.terra);
    R(124, fy - 14, 6, 10, C.terra);
    R(124, fy - 11, 6, 1, sh(C.terra, -0.3));
    R(136, fy - 16, 40, 2, C.brass);
    R(137, fy - 14, 38, 10, C.wood);
    for (let i = 139; i < 173; i += 6) R(i, fy - 13, 4, 8, C.woodL);
    const hop = state.flashKind === "bell" && state.flashTimer > 0 ? 1 : 0;
    R(146, fy - 18 - hop, 5, 2, C.gold);
    R(148, fy - 19 - hop, 1, 1, C.gold);
    R(145, fy - 17, 7, 1, C.brassD);
    roomTail(meta, fy, C.primaryD);
  }
  function drawCafe(meta, fy) {
    const C = P();
    const top = fy - 48;
    roomBase(meta, fy, meta.wall);
    for (const lx of [134, 164]) {
      R(lx, top + 4, 1, 5, C.ink);
      R(lx - 3, top + 9, 7, 2, theme2 === "sky" ? C.brass : C.green);
      R(lx - 2, top + 11, 5, 1, C.gold);
      A(0.2, () => disc(lx, top + 14, 4, C.accent));
    }
    R(139, top + 15, 24, 12, C.woodD);
    R(140, top + 16, 22, 10, C.ink2);
    text(theme2 === "sky" ? "CAFE" : "CAKE", 151, top + 17, C.cream, 1, "center");
    R(143, top + 24, 9, 1, theme2 === "sky" ? C.sky : C.pink);
    R(154, top + 24, 5, 1, C.gold);
    R(123, fy - 13, 52, 10, C.woodL);
    R(123, fy - 13, 52, 1, C.brass);
    for (let i = 126; i < 172; i += 8) R(i, fy - 11, 6, 6, C.wood);
    A(0.55, () => R(123, fy - 23, 52, 10, C.skyL));
    R(123, fy - 24, 52, 1, C.cream);
    R(123, fy - 23, 1, 10, C.cream);
    R(174, fy - 23, 1, 10, C.cream);
    R(126, fy - 18, 7, 4, theme2 === "sky" ? C.sky : C.pink);
    R(126, fy - 19, 7, 1, C.cream);
    R(129, fy - 20, 1, 1, C.gold);
    R(136, fy - 18, 7, 4, C.choc);
    R(136, fy - 19, 7, 1, sh(C.choc, 0.3));
    const mac = [theme2 === "sky" ? C.sky : C.pink, C.greenL, C.gold, C.cream2];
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
  function drawPartyRoom(meta, fy) {
    const C = P();
    const top = fy - 48;
    roomBase(meta, fy, theme2 === "sky" ? C.purpleD : HOTEL_PALETTE.purpleD);
    A(0.12 + 0.03 * Math.sin(T * 2), () => {
      for (let y = top + 4; y < fy - 3; y++) {
        const hw = 3 + (y - top) * 0.33;
        R(150 - hw, y, hw * 2, 1, theme2 === "sky" ? C.skyL : C.cream);
      }
    });
    if (theme2 === "sky") {
      R(124, top + 14, 34, 18, C.ink);
      R(125, top + 15, 32, 16, "#08203e");
      for (let i = 0; i < 6; i++) {
        const bh = 3 + (Math.floor(T * 6) + i * 3) % 8;
        R(128 + i * 4, top + 29 - bh, 3, bh, i % 2 ? C.sky : C.gold);
      }
      const beat = Math.floor(T * 2.5) % 2;
      person("fedora", C.primary, C.sky, SKINS[2], 164, fy - 3 - beat);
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
      person("fedora", C.purple, C.gold, SKINS[2], 152, fy - 3 - beat);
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
    R(169, fy - 15 - Math.floor(T * 8) % 2, 1, 1, C.gold);
    roomTail(meta, fy, C.primaryD);
  }
  function drawLounge(meta, fy) {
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
    const bx = 125 + T * 7 % 22;
    if (bx < 141) spr(Math.floor(T * 6) % 2 ? FLY_A : FLY_B, { g: C.ink2 }, bx, top + 20 + Math.round(Math.sin(T * 3)));
    R(160, top + 4, 1, 7, C.brassD);
    R(156, top + 12, 9, 1, C.brass);
    R(154, top + 13, 13, 1, C.brass);
    for (let x = 153; x <= 167; x += 2) R(x, top + 14, 1, 17, C.brass);
    R(152, top + 31, 17, 2, C.brassD);
    R(152, top + 30, 17, 1, C.gold);
    const hopX = Math.floor(T * 1.5) % 2 ? 156 : 161;
    spr(Math.floor(T * 4) % 2 ? BIRD_A : BIRD_B, { r: theme2 === "sky" ? C.sky : C.red, o: C.orange, g: C.green, y: C.gold }, hopX, top + 20 - Math.floor(T * 3) % 2);
    spr(["l.l.l.l", ".lLlLl.", "l.lLl.l", "..lLl.."], { l: C.leaf, L: C.leafD }, 170, fy - 11);
    R(171, fy - 7, 6, 4, C.terra);
    roomTail(meta, fy, C.woodL);
  }
  function skyOf(state) {
    if (state.phase === "dawn") return SKY_STAGES.morning;
    if (state.boothBlitz) return isRush(state) ? SKY_STAGES.sunset : SKY_STAGES.esports;
    const n = state.phase === "title" || state.phase === "story" ? 1 : state.shiftNo;
    return n <= 1 ? SKY_STAGES.sunset : n === 2 ? SKY_STAGES.dusk : n < WIN_SHIFT - 2 ? SKY_STAGES.night : n < WIN_SHIFT ? SKY_STAGES.predawn : SKY_STAGES.morning;
  }
  function drawTerrace(meta, fy, state) {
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
        if ((i + Math.floor(T * 2)) % 4) R(SHAFT_R + 4 + i * 23 % 52, top + 6 + i * 11 % 18, 1, 1, C.cream);
      }
    }
    if (g) {
      g.save();
      g.beginPath();
      g.rect(SHAFT_R, top + 4, W - SHAFT_R, 40);
      g.clip();
      spr(CLOUD, { w: sk.cloud }, SHAFT_R - 10 + T * 3 % 75, top + 9);
      spr(CLOUD, { w: sk.cloud }, SHAFT_R - 10 + (T * 2 + 40) % 75, top + 18);
      g.restore();
    }
    const skyline = [[121, 8], [127, 12], [133, 6], [139, 15], [146, 9], [152, 18], [160, 7], [165, 11], [172, 14]];
    for (const [x, h] of skyline) {
      R(x, fy - 11 - h, 6, h, sk.city);
      if (h > 10) R(x + 2, fy - 8 - h, 1, 1, C.cream);
      if (!sk.sun) {
        for (let yy = fy - 9 - h; yy < fy - 12; yy += 3) {
          if ((x + yy) % 2) R(x + 1 + (x + yy) % 4, yy, 1, 1, C.gold);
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
  function drawShaft(state) {
    const C = P();
    R(SHAFT_L, TOP, SHAFT_R - SHAFT_L, BOT - TOP, C.shaft);
    for (let y = TOP; y < BOT; y += 6) {
      A(0.45, () => {
        R(SHAFT_L, y, SHAFT_R - SHAFT_L, 1, C.shaft2);
        const o = y / 6 % 2 ? 0 : 6;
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
    R(106, cwy + 1, 5, 12, "#6b7280");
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
        spr(["k..", "kk.", "kkk", "kk.", "k.."], { k: C.gold }, SHAFT_L + 5 + blink, fy - 2);
        spr(["..k", ".kk", "kkk", ".kk", "..k"], { k: C.gold }, SHAFT_R - 8 - blink, fy - 2);
      }
      if (state.flashTimer > 0 && state.flashFloor === f) {
        const a = Math.min(0.7, state.flashTimer * 1.4);
        const col = state.flashKind === "perfect" ? C.gold : state.flashKind === "miss" ? C.red : C.greenL;
        A(a, () => R(SHAFT_L + 3, fy - 11, SHAFT_R - SHAFT_L - 6, 22, col));
      }
    }
  }
  function targetPills(state) {
    const C = P();
    for (let f = 1; f <= FLOORS; f++) {
      if (!isTargetFloor(state, f)) continue;
      const fy = Math.round(floorY(f) / S);
      const riding = state.cab.passengers.some((p) => p.dest === f);
      const label = (riding ? "DROP " : "PICK ") + f + "F";
      const w = tw(label) + 6;
      pill(SHAFT_CX - Math.floor(w / 2), fy - 5, w, 10, C.ink, C.gold);
      text(label, SHAFT_CX, fy - 3, C.gold, 1, "center");
    }
  }
  function waitingGuest(g0, state) {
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
      text("CRITIC", 16, fy - 55, C.primary, 1, "center");
    }
    if (pct < 0.55) {
      const d = (T * 1.6 + g0.bobSeed) % 1;
      A(1 - d, () => R(45 + jitter, fy - 19 + Math.round(d * 6), 1, 2, C.sky));
    }
    if (angry && Math.floor(T * 3) % 2) {
      pill(44, fy - 30, 7, 10, C.cream, C.red);
      text("!", 47.5, fy - 28, C.red, 1, "center");
    }
    const up = g0.dest > g0.floor;
    pill(21, fy - 45, 30, 13, up ? C.primary : C.teal, C.gold);
    const ax = 25;
    const ay = fy - 42;
    for (let r = 0; r < 4; r++) {
      const rr = up ? r : 3 - r;
      R(ax + 3 - rr, ay + r * 2, rr * 2 + 1, 2, C.cream);
    }
    text(g0.dest + "F", 41, fy - 43, C.cream, 2, "center");
    R(21, fy - 31, 30, 4, C.ink);
    R(22, fy - 30, Math.max(1, Math.round(28 * pct)), 2, pct > 0.48 ? C.greenL : pct > 0.24 ? C.gold : C.red);
  }
  function drawCab(state, hidden, isGhost) {
    const C = P();
    const sq = state.cab.squash;
    const w = Math.round(CAB_W / S * (1 - sq * 0.55));
    const h = Math.round(CAB_H / S * (1 + sq));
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
          const sx = SHAFT_L + 6 + (i * 37 + Math.floor(T * 60)) % (SHAFT_R - SHAFT_L - 12);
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
      const lamp = state.cab.state === "moving" ? Math.floor(T * 8) % 2 ? C.white : C.gold : C.gold;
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
      person("pillbox", C.primary, C.gold, SKINS[0], ix + 5, floorLine);
      R(ix + 10, floorLine - 13, 4, 6, C.brassD);
      if (state.holding) line(ix + 12, floorLine - 10, ix + 12, floorLine - 15, C.ink);
      else line(ix + 12, floorLine - 10, ix + 15, floorLine - 13, C.ink);
      const pax = state.cab.passengers;
      const slots = pax.length === 1 ? [ix + iw - 12] : [ix + iw - 20, ix + iw - 9];
      pax.forEach((p, i) => {
        if (hidden.has(p.id)) return;
        const sk = SKINS[p.id * 7 % 3];
        const px = slots[i] ?? ix + iw - 9;
        person(p.arch.hat, p.arch.coat, p.arch.accent, sk, px, floorLine, { dress: p.arch.dress });
        if (p.critic) spr(STAR, { g: C.gold }, px + 1, floorLine - 25 - Math.floor(T * 3) % 2, 1, C.ink);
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
      const lbl = "JAMMED! TAP";
      const bw = tw(lbl) + 6;
      pill(SHAFT_CX - Math.floor(bw / 2), y - 12, bw, 10, C.gold, C.primary);
      text(lbl, SHAFT_CX, y - 10, C.primary, 1, "center");
    } else if (state.cab.passengers.length) {
      const lbl = "> " + state.cab.passengers.map((p) => p.dest + "F").join(" ");
      const big = tw(lbl, 2) + 6 <= 64;
      const bw = tw(lbl, big ? 2 : 1) + 6;
      const bh = big ? 14 : 10;
      pill(SHAFT_CX - Math.floor(bw / 2), y - bh - 2, bw, bh, C.primary, C.gold);
      text(lbl, SHAFT_CX, y - bh, C.cream, big ? 2 : 1, "center");
    }
    return { x, y, w, h, bot };
  }
  function shaftThings(state) {
    const C = P();
    if (state.phase !== "playing" && state.phase !== "break") return;
    for (const p of state.pickups) {
      const y = Math.round(p.y / S);
      const bob = Math.round(Math.sin(T * 4 + p.y) * 1.5);
      if (p.t > PICKUP_LIFE - 2 && Math.floor(T * 8) % 2) continue;
      A(0.3 + 0.15 * Math.sin(T * 6), () => disc(SHAFT_CX, y + bob, 7, C.gold));
      if (p.kind === "coin") {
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
      const pal = { k: C.ink, w: "#b9b3ad", g: C.greenL, o: C.orange };
      spr(pg.dir > 0 ? rows : rows.map((r) => [...r].reverse().join("")), pal, x - 9, y, 2);
    }
  }
  function eventWorld(state) {
    const C = P();
    const ev = state.event;
    if (!ev || state.phase !== "playing") return;
    if (ev.kind === "blackout") {
      const flick = ev.t < 0.6 ? Math.floor(ev.t * 20) % 2 ? 0.2 : 0.85 : 0.86;
      A(flick, () => R(0, TOP, W, BOT - TOP, "#0b0807"));
      for (let f = 1; f <= FLOORS; f++) {
        if (!isTargetFloor(state, f)) continue;
        const fy = Math.round(floorY(f) / S);
        const pt = Math.round(tolPerfect(state) / S);
        A(0.75 + 0.2 * Math.sin(T * 8), () => R(SHAFT_L + 5, fy - pt, SHAFT_R - SHAFT_L - 10, pt * 2 + 1, C.gold));
      }
    }
    if ((ev.kind === "party" || ev.kind === "gala") && ev.floor) {
      const fy = Math.round(floorY(ev.floor) / S);
      const top = fy - 44;
      const hue = [C.pink, C.gold, C.greenL, C.sky][Math.floor(T * 6) % 4];
      A(0.38, () => R(SHAFT_R + 1, top, W - SHAFT_R - 1, 44, hue));
      for (let i = 0; i < 14; i++) {
        const cx = SHAFT_R + 3 + (i * 37 + Math.floor(T * 30)) % (W - SHAFT_R - 6);
        const cy = top + (i * 13 + Math.floor(T * 40) * (1 + i % 3)) % 42;
        R(cx, cy, 1, 2, [C.pink, C.gold, C.greenL, C.red][i % 4]);
      }
      pill(W - 34, top + 14, 32, 12, C.gold, C.primary);
      text(ev.kind === "gala" ? "GALA" : "PARTY", W - 18, top + 15, C.primary, 1, "center");
      pill(W - 26, top + 27, 18, 10, C.primary, C.gold);
      text("x3", W - 17, top + 28, C.gold, 1, "center");
    }
  }
  function trackWalkers(state) {
    if (state.phase === "title" || state.elapsed < lastElapsed) {
      walkers = [];
      prevWait = /* @__PURE__ */ new Map();
      prevPax = /* @__PURE__ */ new Map();
    }
    lastElapsed = state.elapsed;
    const paxNow = new Map(state.cab.passengers.map((p) => [p.id, p]));
    const waitNow = new Map(state.waiting.map((g0) => [g0.id, g0]));
    for (const [id, g0] of prevWait) {
      if (waitNow.has(id)) continue;
      const boarded = paxNow.has(id);
      walkers.push({
        id,
        kind: boarded ? "in" : "huff",
        arch: g0.arch,
        floor: g0.floor,
        t0: T,
        skin: boarded ? SKINS[id * 7 % 3] : SKINS[Math.floor(g0.bobSeed * 10) % 3]
      });
    }
    for (const [id, p] of prevPax) {
      if (paxNow.has(id)) continue;
      walkers.push({
        id,
        kind: "out",
        arch: p.arch,
        floor: state.cab.parkedFloor,
        t0: T,
        skin: SKINS[id * 7 % 3],
        say: state.flashKind === "perfect" ? "BRAVO!" : "THANKS!"
      });
    }
    prevWait = waitNow;
    prevPax = paxNow;
    walkers = walkers.filter((w) => T - w.t0 < (w.kind === "in" ? 0.42 : w.kind === "out" ? 0.75 : 0.85));
  }
  function drawWalkers(box) {
    const C = P();
    for (const w of walkers) {
      const len = w.kind === "in" ? 0.42 : w.kind === "out" ? 0.75 : 0.85;
      const p = Math.max(0, Math.min(1, (T - w.t0) / len));
      const fy = Math.round(floorY(w.floor) / S);
      let x = 40;
      let y = fy - 3;
      const say = w.kind === "huff" ? "HMPH!" : w.say;
      if (w.kind === "in") {
        x = 40 + (box.x + box.w - 15 - 40) * p;
        y = box.bot - 3;
      } else if (w.kind === "out") {
        x = box.x + box.w - 15 + (9 - (box.x + box.w - 15)) * p;
      } else {
        x = 40 - 54 * p;
      }
      const a = w.kind === "in" ? 1 : 1 - Math.max(0, Math.min(1, (p - 0.8) / 0.2));
      A(a, () => {
        person(w.arch.hat, w.arch.coat, w.arch.accent, w.skin, Math.round(x), y - Math.floor((T - w.t0) * 10) % 2, {
          walk: !w.arch.dress && Math.floor((T - w.t0) * 10) % 2 === 0,
          dress: w.arch.dress,
          angry: w.kind === "huff"
        });
        if (say) {
          const bw = tw(say) + 6;
          const bx = Math.max(1, Math.min(SHAFT_L - bw, Math.round(x) - Math.floor(bw / 2)));
          pill(bx, y - 32, bw, 10, C.cream, w.kind === "huff" ? C.red : C.primary);
          text(say, bx + bw / 2, y - 30, w.kind === "huff" ? C.red : C.primary, 1, "center");
        }
      });
    }
  }
  function motionFx(state, box, dt) {
    const C = P();
    if (state.score < prevScore || state.phase === "title") {
      shownScore = state.score;
      flyers = [];
    } else if (state.score > prevScore) {
      const n = Math.max(1, Math.min(6, Math.ceil((state.score - prevScore) / 60)));
      for (let i = 0; i < n; i++) flyers.push({ x0: SHAFT_CX + i % 3 * 4 - 4, y0: box.y + box.h / 2, t: -i * 0.05 });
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
    if (state.phase === "playing") {
      if (prevCab === "moving" && state.cab.state === "parked") {
        for (let i = 0; i < 8; i++) {
          puffs.push({
            x: box.x + (i < 4 ? 2 : box.w - 2),
            y: box.bot - 1,
            vx: (i < 4 ? -1 : 1) * (8 + i % 4 * 7),
            vy: -4 - i % 3 * 4,
            t: 0,
            c: C.cream2,
            life: 0.45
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
            vy: (yy === box.y ? 1 : -1) * (10 + i % 3 * 8),
            t: 0,
            c: i % 2 ? C.gold : C.white,
            life: 0.3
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
  function fx(state, box) {
    const C = P();
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      const px = Math.round(pt.x / S);
      const py = Math.round(pt.y / S);
      A(a, () => {
        if (pt.kind === "star") {
          R(px - 1, py, 3, 1, pt.color);
          R(px, py - 1, 1, 3, pt.color);
          R(px, py, 1, 1, C.white);
        } else if (pt.kind === "coin") {
          R(px - 1, py - 1, 3, 3, C.ink);
          R(px, py - 1, 1, 3, C.gold);
          R(px - 1, py, 3, 1, C.gold);
        } else {
          R(px, py, pt.size > 6 ? 2 : 1, pt.size > 6 ? 2 : 1, pt.color);
        }
      });
    }
    if (state.flashKind === "perfect" && state.flashTimer > 0) {
      const p = 1 - state.flashTimer / 0.55;
      A(1 - p, () => {
        ring(SHAFT_CX, box.y + box.h / 2, 8 + p * 40, C.gold);
        ring(SHAFT_CX, box.y + box.h / 2, 4 + p * 26, C.white);
      });
      const yy = box.y - 26 - Math.round(p * 6);
      A(Math.min(1, state.flashTimer * 4), () => textS("DING!", SHAFT_CX, yy, C.gold, C.primaryD, 3, "center"));
    }
    const latestPop = state.popups[state.popups.length - 1];
    if (latestPop) {
      const a = Math.min(1, latestPop.life * 2);
      const txt = latestPop.text.replace("\u2665", "<3").replace("\u2192", ">");
      const w = tw(txt) + 6;
      const x = Math.max(2, Math.min(W - 2 - w, Math.round(SHAFT_CX - w / 2)));
      const py = TOP + 1;
      A(a, () => {
        pill(x, py, w, 10, C.cream, latestPop.color);
        text(txt, x + 3, py + 2, latestPop.color);
      });
    }
  }
  function hud(state, roleLabel, accentColor, ghostMode) {
    const C = P();
    R(0, 0, W, TOP, C.primary);
    for (let x = 2; x < W; x += 6) R(x, 1, 2, 1, C.primaryL);
    R(0, TOP - 3, W, 1, C.gold);
    R(0, TOP - 2, W, 2, C.brassD);
    text(state.boothBlitz ? roleLabel : "TIPS", 4, 1, state.boothBlitz ? accentColor : C.gold);
    textS("$" + state.score, 4, 9, tipsBump > 0 && Math.floor(T * 20) % 2 ? C.gold : C.cream, C.primaryD, 2);
    const mult = Math.min(4, 1 + Math.floor(state.combo / 2));
    const hot = state.combo >= 2;
    const rush = isRush(state);
    pill(64, 3, 46, 17, hot ? C.gold : rush ? C.orange : C.primaryD, hot || rush ? C.white : C.primaryL);
    text(hot ? "STREAK " + state.combo : rush ? "RUSH 2X" : "COMBO", 87, 4, hot ? C.primaryD : rush ? C.ink : C.gold, 1, "center");
    text("x" + mult * (rush ? 2 : 1), 87, 11, hot ? C.ink : C.cream, 1, "center");
    if (state.boothBlitz) {
      const rem = Math.max(0, BOOTH_BLITZ_SECONDS - state.elapsed);
      if (ghostMode) {
        pill(116, 4, 60, 15, C.primaryD, "#38bdf8");
        text("GHOST", 146, 8, "#7dd3fc", 1, "center");
      } else {
        pill(116, 4, 60, 15, rem <= 10 ? "#7f1d1d" : C.primaryD, rem <= 10 ? C.red : C.gold);
        text(rem.toFixed(1) + "S", 146, 8, rem <= 10 ? "#fca5a5" : C.cream, 1, "center");
      }
      if (state.walkouts > 0) {
        R(0, TOP - 3, Math.min(W, state.walkouts * 18), 1, C.red);
      }
      if (rush) {
        R(0, TOP - 3, W, 1, Math.floor(T * 8) % 2 ? C.white : C.orange);
      }
    } else {
      if (state.event && state.phase === "playing") {
        const left = Math.max(0, 1 - state.event.t / 12);
        R(0, TOP - 3, Math.round(W * left), 1, Math.floor(T * 6) % 2 ? C.white : C.orange);
      }
      for (let i = 0; i < state.maxHearts; i++) {
        const alive = i < state.hearts;
        const pulse = alive && state.hearts === 1 && Math.floor(T * 4) % 2;
        spr(HEART, { k: C.ink, f: alive ? pulse ? C.white : C.gold : C.primaryD }, 118 + i * 10, 7);
      }
      if (state.goldKey) spr(KEY, { k: C.ink, g: Math.floor(T * 4) % 2 ? C.white : C.gold }, 118 + state.maxHearts * 10, 8);
    }
  }
  function consolePanel(state, roleLabel) {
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
      const a = Math.PI * 1.08 + (f - 1) / (FLOORS - 1) * (Math.PI * 0.84);
      const near = Math.abs(ff - f) < 0.3;
      text(String(f), dx + Math.cos(a) * 13.5, dy + Math.sin(a) * 13.5 - 2, near ? C.primary : C.ink, 1, "center");
    }
    const na = Math.PI * 1.08 + (ff - 1) / (FLOORS - 1) * (Math.PI * 0.84);
    line(dx, dy, dx + Math.cos(na) * 6.5, dy + Math.sin(na) * 6.5, C.primary);
    disc(dx, dy, 2, C.brass);
    text("FL " + Math.round(ff) + "F", dx, dy + 6, C.gold, 1, "center");
    const bx = 94;
    const by = 292;
    const press = Math.round(state.buttonDepress * 2);
    const isPassive = roleLabel === "BOT" || roleLabel === "GHOST" || roleLabel === "AI-1" || roleLabel === "AI-2";
    if (isPassive) {
      disc(bx, by + 1, 21, C.brassDD);
      disc(bx, by + 1, 19, C.ink2);
      const top = roleLabel === "GHOST" ? "GHOST" : "AUTO";
      const sub = state.holding ? "HOIST" : "GLIDE";
      text(top, bx, by - 5, "#7dd3fc", 1, "center");
      text(sub, bx, by + 4, "#cbd5e1", 1, "center");
    } else {
      if (state.phase !== "playing" || state.cab.state === "parked") {
        A(0.25 + 0.2 * Math.sin(T * 5), () => disc(bx, by + 1, 27, C.btnGlow));
      }
      const faceCol = theme2 === "sky" ? state.holding ? "#082f49" : "#0c4a6e" : state.holding ? "#4a1018" : "#7c1d26";
      disc(bx, by + 2, 24, C.ink);
      disc(bx, by + 2, 23, C.brassDD);
      disc(bx, by + 2 + press, 21, state.holding ? C.btnDown : C.brassD);
      disc(bx, by + press, 20, faceCol);
      R(bx - 5, by - 16 + press, 10, 2, C.white);
      let top = "HOLD";
      let sub = "TO HOIST";
      if (state.phase === "gameover") {
        top = "DONE";
        sub = "FINISH";
      } else if (state.phase === "dawn") {
        top = "HOLD";
        sub = "OVERTIME";
      } else if (state.phase === "break") {
        top = "TAP";
        sub = "TO STOP";
      } else if (state.phase === "story") {
        top = state.story && state.story.page < STORY_PAGES - 1 ? "TAP" : "HOLD";
        sub = state.story && state.story.page < STORY_PAGES - 1 ? "NEXT" : "START";
      } else if (state.cab.state === "parked") {
        top = "TAP";
        sub = state.cab.jammed ? "BELL!" : "OR HOLD";
      } else if (state.holding) {
        top = "LET GO";
        sub = "ON GOLD";
      }
      const k = tw(top, 2) <= 34 ? 2 : 1;
      text(top, bx, by - 7 + press, C.white, k, "center");
      text(sub, bx, by + 5 + press, C.gold, 1, "center");
    }
    pill(126, 272, 50, 40, C.ink2, C.brassD);
    if (state.boothBlitz) {
      text("VIP " + state.deliveries, 151, 276, C.gold, 1, "center");
      text("PERF " + state.perfectLandings, 151, 285, C.cream, 1, "center");
      text("MISS " + state.walkouts, 151, 294, state.walkouts > 0 ? "#fca5a5" : C.cream2, 1, "center");
      text("SEAT " + state.cab.passengers.length + "/" + maxCapacity(state), 151, 303, C.accent, 1, "center");
    } else {
      text(clockLabel(state.phase === "dawn" ? WIN_SHIFT : state.shiftNo), 151, 276, C.gold, 1, "center");
      text("CAB " + maxCapacity(state) + " VIP", 151, 285, C.cream, 1, "center");
      const toGo = WIN_SHIFT - state.shiftNo;
      text(state.sunrise ? "OVERTIME" : "DAWN " + toGo + "H", 151, 294, state.sunrise ? C.orange : C.cream2, 1, "center");
      for (let i = 0; i < 3; i++) R(137 + i * 10, 303, 6, 4, i < currentPhaseTier(state) ? C.gold : C.brassDD);
    }
  }
  function buttonFx(state, dt, roleLabel) {
    const C = P();
    const isPassive = roleLabel === "BOT" || roleLabel === "GHOST" || roleLabel === "AI-1" || roleLabel === "AI-2";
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
  function banner(state) {
    const C = P();
    const b = state.banner;
    if (!b || state.phase !== "playing") return;
    const inT = Math.min(1, b.t / 0.22);
    const outT = Math.min(1, Math.max(0, (BANNER_TIME - b.t) / 0.3));
    const ox = Math.round((1 - inT) * -W + (1 - outT) * W);
    const y = 44;
    const h = 33;
    A(0.92, () => R(ox, y, W, h, C.primaryD));
    R(ox, y, W, 1, C.gold);
    R(ox, y + h - 1, W, 1, C.gold);
    textS((b.tier >= WIN_SHIFT ? "OVERTIME" : "SHIFT " + b.tier) + " - " + clockLabel(b.tier), ox + W / 2, y + 3, C.gold, C.ink, 2, "center");
    spr(MANAGER, { k: C.ink, s: SKINS[0], e: C.ink, m: C.hair, c: C.ink2, w: C.cream }, ox + 5, y + 15);
    text(b.tier === 1 ? "KEEP VIPS HAPPY TILL 6 AM!" : "STEADY HANDS, BELLHOP.", ox + W / 2 + 6, y + 20, C.cream, 1, "center");
  }
  function missionLabel(m) {
    return { perfect: "PERFECT x" + m.goal, deliver: "DELIVER " + m.goal, nomiss: "NO WALKOUT", coins: "COINS x" + m.goal, streak: "STREAK " + m.goal + "x" }[m.kind];
  }
  function missionPill(state) {
    const C = P();
    const m = state.mission;
    if (!m || state.phase !== "playing" || state.banner) return;
    const head = m.done ? "DONE! +$" + MISSION_TIPS : m.failed ? "MISSED" : m.kind === "nomiss" ? "MISSION" : "MISSION " + m.n + "/" + m.goal;
    const x = SHAFT_R + 2;
    const w = W - x - 1;
    A(m.failed ? 0.6 : 1, () => {
      pill(x, TOP + 1, w, 18, m.done ? C.green : m.failed ? C.primaryD : C.ink2, m.done ? C.greenL : C.gold);
      text(head, x + w / 2, TOP + 3, m.done ? C.white : m.failed ? C.pink : C.cream, 1, "center");
      text(missionLabel(m), x + w / 2, TOP + 11, m.done ? C.white : m.failed ? C.pink : C.gold, 1, "center");
    });
  }
  function shop(state) {
    const C = P();
    const b = state.brk;
    if (state.phase !== "break" || !b) return;
    A(0.62, () => R(0, TOP, W, BOT - TOP, C.ink));
    A(0.94, () => R(0, 48, W, 162, C.primaryD));
    R(0, 48, W, 1, C.gold);
    R(0, 209, W, 1, C.gold);
    textS("TIP SHOP", W / 2, 56, C.gold, C.primaryD, 2, "center");
    text("YOUR TIPS $" + state.wallet, W / 2, 74, C.gold, 1, "center");
    b.cards.forEach((id, i) => {
      const up = UPGRADES[id];
      const price = b.picked === i && b.result === "bought" ? b.paid ?? 0 : upgradePrice(state, id);
      const x = 6 + i * 57;
      const sel = i === b.cursor;
      const y = 92 - (sel && b.picked < 0 ? 3 : 0);
      A(b.picked >= 0 && i !== b.picked ? 0.35 : 1, () => {
        if (sel) R(x - 2, y - 2, 54, 82, C.gold);
        R(x, y, 50, 78, C.cream);
        R(x + 1, y + 1, 48, 76, C.cream);
        text(up.name[0], x + 25, y + 18, C.ink, 1, "center");
        text(up.name[1], x + 25, y + 27, C.ink, 1, "center");
        text(up.desc, x + 25, y + 40, C.primary, 1, "center");
        const ok = state.wallet >= price || b.picked === i && b.result === "bought";
        pill(x + 9, y + 56, 32, 11, ok ? C.green : C.primaryD, ok ? C.greenD : C.red);
        text("$" + price, x + 25, y + 58, ok ? C.white : C.pink, 1, "center");
      });
    });
    text(b.picked < 0 ? "TAP TO STOP!" : b.result === "bought" ? "UPGRADE INSTALLED!" : "TOO PRICEY!", W / 2, 186, C.gold, 1, "center");
  }
  function dawnCard(state) {
    const C = P();
    if (state.phase !== "dawn" || !state.dawn) return;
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
    text("6 AM - SUNRISE!", W / 2, cy + 8, C.brassD, 1, "center");
    textS("SUNRISE!", W / 2, cy + 18, C.primary, C.cream2, 2, "center");
    text("OPENING NIGHT CLEARED", W / 2, cy + 36, C.ink, 1, "center");
    const rows = [
      ["TIPS", "$" + state.score],
      ["VIPS", String(state.deliveries)],
      ["PERFECTS", String(state.perfectLandings)],
      ["RAVES", String(state.raves)]
    ];
    rows.forEach(([label, val], i) => {
      if (t < 0.25 + i * 0.1) return;
      const ry = cy + 52 + i * 11;
      text(label, cx + 12, ry, C.ink2);
      text(val, cx + cw - 12, ry, C.primary, 1, "right");
      R(cx + 12, ry + 7, cw - 24, 1, C.cream2);
    });
    for (let i = 0; i < 14; i++) {
      const px = cx + 6 + (i * 29 + Math.floor(T * 18)) % (cw - 12);
      const py = cy + 3 + (i * 11 + Math.floor(T * 24) * (1 + i % 2)) % 18;
      R(px, py, 2, 2, [C.gold, C.accent, C.pink, C.greenL][i % 4]);
    }
    if (t >= DAWN_ARM && Math.floor(T * 2.5) % 2) {
      pill(30, cy + 112, 120, 14, C.primary, C.gold);
      text("HOLD = OVERTIME", W / 2, cy + 116, C.gold, 1, "center");
    }
  }
  function hints(state, box) {
    const C = P();
    if (state.phase !== "playing") return;
    if (state.cab.jammed && state.bellRings === 0) {
      const w = tw("TAP BELL!") + 6;
      pill(62 - w, BOT + 3, w, 10, C.gold, C.primary);
      text("TAP BELL!", 62 - w / 2, BOT + 5, C.primary, 1, "center");
    } else if (state.elapsed < 10 && state.deliveries === 0 && state.holding) {
      const near = nearestCatchFloor(state);
      if (near) {
        const w = tw("LET GO!") + 6;
        const hy = box.y >= TOP + 22 ? Math.max(TOP + 4, box.y - 16) : Math.min(BOT - 12, box.bot + 4);
        pill(SHAFT_CX - Math.floor(w / 2), hy, w, 10, C.gold, C.ink);
        text("LET GO!", SHAFT_CX, hy + 2, C.ink, 1, "center");
      }
    }
  }
  function resetFx() {
    walkers = [];
    prevWait = /* @__PURE__ */ new Map();
    prevPax = /* @__PURE__ */ new Map();
    lastElapsed = 0;
    shownScore = 0;
    prevScore = 0;
    tipsBump = 0;
    prevCab = "parked";
    prevVy = 0;
    prevHold = false;
    flyers = [];
    puffs = [];
    ripples = [];
  }
  return {
    setTheme(next) {
      theme2 = next;
    },
    resetFx,
    render(ctx, state, opts = {}) {
      if (!off) {
        off = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(W, H) : Object.assign(document.createElement("canvas"), { width: W, height: H });
        g = off.getContext("2d");
      }
      if (!g) return;
      const roleLabel = opts.roleLabel ?? defaultRole;
      const accentColor = opts.accentColor ?? defaultAccent;
      const ghostMode = opts.ghostMode ?? defaultGhost;
      T = (typeof performance !== "undefined" ? performance.now() : Date.now()) / 1e3;
      const rdt = lastT === 0 ? 1 / 60 : Math.min(0.05, Math.max(0, T - lastT));
      lastT = T;
      const C = P();
      g.save();
      g.fillStyle = C.ink;
      g.fillRect(0, 0, W, H);
      if (state.shake > 0.1) {
        g.translate(Math.round((Math.random() - 0.5) * state.shake / 2), Math.round((Math.random() - 0.5) * state.shake / 2));
      }
      const floorMeta = getFloorMeta(theme2);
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
      const hidden = new Set(walkers.filter((w) => w.kind === "in").map((w) => w.id));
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
        A(0.14, () => R(0, TOP, W, BOT - TOP, "#38bdf8"));
      }
      if (state.flashKind === "perfect" && state.flashTimer > 0.42) {
        A((state.flashTimer - 0.42) * 2.2, () => R(0, 0, W, H, C.white));
      }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      let z = 1;
      if (state.flashKind === "perfect" && state.flashTimer > 0.35) {
        z = 1 + 0.05 * Math.min(1, (state.flashTimer - 0.35) / 0.2);
      }
      const sw = W / z;
      const shh = H / z;
      const sx = Math.max(0, Math.min(W - sw, SHAFT_CX - sw / 2));
      const sy = Math.max(0, Math.min(H - shh, box.bot - 17 - shh / 2));
      ctx.drawImage(off, sx, sy, sw, shh, 0, 0, ctx.canvas.width, ctx.canvas.height);
    }
  };
}

// content/contests/2027-cloud9-jetbrains/bellhop-app/src/audio/sound.ts
function createSoundEngine() {
  let ctx = null;
  let muted = false;
  let active = false;
  let rushMode = false;
  let grooveTimer = null;
  let stepIdx = 0;
  const CHORDS = [
    [174.61, 220, 261.63, 329.63],
    [196, 246.94, 293.66, 349.23],
    [164.81, 196, 246.94, 293.66],
    [220, 261.63, 329.63, 392]
  ];
  const BASS = [174.61, 130.81, 196, 146.83, 164.81, 123.47, 220, 164.81];
  function ensureCtx() {
    if (muted) return null;
    if (typeof window === "undefined") return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended" && !document.hidden) {
      ctx.resume().catch(() => {
      });
    }
    return ctx;
  }
  function tone(freq, dur, opts = {}) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (opts.delay ?? 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = opts.type ?? "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(opts.gain ?? 0.14, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    osc.connect(g);
    if (typeof c.createStereoPanner === "function" && opts.pan) {
      const panner = c.createStereoPanner();
      panner.pan.value = opts.pan;
      g.connect(panner);
      panner.connect(c.destination);
    } else {
      g.connect(c.destination);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  function brushHit(dur = 0.04, vol = 0.018) {
    const c = ensureCtx();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 2600;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }
  function scheduleGroove() {
    if (grooveTimer !== null) {
      window.clearInterval(grooveTimer);
      grooveTimer = null;
    }
    if (!active || muted || typeof window === "undefined") return;
    const bpm = rushMode ? 126 : 112;
    const stepMs = Math.round(6e4 / bpm / 2);
    grooveTimer = window.setInterval(() => {
      if (muted || !active || document.hidden || !ctx || ctx.state !== "running") return;
      const bar = Math.floor(stepIdx / 8) % 4;
      const beat = stepIdx % 8;
      if (beat === 0 || beat === 4) {
        tone(BASS[bar * 2 + (beat === 4 ? 1 : 0)] / 2, 0.24, { type: "sine", gain: 0.036 });
      }
      if (beat === 0 || beat === 3 || beat === 6) {
        const chord = CHORDS[bar];
        for (const f of chord) tone(f, 0.2, { type: "triangle", gain: 0.012 });
      }
      brushHit(beat % 2 === 0 ? 0.045 : 0.025, beat === 2 || beat === 6 ? 0.022 : 0.01);
      stepIdx = (stepIdx + 1) % 32;
    }, stepMs);
  }
  function handleEvents(events, isRight = false) {
    if (muted || !events.length) return;
    const pan = isRight ? 0.35 : -0.35;
    const volScale = isRight ? 0.65 : 1;
    for (const ev of events) {
      if (ev.type === "ding") {
        const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
        const base = scale[Math.min(scale.length - 1, Math.max(0, (ev.combo ?? 1) - 1))];
        tone(base, 0.38, { type: "triangle", gain: 0.18 * volScale, pan });
        tone(base * 2, 0.28, { type: "sine", gain: 0.09 * volScale, pan });
      } else if (ev.type === "door") {
        tone(240, 0.09, { type: "triangle", gain: 0.1 * volScale, slideTo: 320, pan });
      } else if (ev.type === "deliver") {
        tone(659.25, 0.12, { type: "triangle", gain: 0.12 * volScale, pan });
        tone(987.77, 0.2, { type: "triangle", gain: 0.12 * volScale, delay: 0.06, pan });
      } else if (ev.type === "bell") {
        tone(1174.66, 0.26, { type: "sine", gain: 0.14 * volScale, pan });
        tone(2349.32, 0.16, { type: "sine", gain: 0.06 * volScale, pan });
      } else if (ev.type === "coin") {
        tone(1975.5, 0.05, { type: "square", gain: 0.045 * volScale, pan });
        tone(2637, 0.14, { type: "square", gain: 0.045 * volScale, delay: 0.04, pan });
      } else if (ev.type === "key" || ev.type === "buy" || ev.type === "mission" || ev.type === "rave") {
        [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0.16, { type: "triangle", gain: 0.09 * volScale, delay: i * 0.05, pan }));
      } else if (ev.type === "coo") {
        tone(330, 0.1, { type: "sine", gain: 0.05 * volScale, slideTo: 280, pan });
      } else if (ev.type === "pigeon") {
        tone(140, 0.18, { type: "triangle", gain: 0.16 * volScale, slideTo: 70, pan });
      } else if (ev.type === "miss") {
        tone(220, 0.22, { type: "sawtooth", gain: 0.09 * volScale, slideTo: 120, pan });
      } else if (ev.type === "rush") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, { type: "triangle", gain: 0.14, delay: i * 0.06 }));
      } else if (ev.type === "countdown") {
        tone(ev.sec === 1 ? 1046.5 : 783.99, 0.09, { type: "triangle", gain: 0.12 });
      } else if (ev.type === "buzzer") {
        tone(392, 0.18, { type: "triangle", gain: 0.16 });
        tone(523.25, 0.22, { type: "triangle", gain: 0.16, delay: 0.12 });
        tone(659.25, 0.42, { type: "triangle", gain: 0.18, delay: 0.24 });
      } else if (ev.type === "shift") {
        [783.99, 987.77, 1174.66].forEach((f, i) => tone(f, 0.26, { type: "triangle", gain: 0.12, delay: i * 0.09 }));
      } else if (ev.type === "tick") {
        tone(1568, 0.04, { type: "square", gain: 0.025 });
      } else if (ev.type === "nope") {
        tone(196, 0.14, { type: "square", gain: 0.06 });
      } else if (ev.type === "gameover") {
        tone(392, 0.22, { type: "triangle", gain: 0.14 });
        tone(329.63, 0.24, { type: "triangle", gain: 0.13, delay: 0.12 });
        tone(261.63, 0.42, { type: "triangle", gain: 0.16, delay: 0.24 });
      }
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {
      });
      else if (!muted) ctx.resume().catch(() => {
      });
    });
  }
  return {
    unlock() {
      ensureCtx();
      scheduleGroove();
    },
    handleEvents,
    setRushMode(next) {
      if (rushMode === next) return;
      rushMode = next;
      if (active && !muted) scheduleGroove();
    },
    setActive(next) {
      if (active === next) return;
      active = next;
      scheduleGroove();
    },
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (muted) {
        if (grooveTimer !== null && typeof window !== "undefined") {
          window.clearInterval(grooveTimer);
          grooveTimer = null;
        }
      } else {
        ensureCtx();
        scheduleGroove();
      }
      return muted;
    }
  };
}

// content/contests/2027-cloud9-jetbrains/bellhop-app/src/main.ts
function el(id) {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element #${id}`);
  return node;
}
var canvasLeft = el("canvas-left");
var canvasRight = el("canvas-right");
var ctxLeft = canvasLeft.getContext("2d");
var ctxRight = canvasRight.getContext("2d");
var rightCol = el("col-right");
var boothStage = el("booth-stage");
var btnModeBot = el("mode-bot");
var btnModeDuo = el("mode-duo");
var btnModeGhost = el("mode-ghost");
var btnModeClassic = el("mode-classic");
var btnRival = el("btn-rival");
var btnTheme = el("btn-theme");
var btnSound = el("btn-sound");
var btnPlay = el("btn-play");
var btnAttractPlay = el("btn-attract-play");
var badgeOffline = el("badge-offline");
var attractBar = el("attract-bar");
var p1Pad = el("pad-p1");
var p2Pad = el("pad-p2");
var p2Label = el("label-p2");
var labelLeftTitle = el("role-left-title");
var labelRightTitle = el("role-right-title");
var clockReadout = el("clock-readout");
var phaseBadge = el("phase-badge");
var tugLeftFill = el("tug-left-fill");
var tugRightFill = el("tug-right-fill");
var tugLeftLabel = el("tug-left-label");
var tugRightLabel = el("tug-right-label");
var tugDelta = el("tug-delta");
var statsLeftTitle = el("stats-left-title");
var statsRightTitle = el("stats-right-title");
var statVipL = el("stat-vip-l");
var statVipR = el("stat-vip-r");
var statPerfL = el("stat-perf-l");
var statPerfR = el("stat-perf-r");
var statComboL = el("stat-combo-l");
var statComboR = el("stat-combo-r");
var statMissL = el("stat-miss-l");
var statMissR = el("stat-miss-r");
var classicNote = el("classic-note");
var duelPanel = el("duel-panel");
var leaderboardList = el("leaderboard-list");
var ghostChip = el("ghost-chip");
var streakChip = el("streak-chip");
var verdictOverlay = el("verdict-overlay");
var verdictGradeBadge = el("verdict-grade-badge");
var verdictCeremony = el("verdict-ceremony");
var verdictHeadline = el("verdict-headline");
var verdictSub = el("verdict-sub");
var verdictStats = el("verdict-stats");
var verdictStreak = el("verdict-streak");
var initialsBlock = el("initials-block");
var initialsInput = el("initials-input");
var initialsHint = el("initials-hint");
var btnSaveScore = el("btn-save-score");
var btnDownloadCard = el("btn-download-card");
var btnRematch = el("btn-rematch");
var btnToAttract = el("btn-to-attract");
var sound = createSoundEngine();
var leftRenderer = createShaftRenderer({ theme: "sky", roleLabel: "P1", accentColor: "#38bdf8" });
var rightRenderer = createShaftRenderer({ theme: "sky", roleLabel: "BOT", accentColor: "#f2c94c" });
var mode = "solo-bot";
var rivalTier = "ace";
var theme = "sky";
var attractMode = true;
var streak = 0;
var matchSeedCounter = 20270112;
var lastInputMs = Date.now();
var scoreSavedThisMatch = false;
var lastGhostBeat = false;
var lastGrade = null;
var pendingReload = false;
var leaderboard = loadLeaderboard();
var bestGhost = loadBestGhost() ?? generateStarterGhost(20270112, "sky", "ace", "SKY");
var match = createBoothMatch({
  mode: "solo-bot",
  seed: matchSeedCounter,
  rivalTier,
  theme,
  attract: true,
  bestScore: leaderboard[0]?.score ?? 0
});
var keyLeftHeld = false;
var keyRightHeld = false;
var leftPointerId = null;
var rightPointerId = null;
function leftDown() {
  return keyLeftHeld || leftPointerId !== null;
}
function rightDown() {
  return keyRightHeld || rightPointerId !== null;
}
function anyHeld() {
  return leftDown() || rightDown();
}
function markInput() {
  lastInputMs = Date.now();
}
function clearInputs() {
  keyLeftHeld = false;
  keyRightHeld = false;
  leftPointerId = null;
  rightPointerId = null;
  p1Pad.classList.remove("active");
  p2Pad.classList.remove("active");
}
function rivalDisplayLabel() {
  if (match.attract) return "BOT \xB7 ACE";
  if (mode === "duo") return "P2 \xB7 CLOUD";
  if (mode === "solo-ghost") return `#1 ${bestGhost.initials}`;
  return `BOT \xB7 ${rivalTier.toUpperCase()}`;
}
function rivalShortRole() {
  if (match.attract) return "AI-2";
  if (mode === "duo") return "P2";
  if (mode === "solo-ghost") return "GHOST";
  return "BOT";
}
function renderLeaderboard() {
  leaderboardList.replaceChildren();
  const rows = leaderboard.slice(0, 5);
  if (!rows.length) {
    const li = document.createElement("li");
    li.className = "lb-empty";
    li.textContent = "No scores yet \u2014 claim #1!";
    leaderboardList.appendChild(li);
    return;
  }
  rows.forEach((row, idx) => {
    const li = document.createElement("li");
    const rank = document.createElement("span");
    rank.className = "lb-rank";
    rank.textContent = `#${idx + 1}`;
    const name = document.createElement("span");
    name.className = "lb-name";
    name.textContent = row.initials;
    const opp = document.createElement("span");
    opp.className = "lb-opp";
    opp.textContent = row.opponent;
    const pts = document.createElement("span");
    pts.className = "lb-score";
    pts.textContent = `$${row.score}`;
    li.append(rank, name, opp, pts);
    leaderboardList.appendChild(li);
  });
}
function syncHeaderUi() {
  document.documentElement.dataset.theme = theme;
  btnModeBot.setAttribute("aria-pressed", String(mode === "solo-bot"));
  btnModeDuo.setAttribute("aria-pressed", String(mode === "duo"));
  btnModeGhost.setAttribute("aria-pressed", String(mode === "solo-ghost"));
  btnModeClassic.setAttribute("aria-pressed", String(mode === "classic"));
  btnRival.hidden = mode !== "solo-bot";
  btnRival.textContent = `Rival: ${AI_TIER_LABEL[rivalTier]}`;
  btnTheme.textContent = theme === "sky" ? "Theme: Sky Tower" : "Theme: 1968 Hotel";
  btnSound.textContent = sound.isMuted() ? "Sound: Off" : "Sound: On";
  btnPlay.textContent = attractMode ? "Play Now" : "Restart";
  attractBar.hidden = !attractMode;
  ghostChip.textContent = `#1 Ghost: ${bestGhost.initials} ($${bestGhost.score})`;
  streakChip.hidden = streak <= 0;
  streakChip.textContent = `Streak: ${streak}`;
  const isClassic = mode === "classic" && !attractMode;
  boothStage.classList.toggle("classic-layout", isClassic);
  rightCol.hidden = isClassic;
  duelPanel.hidden = isClassic;
  classicNote.hidden = !isClassic;
  const isDuoLive = mode === "duo" && !attractMode;
  p2Pad.disabled = !isDuoLive;
  p2Pad.classList.toggle("bot-dimmed", !isDuoLive);
  p2Label.textContent = isDuoLive ? "P2 \xB7 HOLD [ENTER / L]" : mode === "solo-ghost" ? `#1 GHOST \xB7 ${bestGhost.initials} ($${bestGhost.score})` : `BOT \xB7 ${AI_TIER_LABEL[rivalTier]}`;
  labelLeftTitle.textContent = attractMode ? "ATTRACT AI-1" : "P1 \xB7 SKY";
  labelRightTitle.textContent = rivalDisplayLabel();
  statsLeftTitle.textContent = attractMode ? "AI-1" : "P1";
  statsRightTitle.textContent = rivalShortRole();
}
function nextSeed() {
  matchSeedCounter = matchSeedCounter + 7919 >>> 0;
  return matchSeedCounter;
}
function startMatch(nextMode = mode, keepAttract = false) {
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
    seed: mode === "solo-ghost" ? bestGhost.seed : nextSeed(),
    rivalTier,
    ghost: mode === "solo-ghost" ? bestGhost : null,
    theme,
    attract: attractMode,
    bestScore: leaderboard[0]?.score ?? 0
  });
  sound.setRushMode(false);
  sound.setActive(!attractMode);
  markInput();
  syncHeaderUi();
  renderLeaderboard();
}
function enterAttractMode() {
  if (pendingReload) {
    window.location.reload();
    return;
  }
  streak = 0;
  mode = "solo-bot";
  startMatch("solo-bot", true);
}
function drawVerdictCeremony(grade, sunrise) {
  const cx = verdictCeremony.getContext("2d");
  if (!cx) return;
  const LW = 180;
  const LH = 48;
  const off = document.createElement("canvas");
  off.width = LW;
  off.height = LH;
  const g = off.getContext("2d");
  if (!g) return;
  const sky = theme === "sky";
  const bands = sunrise ? ["#3b1d36", "#b8562e", "#f2a65a"] : sky ? ["#061529", "#0b2545", "#0284c7"] : ["#2b1815", "#4a1018", "#7c1d26"];
  g.fillStyle = bands[0];
  g.fillRect(0, 0, LW, 18);
  g.fillStyle = bands[1];
  g.fillRect(0, 18, LW, 15);
  g.fillStyle = bands[2];
  g.fillRect(0, 33, LW, 15);
  const cityCol = sunrise ? "#5a2d3a" : sky ? "#040d1a" : "#1e0f0d";
  const towers = [
    [4, 28, 10],
    [16, 22, 8],
    [26, 30, 11],
    [40, 24, 9],
    [52, 27, 10],
    [66, 20, 8],
    [76, 31, 10],
    [90, 25, 11]
  ];
  g.fillStyle = cityCol;
  for (const [tx, ty, tw] of towers) {
    g.fillRect(tx, ty, tw, LH - ty);
  }
  g.fillStyle = "#f2c94c";
  for (const [tx, ty, tw] of towers) {
    if (tw >= 9) g.fillRect(tx + 2, ty + 3, 2, 2);
    g.fillRect(tx + 5, ty + 6, 1, 2);
  }
  if (sunrise || grade.rank === "S") {
    g.fillStyle = sunrise ? "#fde68a" : "rgba(242, 201, 76, 0.35)";
    g.fillRect(58, sunrise ? 10 : 8, 12, 12);
    g.fillStyle = "#f2c94c";
    g.fillRect(60, sunrise ? 12 : 10, 8, 8);
  }
  const sparkCount = grade.rank === "S" ? 18 : grade.rank === "A" ? 12 : grade.rank === "B" ? 6 : 3;
  const sparkPalette = ["#f2c94c", "#38bdf8", "#fde68a", "#4ade80", "#ffffff"];
  for (let i = 0; i < sparkCount; i++) {
    const sx = (i * 19 + 7) % 102;
    const sy = (i * 11 + 4) % 24;
    g.fillStyle = sparkPalette[i % sparkPalette.length];
    g.fillRect(sx, sy, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1);
  }
  g.fillStyle = "#0f172a";
  g.fillRect(0, 42, LW, 6);
  g.fillStyle = "#b88218";
  g.fillRect(20, 35, 36, 9);
  g.fillStyle = "#f2c94c";
  g.fillRect(19, 34, 38, 2);
  g.fillStyle = "#7c1d26";
  g.fillRect(22, 37, 32, 5);
  g.fillStyle = "#fbf4e4";
  g.fillRect(36, 38, 4, 3);
  const bx = 30;
  const by = 18;
  g.fillStyle = "#0f172a";
  g.fillRect(bx + 2, by, 7, 3);
  g.fillStyle = sky ? "#0b2545" : "#7c1d26";
  g.fillRect(bx + 3, by + 1, 5, 2);
  g.fillStyle = "#f2c94c";
  g.fillRect(bx + 3, by + 3, 5, 1);
  g.fillStyle = "#f3c9a0";
  g.fillRect(bx + 3, by + 4, 5, 4);
  g.fillStyle = "#0f172a";
  g.fillRect(bx + 4, by + 5, 1, 1);
  g.fillRect(bx + 6, by + 5, 1, 1);
  g.fillStyle = sky ? "#0b2545" : "#7c1d26";
  g.fillRect(bx + 2, by + 8, 7, 6);
  g.fillStyle = "#f2c94c";
  g.fillRect(bx + 5, by + 8, 1, 6);
  g.fillStyle = "#0f172a";
  g.fillRect(bx + 3, by + 14, 2, 3);
  g.fillRect(bx + 6, by + 14, 2, 3);
  g.fillStyle = "#f3c9a0";
  g.fillRect(bx + 9, by + 7, 2, 3);
  if (grade.rank === "S" || grade.rank === "A") {
    g.fillStyle = "#f2c94c";
    g.fillRect(bx + 10, by + 1, 7, 4);
    g.fillRect(bx + 11, by + 5, 5, 2);
    g.fillRect(bx + 13, by + 7, 1, 2);
    g.fillRect(bx + 11, by + 9, 5, 1);
    g.fillStyle = "#ffffff";
    g.fillRect(bx + 11, by + 2, 1, 2);
  } else {
    g.fillStyle = "#d99b26";
    g.fillRect(bx + 11, by + 5, 5, 3);
    g.fillStyle = "#f2c94c";
    g.fillRect(bx + 10, by + 8, 7, 1);
    g.fillRect(bx + 13, by + 4, 1, 1);
  }
  const rx = 86;
  const ry = 5;
  const rw = 89;
  const rh = 36;
  g.fillStyle = grade.accent;
  g.fillRect(rx - 1, ry - 1, rw + 2, rh + 2);
  g.fillStyle = grade.badgeBg;
  g.fillRect(rx, ry, rw, rh);
  g.fillStyle = grade.accent;
  g.font = "bold 10px monospace";
  g.textAlign = "center";
  g.textBaseline = "top";
  g.fillText(`RANK ${grade.rank}`, rx + rw / 2, ry + 3);
  g.fillStyle = "#fbf4e4";
  g.font = "bold 7px sans-serif";
  g.fillText(grade.title, rx + rw / 2, ry + 15);
  g.fillStyle = "#cbd5e1";
  g.font = "6px sans-serif";
  const shortSub = grade.subtitle.length > 23 ? grade.subtitle.slice(0, 22) + "." : grade.subtitle;
  g.fillText(shortSub, rx + rw / 2, ry + 26);
  cx.imageSmoothingEnabled = false;
  cx.clearRect(0, 0, verdictCeremony.width, verdictCeremony.height);
  cx.drawImage(off, 0, 0, LW, LH, 0, 0, verdictCeremony.width, verdictCeremony.height);
}
function showVerdict() {
  clearInputs();
  sound.setActive(false);
  const l = match.left;
  const r = match.right;
  const isClassic = match.mode === "classic";
  lastGhostBeat = false;
  if (isClassic) {
    verdictHeadline.textContent = l.sunrise ? "SUNRISE REACHED!" : "SHIFT COMPLETE";
    verdictSub.textContent = `Classic 1968 Shift \xB7 $${l.score} Earned`;
    verdictStats.textContent = `${l.deliveries} VIPs \xB7 ${l.perfectLandings} Perfect \xB7 ${l.bestCombo}x Streak \xB7 ${l.raves} Raves`;
  } else {
    const oppName = match.mode === "duo" ? "P2" : match.mode === "solo-ghost" ? `${bestGhost.initials} GHOST` : "BOT";
    if (match.winner === "p1") {
      verdictHeadline.textContent = match.mode === "solo-ghost" ? "NEW #1 GHOST!" : "P1 WINS!";
      streak += 1;
      if (match.mode === "solo-ghost" || l.score > bestGhost.score) {
        lastGhostBeat = true;
      }
    } else if (match.winner === "p2") {
      verdictHeadline.textContent = `${oppName} WINS!`;
      streak = 0;
    } else {
      verdictHeadline.textContent = "DRAW!";
      streak = 0;
    }
    verdictSub.textContent = `P1 $${l.score} vs ${oppName} $${r.score}`;
    verdictStats.textContent = `P1: ${l.deliveries} VIP \xB7 ${l.perfectLandings} Perf \xB7 ${l.walkouts} Miss  |  ${oppName}: ${r.deliveries} VIP \xB7 ${r.perfectLandings} Perf \xB7 ${r.walkouts} Miss`;
  }
  const gradeTarget = !isClassic && match.mode === "duo" && match.winner === "p2" ? r : l;
  lastGrade = computeBoothGrade({
    score: gradeTarget.score,
    deliveries: gradeTarget.deliveries,
    perfectLandings: gradeTarget.perfectLandings,
    walkouts: gradeTarget.walkouts,
    won: isClassic ? Boolean(l.sunrise) : match.winner === "p1" || match.mode === "duo" && match.winner === "p2",
    mode: match.mode,
    sunrise: Boolean(l.sunrise)
  });
  verdictGradeBadge.textContent = `RANK ${lastGrade.rank} \xB7 ${lastGrade.title}`;
  verdictGradeBadge.style.color = lastGrade.accent;
  verdictGradeBadge.style.borderColor = lastGrade.accent;
  verdictGradeBadge.style.background = lastGrade.badgeBg;
  drawVerdictCeremony(lastGrade, Boolean(isClassic && l.sunrise));
  verdictStreak.hidden = streak < BOOTH_STREAK_CAP;
  const topScore = Math.max(l.score, match.mode === "duo" ? r.score : 0);
  const qualifies = isTopTenScore(topScore, leaderboard) || lastGhostBeat;
  initialsBlock.hidden = !qualifies;
  btnSaveScore.disabled = false;
  initialsHint.textContent = qualifies ? "3 chars (profanity-filtered for booth screen)" : "";
  verdictOverlay.hidden = false;
  markInput();
  syncHeaderUi();
}
function saveVerdictScore() {
  markInput();
  if (scoreSavedThisMatch) return;
  const raw = initialsInput.value;
  if (isBlockedInitials(raw)) {
    initialsHint.textContent = "Blocked initials replaced with SKY.";
  }
  const initials = sanitizeInitials(raw);
  initialsInput.value = initials;
  const isP2Win = match.mode === "duo" && match.winner === "p2";
  const winningScore = isP2Win ? match.right.score : match.left.score;
  const oppLabel = match.mode === "classic" ? "CLASSIC" : match.mode === "duo" ? isP2Win ? "vs P1" : "vs P2" : match.mode === "solo-ghost" ? "vs GHOST" : rivalTier.toUpperCase();
  leaderboard = recordLeaderboardScore(leaderboard, initials, winningScore, oppLabel);
  saveLeaderboard(leaderboard);
  if (match.mode !== "classic" && !isP2Win && match.left.score > bestGhost.score) {
    bestGhost = extractGhostRecording(match, initials);
    saveBestGhost(bestGhost);
  }
  scoreSavedThisMatch = true;
  btnSaveScore.disabled = true;
  initialsHint.textContent = `Saved ${initials} ($${winningScore}) to booth board!`;
  renderLeaderboard();
  syncHeaderUi();
}
function downloadVerdictCard() {
  markInput();
  const c = document.createElement("canvas");
  c.width = 960;
  c.height = 540;
  const cx = c.getContext("2d");
  if (!cx) return;
  const sky = theme === "sky";
  cx.fillStyle = sky ? "#061529" : "#2b1815";
  cx.fillRect(0, 0, c.width, c.height);
  cx.strokeStyle = "#f2c94c";
  cx.lineWidth = 8;
  cx.strokeRect(20, 20, c.width - 40, c.height - 40);
  cx.fillStyle = sky ? "#00aeef" : "#f2c94c";
  cx.font = "bold 28px monospace";
  cx.textAlign = "center";
  cx.fillText("GRAND BELLHOP: SKY TOWER \xB7 BOOTH VERDICT", c.width / 2, 74);
  if (lastGrade) {
    const ribbonW = 480;
    const ribbonX = (c.width - ribbonW) / 2;
    cx.fillStyle = lastGrade.badgeBg;
    cx.fillRect(ribbonX, 94, ribbonW, 44);
    cx.strokeStyle = lastGrade.accent;
    cx.lineWidth = 3;
    cx.strokeRect(ribbonX, 94, ribbonW, 44);
    cx.fillStyle = lastGrade.accent;
    cx.font = "bold 26px monospace";
    cx.fillText(`RANK ${lastGrade.rank} \u2014 ${lastGrade.title}`, c.width / 2, 125);
  }
  cx.imageSmoothingEnabled = false;
  cx.drawImage(verdictCeremony, (c.width - 540) / 2, 152, 540, 144);
  cx.imageSmoothingEnabled = true;
  cx.fillStyle = "#fbf4e4";
  cx.font = "bold 56px sans-serif";
  cx.fillText(verdictHeadline.textContent || "MATCH COMPLETE", c.width / 2, 352);
  cx.fillStyle = "#f2c94c";
  cx.font = "bold 30px monospace";
  cx.fillText(verdictSub.textContent || "", c.width / 2, 398);
  cx.fillStyle = "#cbd5e1";
  cx.font = "20px monospace";
  cx.fillText(verdictStats.textContent || "", c.width / 2, 434);
  if (streak >= BOOTH_STREAK_CAP) {
    cx.fillStyle = "#ef4444";
    cx.font = "bold 22px monospace";
    cx.fillText("3-WIN STREAK \u2014 ROTATE BOOTH LINE", c.width / 2, 468);
  }
  cx.fillStyle = "#94a3b8";
  cx.font = "18px sans-serif";
  cx.fillText("Original characters \xB7 Not endorsed by Riot Games", c.width / 2, 504);
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = `grand-bellhop-${Date.now()}.png`;
  a.click();
}
function updateHudReadouts() {
  const l = match.left;
  const r = match.right;
  const rem = Math.max(0, BOOTH_BLITZ_SECONDS - l.elapsed);
  clockReadout.textContent = `${rem.toFixed(1)}s`;
  const isRushNow = l.elapsed >= FINAL_RUSH_AT && match.mode !== "classic";
  phaseBadge.textContent = match.attract ? "LIVE ATTRACT DEMO" : isRushNow ? "FINAL RUSH \xB7 2\xD7 TIPS!" : "SYNCED MANIFEST \xB7 60S";
  phaseBadge.classList.toggle("rush", isRushNow && !match.attract);
  const total = Math.max(1, l.score + r.score);
  const leftPct = l.score === 0 && r.score === 0 ? 50 : Math.round(l.score / total * 100);
  tugLeftFill.style.width = `${leftPct}%`;
  tugRightFill.style.width = `${100 - leftPct}%`;
  tugLeftLabel.textContent = `$${l.score}`;
  tugRightLabel.textContent = `$${r.score}`;
  const diff = l.score - r.score;
  if (diff === 0) tugDelta.textContent = "TIED";
  else if (diff > 0) tugDelta.textContent = `${match.attract ? "AI-1" : "P1"} +$${diff}`;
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
btnModeBot.addEventListener("click", () => {
  sound.unlock();
  startMatch("solo-bot", false);
});
btnModeDuo.addEventListener("click", () => {
  sound.unlock();
  startMatch("duo", false);
});
btnModeGhost.addEventListener("click", () => {
  sound.unlock();
  startMatch("solo-ghost", false);
});
btnModeClassic.addEventListener("click", () => {
  sound.unlock();
  startMatch("classic", false);
});
btnRival.addEventListener("click", () => {
  sound.unlock();
  const order = ["rookie", "ace", "master"];
  rivalTier = order[(order.indexOf(rivalTier) + 1) % order.length];
  startMatch("solo-bot", false);
});
btnTheme.addEventListener("click", () => {
  sound.unlock();
  theme = theme === "sky" ? "hotel" : "sky";
  leftRenderer.setTheme(theme);
  rightRenderer.setTheme(theme);
  match.left.theme = theme;
  match.right.theme = theme;
  markInput();
  syncHeaderUi();
});
btnSound.addEventListener("click", () => {
  sound.toggleMute();
  if (!sound.isMuted() && !attractMode) sound.setActive(true);
  markInput();
  syncHeaderUi();
});
btnPlay.addEventListener("click", () => {
  sound.unlock();
  startMatch(mode, false);
});
btnAttractPlay.addEventListener("click", () => {
  sound.unlock();
  startMatch(mode, false);
});
btnSaveScore.addEventListener("click", saveVerdictScore);
btnDownloadCard.addEventListener("click", downloadVerdictCard);
btnRematch.addEventListener("click", () => {
  sound.unlock();
  if (streak >= BOOTH_STREAK_CAP) streak = 0;
  startMatch(mode, false);
});
btnToAttract.addEventListener("click", () => {
  enterAttractMode();
});
initialsInput.addEventListener("input", markInput);
initialsInput.addEventListener("keydown", (e) => {
  e.stopPropagation();
  markInput();
  if (e.code === "Enter") saveVerdictScore();
});
function bindHoldSurface(target, side) {
  target.addEventListener("pointerdown", (e) => {
    if (side === "right" && (mode !== "duo" || attractMode)) return;
    e.preventDefault();
    sound.unlock();
    markInput();
    if (attractMode) {
      startMatch(mode, false);
      return;
    }
    if (match.finished) return;
    if (side === "left") {
      if (leftPointerId !== null) return;
      leftPointerId = e.pointerId;
      p1Pad.classList.add("active");
    } else {
      if (rightPointerId !== null) return;
      rightPointerId = e.pointerId;
      p2Pad.classList.add("active");
    }
    try {
      target.setPointerCapture(e.pointerId);
    } catch {
    }
  });
  const release = (e) => {
    markInput();
    if (side === "left" && leftPointerId === e.pointerId) {
      leftPointerId = null;
      p1Pad.classList.remove("active");
    } else if (side === "right" && rightPointerId === e.pointerId) {
      rightPointerId = null;
      p2Pad.classList.remove("active");
    }
  };
  target.addEventListener("pointerup", release);
  target.addEventListener("pointercancel", release);
}
bindHoldSurface(canvasLeft, "left");
bindHoldSurface(p1Pad, "left");
bindHoldSurface(canvasRight, "right");
bindHoldSurface(p2Pad, "right");
window.addEventListener("keydown", (e) => {
  if (e.code === "MetaLeft" || e.code === "MetaRight") {
    clearInputs();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (document.activeElement === initialsInput) return;
  const isP1Key = e.code === "Space" || e.code === "KeyA" || e.code === "ArrowUp";
  const isP2Key = e.code === "Enter" || e.code === "KeyL";
  if (e.code === "KeyM" && !e.repeat) {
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
      p1Pad.classList.add("active");
    } else if (mode === "duo" && isP2Key) {
      keyRightHeld = true;
      p2Pad.classList.add("active");
    }
  }
});
window.addEventListener("keyup", (e) => {
  markInput();
  if (e.code === "Space" || e.code === "KeyA" || e.code === "ArrowUp") {
    keyLeftHeld = false;
    p1Pad.classList.remove("active");
  }
  if (e.code === "Enter" || e.code === "KeyL") {
    keyRightHeld = false;
    p2Pad.classList.remove("active");
  }
});
window.addEventListener("blur", clearInputs);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) clearInputs();
});
if ("serviceWorker" in navigator) {
  const hadController = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register("./sw.js").then(() => {
    badgeOffline.textContent = "OFFLINE READY";
    badgeOffline.classList.add("ready");
  }).catch(() => {
    badgeOffline.textContent = "ONLINE MODE";
  });
  let refreshing = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController || refreshing) return;
    if (attractMode) {
      refreshing = true;
      window.location.reload();
    } else {
      pendingReload = true;
    }
  });
}
var accumulator = 0;
var lastFrameMs = performance.now();
function tick(nowMs) {
  const frameDt = Math.min(0.05, Math.max(0, (nowMs - lastFrameMs) / 1e3));
  lastFrameMs = nowMs;
  accumulator += frameDt;
  while (accumulator >= FIXED_DT) {
    accumulator -= FIXED_DT;
    const res = stepBoothMatch(match, leftDown(), rightDown());
    if (!attractMode) {
      sound.handleEvents(res.leftEvents, false);
      sound.handleEvents(res.rightEvents, true);
      sound.setRushMode(match.left.elapsed >= FINAL_RUSH_AT && match.mode !== "classic");
    }
    if (res.finishedNow) {
      if (attractMode) {
        startMatch("solo-bot", true);
      } else {
        showVerdict();
      }
      break;
    }
  }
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
      roleLabel: attractMode ? "AI-1" : "P1",
      accentColor: "#38bdf8",
      ghostMode: false
    });
  }
  if (ctxRight && !rightCol.hidden) {
    rightRenderer.render(ctxRight, match.right, {
      muted: sound.isMuted(),
      roleLabel: rivalShortRole(),
      accentColor: mode === "duo" ? "#4ade80" : "#f2c94c",
      ghostMode: mode === "solo-ghost" && !attractMode
    });
  }
  updateHudReadouts();
  requestAnimationFrame(tick);
}
window.__BELLHOP__ = {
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
      dropFloors: match.left.cab.passengers.map((p) => p.dest)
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
      dropFloors: match.right.cab.passengers.map((p) => p.dest)
    }
  })
};
syncHeaderUi();
renderLeaderboard();
requestAnimationFrame(tick);
