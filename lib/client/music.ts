/**
 * Musik latar lofi untuk ruang kerja, dikarang & disintesis langsung oleh kode ini dengan Web Audio.
 * Tidak memakai file audio, sampel, atau lagu milik pihak lain: akor, bas, drum, melodi,
 * dan desis piringan hitam semuanya dibangkitkan dari osilator dan derau. Jadi musik ini aset kita sendiri.
 *
 * Susunan: 74 BPM, swing, progresi Fmaj9 – Em7 – Dm9 – Cmaj9 (khas lofi), e-piano lembut,
 * bas sinus, kick/snare/hi-hat sintetis, melodi pentatonik yang diacak dengan pola berulang,
 * semua lewat filter low-pass supaya hangat dan tidak mengganggu fokus.
 */
import { audioBus } from "./sfx";
import { getXmas } from "./daynight";

const KEY = "lumelle_music";
const BPM = 74;
const STEP = 60 / BPM / 4; // 1/16 not
const LOOKAHEAD = 0.25;
const LEVEL = 0.34;

export function musicEnabled() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) !== "off";
}

export function setMusicEnabled(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event("lumelle-music"));
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// voicing akor (nomor MIDI) + akar bas
const CHORDS: { notes: number[]; root: number }[] = [
  { notes: [53, 57, 60, 64, 67], root: 41 }, // Fmaj9
  { notes: [52, 55, 59, 62, 66], root: 40 }, // Em7(9)
  { notes: [50, 53, 57, 60, 64], root: 38 }, // Dm9
  { notes: [48, 52, 55, 59, 62], root: 36 }, // Cmaj9
];
// C mayor pentatonik, oktaf 5–6
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88];

/** acak dengan benih supaya pola melodi berulang tiap 2 bar (terdengar seperti lagu, bukan acak murni) */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Engine = {
  ctx: AudioContext;
  out: GainNode;
  tone: BiquadFilterNode;
  noise: AudioBuffer;
  crackle: AudioBufferSourceNode | null;
  timer: number;
  step: number;
  next: number;
  phrase: number[][];
  track: "lofi" | "xmas";
};

let eng: Engine | null = null;
let playing = false;

function makeNoise(ctx: AudioContext) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

function makeCrackle(ctx: AudioContext) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) {
    d[i] = (Math.random() * 2 - 1) * 0.012;
    if (Math.random() < 0.00035) d[i] += (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.5);
  }
  return b;
}

function newPhrase(seed: number) {
  const r = rng(seed);
  // 32 langkah 1/8 (= 4 bar); -1 berarti diam
  const p: number[][] = [];
  let idx = 3;
  for (let i = 0; i < 32; i++) {
    const strong = i % 4 === 0;
    if (r() < (strong ? 0.5 : 0.22)) {
      idx = Math.max(0, Math.min(PENTA.length - 1, idx + Math.round((r() - 0.5) * 4)));
      p.push([PENTA[idx], r() < 0.3 ? 3 : 1]);
    } else p.push([-1, 0]);
  }
  return p;
}

function engine(): Engine | null {
  if (eng) return eng;
  const b = audioBus();
  if (!b) return null;
  const { ctx } = b;
  // musik tidak lewat kompresor efek suara, supaya efek tetap terdengar jelas di atasnya
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3200;
  tone.Q.value = 0.4;
  tone.connect(out);
  eng = { ctx, out, tone, noise: makeNoise(ctx), crackle: null, timer: 0, step: 0, next: 0, phrase: newPhrase(7), track: "lofi" };
  return eng;
}

/* ---------- instrumen ---------- */

function epiano(e: Engine, n: number, t: number, dur: number, vel: number) {
  const { ctx } = e;
  const f = midi(n) * Math.pow(2, ((Math.random() - 0.5) * 8) / 1200);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.012);
  g.gain.exponentialRampToValueAtTime(vel * 0.45, t + 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(e.tone);
  const o1 = ctx.createOscillator();
  o1.type = "sine";
  o1.frequency.value = f;
  const o2 = ctx.createOscillator();
  o2.type = "sine";
  o2.frequency.value = f * 2.001;
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.35, t);
  g2.gain.exponentialRampToValueAtTime(0.02, t + 0.25);
  o1.connect(g);
  o2.connect(g2).connect(g);
  // tremolo pelan khas e-piano
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 4.2;
  const lg = ctx.createGain();
  lg.gain.value = vel * 0.12;
  lfo.connect(lg).connect(g.gain);
  for (const o of [o1, o2, lfo]) {
    o.start(t);
    o.stop(t + dur + 0.05);
  }
}

function bass(e: Engine, n: number, t: number, dur: number) {
  const { ctx } = e;
  const o = ctx.createOscillator();
  o.type = "sine";
  o.frequency.value = midi(n);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.32, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(e.tone);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function kick(e: Engine, t: number) {
  const { ctx } = e;
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(110, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.55, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
  o.connect(g).connect(e.tone);
  o.start(t);
  o.stop(t + 0.4);
}

function noiseHit(e: Engine, t: number, type: BiquadFilterType, freq: number, dur: number, vel: number) {
  const { ctx } = e;
  const s = ctx.createBufferSource();
  s.buffer = e.noise;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = type === "bandpass" ? 0.8 : 0.5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vel, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(e.tone);
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.02);
}

function snare(e: Engine, t: number) {
  noiseHit(e, t, "bandpass", 1700, 0.22, 0.28);
  const { ctx } = e;
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(120, t + 0.08);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g).connect(e.tone);
  o.start(t);
  o.stop(t + 0.14);
}

function lead(e: Engine, n: number, t: number, dur: number) {
  const { ctx } = e;
  const o = ctx.createOscillator();
  o.type = "triangle";
  o.frequency.value = midi(n);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.075, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(e.tone);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/* ---------- penjadwal ---------- */

function schedule(e: Engine, s: number, t: number) {
  const bar = Math.floor(s / 16);
  const inBar = s % 16;
  const chord = CHORDS[bar % 4];
  const section = Math.floor(bar / 8);
  const intro = bar < 2;
  // pola melodi diganti tiap 8 bar, diulang di dalamnya
  if (inBar === 0 && bar % 8 === 0) e.phrase = newPhrase(11 + section * 31);

  if (inBar === 0) chord.notes.forEach((n, i) => epiano(e, n, t + i * 0.012, STEP * 15, 0.085));
  if (inBar === 10 && bar % 2 === 1) chord.notes.slice(1, 4).forEach((n) => epiano(e, n, t, STEP * 6, 0.05));

  if (!intro) {
    if (inBar === 0) bass(e, chord.root, t, STEP * 6);
    if (inBar === 7) bass(e, chord.root + 7, t, STEP * 3);
    if (inBar === 10) bass(e, chord.root, t, STEP * 5);
    if (inBar === 0 || inBar === 7 || (inBar === 10 && bar % 2 === 0)) kick(e, t);
    if (inBar === 4 || inBar === 12) snare(e, t);
    if (inBar % 2 === 0) noiseHit(e, t, "highpass", 7200, 0.05, inBar % 4 === 0 ? 0.07 : 0.045 + Math.random() * 0.02);
  }

  // melodi pada not 1/8, bagian ke-2 dari tiap 8 bar saja supaya ada ruang bernapas
  if (!intro && inBar % 2 === 0 && bar % 8 >= 2) {
    const [n, len] = e.phrase[((bar % 4) * 8 + inBar / 2) % 32];
    if (n > 0) lead(e, n, t, STEP * 2 * len + 0.25);
  }
}

/* ---------- Jazz Natal: "Jingle Bells" (melodi domain publik, 1857) diaransemen swing oleh kode ini ---------- */
const XBPM = 132;
const X8 = 60 / XBPM / 2; // 1/8 not

const C_ = (notes: number[], root: number) => ({ notes, root });
const XC = {
  Cmaj7: C_([52, 55, 59, 62], 36),
  C6: C_([52, 55, 57, 62], 36),
  CE: C_([52, 55, 59, 62], 40),
  Am7: C_([48, 52, 55, 59], 45),
  Dm7: C_([53, 57, 60, 64], 38),
  G7: C_([53, 57, 59, 64], 43),
  A7: C_([55, 58, 61, 64], 45),
  Em7: C_([50, 55, 59, 62], 40),
  Fmaj7: C_([52, 57, 60, 64], 41),
  Fm6: C_([50, 53, 56, 60], 41),
  D7: C_([54, 57, 60, 64], 38),
};
// dua akor per bar, 16 bar
const XCH = [
  XC.Cmaj7, XC.Cmaj7, XC.Am7, XC.Am7, XC.Dm7, XC.G7, XC.Cmaj7, XC.A7,
  XC.Fmaj7, XC.Fmaj7, XC.Fm6, XC.CE, XC.D7, XC.D7, XC.Dm7, XC.G7,
  XC.Cmaj7, XC.Cmaj7, XC.Am7, XC.Am7, XC.Dm7, XC.G7, XC.Em7, XC.A7,
  XC.Fmaj7, XC.Fmaj7, XC.Fm6, XC.CE, XC.Dm7, XC.G7, XC.C6, XC.G7,
];
// melodi reff: [nada MIDI, panjang dalam 1/8]
const E5 = 76, G5 = 79, C5 = 72, D5 = 74, F5 = 77;
const BAR_A: [number, number][][] = [
  [[E5, 2], [E5, 2], [E5, 4]],
  [[E5, 2], [E5, 2], [E5, 4]],
  [[E5, 2], [G5, 2], [C5, 3], [D5, 1]],
  [[E5, 8]],
];
const XMEL: [number, number][][] = [
  ...BAR_A,
  [[F5, 2], [F5, 2], [F5, 3], [F5, 1]],
  [[F5, 2], [E5, 2], [E5, 2], [E5, 1], [E5, 1]],
  [[E5, 2], [D5, 2], [D5, 2], [E5, 2]],
  [[D5, 4], [G5, 4]],
  ...BAR_A,
  [[F5, 2], [F5, 2], [F5, 3], [F5, 1]],
  [[F5, 2], [E5, 2], [E5, 2], [E5, 1], [E5, 1]],
  [[G5, 2], [G5, 2], [F5, 2], [D5, 2]],
  [[C5, 8]],
];
const BLUES = [72, 74, 75, 76, 79, 81, 84, 86, 88];

function vibes(e: Engine, n: number, t: number, dur: number, vel: number) {
  const { ctx } = e;
  const f = midi(n);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vel, t + 0.006);
  g.gain.exponentialRampToValueAtTime(vel * 0.35, t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.5, dur + 0.5));
  g.connect(e.tone);
  const o1 = ctx.createOscillator();
  o1.frequency.value = f;
  const o2 = ctx.createOscillator();
  o2.frequency.value = f * 4;
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.25, t);
  g2.gain.exponentialRampToValueAtTime(0.005, t + 0.12);
  o1.connect(g);
  o2.connect(g2).connect(g);
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 5.5;
  const lg = ctx.createGain();
  lg.gain.value = vel * 0.18;
  lfo.connect(lg).connect(g.gain);
  const end = t + Math.max(0.5, dur + 0.5) + 0.05;
  for (const o of [o1, o2, lfo]) {
    o.start(t);
    o.stop(end);
  }
}

function upright(e: Engine, n: number, t: number) {
  const { ctx } = e;
  const o = ctx.createOscillator();
  o.type = "triangle";
  o.frequency.value = midi(n);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.36, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.08, t + 0.22);
  g.gain.exponentialRampToValueAtTime(0.0001, t + X8 * 2.2);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 900;
  o.connect(lp).connect(g).connect(e.tone);
  o.start(t);
  o.stop(t + X8 * 2.3);
}

function scheduleXmas(e: Engine, s: number, t: number) {
  const bar = Math.floor(s / 8) % 32; // 32 bar: reff melodi lalu improvisasi
  const inBar = s % 8;
  const half = (bar % 16) * 2 + (inBar >= 4 ? 1 : 0);
  const ch = XCH[half];
  const next = XCH[(half + 1) % 32];
  const solo = bar >= 16;

  // bas berjalan (1/4): akar, lalu pendekatan kromatis ke akar berikutnya
  if (inBar % 2 === 0) {
    const beat = (inBar / 2) % 2;
    const n = beat === 0 ? ch.root : next.root + (next.root > ch.root ? -1 : 1);
    upright(e, n, t);
  }
  // piano comping gaya Charleston
  const r = rng(s * 13 + 5);
  if (inBar === 0 || inBar === 4 || ((inBar === 3 || inBar === 7) && r() < 0.45)) {
    const c = inBar === 3 || inBar === 7 ? next : ch;
    c.notes.forEach((n) => epiano(e, n, t + Math.random() * 0.01, X8 * 1.6, 0.05));
  }
  // drum: ride swing "ding, ding-a", hi-hat kaki di 2 & 4, sapuan brush
  if (inBar % 2 === 0 || inBar === 3 || inBar === 7) noiseHit(e, t, "highpass", 6200, inBar % 2 ? 0.08 : 0.16, inBar % 2 ? 0.05 : 0.075);
  if (inBar === 2 || inBar === 6) {
    noiseHit(e, t, "highpass", 9000, 0.05, 0.06);
    noiseHit(e, t, "bandpass", 2400, 0.16, 0.05);
  }
  if (inBar === 0 && bar % 2 === 0) kick(e, t);
  // lonceng kereta salju (sleigh bells) di setiap 1/8
  if (!solo || inBar % 2 === 0) noiseHit(e, t, "bandpass", 8200 + (inBar % 2) * 900, 0.07, inBar % 2 ? 0.035 : 0.055);

  // melodi
  if (!solo) {
    const notes = XMEL[bar];
    let pos = 0;
    for (const [n, len] of notes) {
      if (pos === inBar) vibes(e, n, t, len * X8, 0.11);
      pos += len;
    }
  } else if (r() < (inBar % 2 ? 0.35 : 0.6)) {
    // improvisasi blues-pentatonik ringan, sesekali kutipan melodi
    const quote = bar % 4 === 0 && inBar < 4;
    const n = quote ? [E5, E5, E5, E5][inBar] : BLUES[Math.floor(r() * BLUES.length)];
    vibes(e, n, t, X8 * (inBar % 2 ? 1 : 1.6), 0.085);
  }
  // ujung frasa: glissando lonceng kecil
  if (bar === 15 && inBar === 4) [84, 88, 91, 96].forEach((n, i) => vibes(e, n, t + i * 0.06, 0.3, 0.05));
}

function tick() {
  const e = eng;
  if (!e || !playing) return;
  while (e.next < e.ctx.currentTime + LOOKAHEAD) {
    if (e.track === "xmas") {
      // swing 1/8: not ganjil jatuh lebih belakang (rasa jazz)
      const swing = e.step % 2 === 1 ? X8 * 0.34 : 0;
      scheduleXmas(e, e.step, e.next + swing);
      e.next += X8;
    } else {
      // swing: not 1/16 genap tepat, ganjil digeser
      const swing = e.step % 2 === 1 ? STEP * 0.16 : 0;
      schedule(e, e.step, e.next + swing);
      e.next += STEP;
    }
    e.step++;
  }
}

export function startMusic() {
  if (typeof window === "undefined" || playing || !musicEnabled()) return;
  const e = engine();
  if (!e) return;
  if (e.ctx.state === "suspended") void e.ctx.resume();
  playing = true;
  e.track = getXmas() ? "xmas" : "lofi";
  e.tone.frequency.value = e.track === "xmas" ? 7000 : 3200;
  const now = e.ctx.currentTime;
  e.out.gain.cancelScheduledValues(now);
  e.out.gain.setValueAtTime(e.out.gain.value, now);
  e.out.gain.linearRampToValueAtTime(LEVEL, now + 2.5);
  e.step = 0;
  e.next = now + 0.08;
  const cr = e.ctx.createBufferSource();
  cr.buffer = makeCrackle(e.ctx);
  cr.loop = true;
  const cg = e.ctx.createGain();
  cg.gain.value = 0.5;
  cr.connect(cg).connect(e.out);
  cr.start();
  e.crackle = cr;
  e.timer = window.setInterval(tick, 50);
  tick();
}

export function stopMusic(fade = 0.8) {
  const e = eng;
  if (!e || !playing) return;
  playing = false;
  window.clearInterval(e.timer);
  const now = e.ctx.currentTime;
  e.out.gain.cancelScheduledValues(now);
  e.out.gain.setValueAtTime(e.out.gain.value, now);
  e.out.gain.linearRampToValueAtTime(0, now + fade);
  const cr = e.crackle;
  e.crackle = null;
  if (cr) cr.stop(now + fade + 0.05);
}

export function musicPlaying() {
  return playing;
}
