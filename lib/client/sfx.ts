/**
 * Efek suara kecil yang disintesis langsung dengan Web Audio (tanpa file audio, tanpa unduhan).
 * Volume sengaja pelan. Bisa dimatikan; pilihan disimpan di perangkat.
 */
export type Sfx = "hover" | "click" | "open" | "close" | "success" | "error" | "toggle" | "step" | "focus" | "pat" | "lift" | "drop" | "whoosh" | "thud" | "chime";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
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
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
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
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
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
  g.gain.setValueAtTime(gain, t);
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
