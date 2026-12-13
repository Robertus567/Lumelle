/**
 * Efek suara kecil yang disintesis langsung dengan Web Audio (tanpa file audio, tanpa unduhan).
 * Melewati kompresor supaya terdengar jelas tanpa pecah. Bisa dimatikan; pilihan disimpan di perangkat.
 */
export type Sfx = "hover" | "click" | "open" | "close" | "success" | "error" | "toggle" | "step" | "focus" | "pat" | "lift" | "drop" | "whoosh" | "thud" | "chime" | "takeoff" | "fly" | "arrive" | "home";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bus: AudioNode | null = null;
/** Pengali volume semua efek (dulu terlalu pelan di speaker HP/laptop). */
const VOL = 3.4;
const KEY = "lumelle_sfx";

export function sfxEnabled() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(KEY) !== "off";
}

export function setSfxEnabled(on: boolean) {
  localStorage.setItem(KEY, on ? "on" : "off");
  window.dispatchEvent(new Event("lumelle-sfx"));
}

function ac() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    // kompresor + limiter lembut: suara keras tapi tidak pecah
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 10;
    comp.ratio.value = 6;
    comp.attack.value = 0.003;
    comp.release.value = 0.18;
    comp.connect(ctx.destination);
    bus = comp;
    master = ctx.createGain();
    master.gain.value = 0.95;
    master.connect(comp);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Dipakai pemutar musik supaya berbagi satu AudioContext + kompresor yang sama. */
export function audioBus(): { ctx: AudioContext; out: AudioNode } | null {
  const c = ac();
  return c && bus ? { ctx: c, out: bus } : null;
}

function tone(freq: number, to: number, dur: number, gain: number, type: OscillatorType = "sine", delay = 0) {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.min(0.6, gain * VOL), t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, gain: number, from: number, to: number, delay = 0) {
  const c = ac();
  if (!c || !master) return;
  const t = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.min(0.7, gain * VOL), t + Math.min(0.04, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export function play(s: Sfx) {
  if (!sfxEnabled()) return;
  try {
    switch (s) {
      case "hover":
        tone(1650, 1900, 0.045, 0.018);
        break;
      case "focus":
        tone(880, 1180, 0.08, 0.03);
        break;
      case "click":
        tone(520, 260, 0.07, 0.07, "triangle");
        noise(0.025, 0.02, 3000, 1500);
        break;
      case "toggle":
        tone(700, 900, 0.05, 0.05, "triangle");
        tone(1050, 1250, 0.06, 0.04, "triangle", 0.05);
        break;
      case "open":
        noise(0.22, 0.05, 500, 2600);
        tone(392, 523, 0.18, 0.035, "sine", 0.03);
        break;
      case "close":
        noise(0.18, 0.04, 2200, 500);
        break;
      case "success":
        tone(784, 784, 0.16, 0.05, "sine");
        tone(1175, 1175, 0.26, 0.045, "sine", 0.09);
        break;
      case "error":
        tone(330, 250, 0.14, 0.06, "triangle");
        tone(262, 200, 0.18, 0.05, "triangle", 0.12);
        break;
      case "step":
        noise(0.06, 0.035, 300, 160);
        break;
      case "pat":
        // dengkur kecil + "nyit" senang
        tone(260, 300, 0.12, 0.05, "triangle");
        tone(980, 1400, 0.09, 0.035, "sine", 0.08);
        tone(1250, 1750, 0.1, 0.03, "sine", 0.16);
        break;
      case "lift":
        tone(500, 1100, 0.2, 0.045, "sine");
        break;
      case "drop":
        tone(420, 180, 0.12, 0.06, "triangle");
        noise(0.08, 0.03, 600, 200, 0.02);
        break;
      case "whoosh":
        noise(0.42, 0.075, 280, 3200);
        tone(160, 90, 0.35, 0.03, "sine");
        break;
      case "thud":
        tone(110, 55, 0.22, 0.09, "sine");
        noise(0.12, 0.05, 900, 180);
        break;
      case "takeoff":
        // tarikan napas angin naik + nada naik
        noise(1.1, 0.08, 220, 2400);
        tone(180, 420, 0.9, 0.035, "sine", 0.05);
        tone(523, 784, 0.35, 0.03, "triangle", 0.15);
        break;
      case "fly":
        // angin panjang selama melayang di atas kota
        noise(2.6, 0.07, 500, 900);
        noise(2.2, 0.04, 1800, 700, 0.35);
        tone(98, 82, 2.4, 0.03, "sine", 0.1);
        break;
      case "arrive":
        // turun + denting riang di depan mall
        noise(0.6, 0.06, 2600, 300);
        tone(523, 523, 0.22, 0.045, "triangle", 0.35);
        tone(659, 659, 0.22, 0.045, "triangle", 0.47);
        tone(784, 784, 0.3, 0.045, "triangle", 0.59);
        tone(1047, 1047, 0.55, 0.04, "sine", 0.71);
        break;
      case "home":
        // pintu rumah: dua nada hangat turun
        noise(0.5, 0.05, 2200, 300);
        tone(784, 784, 0.25, 0.045, "sine", 0.3);
        tone(587, 587, 0.45, 0.045, "sine", 0.45);
        break;
      case "chime":
        tone(659, 659, 0.2, 0.04, "sine");
        tone(988, 988, 0.24, 0.04, "sine", 0.08);
        tone(1319, 1319, 0.36, 0.035, "sine", 0.16);
        break;
    }
  } catch {
    /* audio tidak tersedia: diam saja */
  }
}
