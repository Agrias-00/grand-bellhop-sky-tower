// Zero-asset procedural Web Audio engine for GRAND BELLHOP: SKY TOWER.
// ZERO external MP3 fetches (no 404 console errors offline or on subpaths).
// Includes crisp arcade SFX + a gentle 112/126 BPM lounge-bossa groove scheduler.

import type { GameEvent } from '../sim/bellhop-engine.ts';

export interface SoundEngine {
  unlock(): void;
  handleEvents(events: GameEvent[], isRight?: boolean): void;
  setRushMode(rush: boolean): void;
  setActive(active: boolean): void;
  isMuted(): boolean;
  toggleMute(): boolean;
}

export function createSoundEngine(): SoundEngine {
  let ctx: AudioContext | null = null;
  let muted = false;
  let active = false;
  let rushMode = false;
  let grooveTimer: number | null = null;
  let stepIdx = 0;

  // Fmaj7 -> G7 -> Em7 -> Am7 gentle elevator bossa voicings
  const CHORDS: number[][] = [
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 349.23],
    [164.81, 196.0, 246.94, 293.66],
    [220.0, 261.63, 329.63, 392.0],
  ];
  const BASS = [174.61, 130.81, 196.0, 146.83, 164.81, 123.47, 220.0, 164.81];

  function ensureCtx(): AudioContext | null {
    if (muted) return null;
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended' && !document.hidden) {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(
    freq: number,
    dur: number,
    opts: { type?: OscillatorType; gain?: number; delay?: number; slideTo?: number; pan?: number } = {},
  ): void {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (opts.delay ?? 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, opts.slideTo), t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(opts.gain ?? 0.14, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    if (typeof c.createStereoPanner === 'function' && opts.pan) {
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

  function brushHit(dur = 0.04, vol = 0.018): void {
    const c = ensureCtx();
    if (!c) return;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2600;
    const g = c.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    src.start();
  }

  function scheduleGroove(): void {
    if (grooveTimer !== null) {
      window.clearInterval(grooveTimer);
      grooveTimer = null;
    }
    if (!active || muted || typeof window === 'undefined') return;
    const bpm = rushMode ? 126 : 112;
    const stepMs = Math.round((60_000 / bpm) / 2); // eighth notes
    grooveTimer = window.setInterval(() => {
      if (muted || !active || document.hidden || !ctx || ctx.state !== 'running') return;
      const bar = Math.floor(stepIdx / 8) % 4;
      const beat = stepIdx % 8;
      // Soft upright bass on beat 0 & 4
      if (beat === 0 || beat === 4) {
        tone(BASS[bar * 2 + (beat === 4 ? 1 : 0)] / 2, 0.24, { type: 'sine', gain: 0.036 });
      }
      // Bossa Rhodes chord stab on syncopated hits (0, 3, 6)
      if (beat === 0 || beat === 3 || beat === 6) {
        const chord = CHORDS[bar];
        for (const f of chord) tone(f, 0.2, { type: 'triangle', gain: 0.012 });
      }
      // Light brushed hi-hat
      brushHit(beat % 2 === 0 ? 0.045 : 0.025, beat === 2 || beat === 6 ? 0.022 : 0.01);
      stepIdx = (stepIdx + 1) % 32;
    }, stepMs);
  }

  function handleEvents(events: GameEvent[], isRight = false): void {
    if (muted || !events.length) return;
    const pan = isRight ? 0.35 : -0.35;
    const volScale = isRight ? 0.65 : 1;
    for (const ev of events) {
      if (ev.type === 'ding') {
        const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
        const base = scale[Math.min(scale.length - 1, Math.max(0, (ev.combo ?? 1) - 1))];
        tone(base, 0.38, { type: 'triangle', gain: 0.18 * volScale, pan });
        tone(base * 2.0, 0.28, { type: 'sine', gain: 0.09 * volScale, pan });
      } else if (ev.type === 'door') {
        tone(240, 0.09, { type: 'triangle', gain: 0.1 * volScale, slideTo: 320, pan });
      } else if (ev.type === 'deliver') {
        tone(659.25, 0.12, { type: 'triangle', gain: 0.12 * volScale, pan });
        tone(987.77, 0.2, { type: 'triangle', gain: 0.12 * volScale, delay: 0.06, pan });
      } else if (ev.type === 'bell') {
        tone(1174.66, 0.26, { type: 'sine', gain: 0.14 * volScale, pan });
        tone(2349.32, 0.16, { type: 'sine', gain: 0.06 * volScale, pan });
      } else if (ev.type === 'coin') {
        tone(1975.5, 0.05, { type: 'square', gain: 0.045 * volScale, pan });
        tone(2637, 0.14, { type: 'square', gain: 0.045 * volScale, delay: 0.04, pan });
      } else if (ev.type === 'key' || ev.type === 'buy' || ev.type === 'mission' || ev.type === 'rave') {
        [1046.5, 1318.5, 1568].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.09 * volScale, delay: i * 0.05, pan }));
      } else if (ev.type === 'coo') {
        tone(330, 0.1, { type: 'sine', gain: 0.05 * volScale, slideTo: 280, pan });
      } else if (ev.type === 'pigeon') {
        tone(140, 0.18, { type: 'triangle', gain: 0.16 * volScale, slideTo: 70, pan });
      } else if (ev.type === 'miss') {
        tone(220, 0.22, { type: 'sawtooth', gain: 0.09 * volScale, slideTo: 120, pan });
      } else if (ev.type === 'rush') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.14, delay: i * 0.06 }));
      } else if (ev.type === 'countdown') {
        tone(ev.sec === 1 ? 1046.5 : 783.99, 0.09, { type: 'triangle', gain: 0.12 });
      } else if (ev.type === 'buzzer') {
        tone(392, 0.18, { type: 'triangle', gain: 0.16 });
        tone(523.25, 0.22, { type: 'triangle', gain: 0.16, delay: 0.12 });
        tone(659.25, 0.42, { type: 'triangle', gain: 0.18, delay: 0.24 });
      } else if (ev.type === 'shift') {
        [783.99, 987.77, 1174.66].forEach((f, i) => tone(f, 0.26, { type: 'triangle', gain: 0.12, delay: i * 0.09 }));
      } else if (ev.type === 'tick') {
        tone(1568, 0.04, { type: 'square', gain: 0.025 });
      } else if (ev.type === 'nope') {
        tone(196, 0.14, { type: 'square', gain: 0.06 });
      } else if (ev.type === 'gameover') {
        tone(392, 0.22, { type: 'triangle', gain: 0.14 });
        tone(329.63, 0.24, { type: 'triangle', gain: 0.13, delay: 0.12 });
        tone(261.63, 0.42, { type: 'triangle', gain: 0.16, delay: 0.24 });
      }
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else if (!muted) ctx.resume().catch(() => {});
    });
  }

  return {
    unlock() {
      ensureCtx();
      scheduleGroove();
    },
    handleEvents,
    setRushMode(next: boolean) {
      if (rushMode === next) return;
      rushMode = next;
      if (active && !muted) scheduleGroove();
    },
    setActive(next: boolean) {
      if (active === next) return;
      active = next;
      scheduleGroove();
    },
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      if (muted) {
        if (grooveTimer !== null && typeof window !== 'undefined') {
          window.clearInterval(grooveTimer);
          grooveTimer = null;
        }
      } else {
        ensureCtx();
        scheduleGroove();
      }
      return muted;
    },
  };
}
