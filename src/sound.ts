import songUrl from "./varco/music.mp3?url";
import takesUrl from "./varco/takes.mp3?url";
import table from "./varco/takes.json";

let ctx: AudioContext | undefined, out: GainNode, hall: GainNode, noise: AudioBuffer, loud = 0.6;
export function startSound() {
  if (ctx) return void ctx.resume();
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = loud ** 2 * 0.7;
  // Cuts the sharp top of every sound and stops many sounds together from getting loud.
  const mild = ctx.createBiquadFilter(), limit = ctx.createDynamicsCompressor();
  mild.type = "highshelf"; mild.frequency.value = 3200; mild.gain.value = -9;
  limit.threshold.value = -20; limit.ratio.value = 8;
  out.connect(mild).connect(limit).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // A soft echo, as if the garden were a big snowy hall.
  const tail = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const t = tail.getChannelData(c); for (let i = 0; i < t.length; i++) t[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / t.length, 3.2); }
  const echo = ctx.createConvolver();
  echo.buffer = tail;
  hall = ctx.createGain();
  hall.gain.value = 0.35;
  hall.connect(echo).connect(out);
  // Winter wind, very quiet.
  const wind = ctx.createBufferSource(), low = ctx.createBiquadFilter(), vol = ctx.createGain(), sway = ctx.createOscillator(), deep = ctx.createGain();
  wind.buffer = noise; wind.loop = true; low.type = "bandpass"; low.frequency.value = 420; low.Q.value = 1.4; vol.gain.value = 0.035;
  sway.frequency.value = 0.09; deep.gain.value = 190; sway.connect(deep).connect(low.frequency); sway.start();
  wind.connect(low).connect(vol).connect(out); wind.start();
  setInterval(music, 60);
  // A phone would go on playing the song in your pocket.
  document.addEventListener("visibilitychange", () => { if (document.hidden) (ctx!.suspend(), song?.pause()); else (ctx!.resume(), recorded && song?.play().catch(() => {})); });
  // Until the recorded sounds are here, and if they never come, the sounds made in code play.
  fetch(takesUrl).then((r) => r.arrayBuffer()).then((b) => ctx!.decodeAudioData(b)).then((b) => { takes = b; vol.gain.value = 0.012; loop("wind", 0.1); }).catch(() => {});
}
export type Take = keyof typeof table;
let takes: AudioBuffer | undefined;
const last: Partial<Record<Take, number>> = {}, loops: Partial<Record<Take, GainNode>> = {};
/** Plays a sound made with VARCO, never the same take twice in a row. False means that it is not loaded. */
export function take(name: Take, volume = 1, wet = 0.15) {
  if (!ctx || !takes) return false;
  const all = table[name], i = (last[name] = all.length > 1 ? ((last[name] ?? 0) + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length : 0);
  const s = ctx.createBufferSource(), g = ctx.createGain(), rate = 0.95 + Math.random() * 0.1;
  s.buffer = takes; s.playbackRate.value = rate; g.gain.value = volume;
  s.connect(g).connect(out);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(hall); }
  s.start(0, all[i][0], all[i][1]);
  return true;
}
/** An endless sound. Call it as often as you like with how loud it is now. */
export function loop(name: Take, volume: number, rate = 1) {
  if (!ctx || !takes) return false;
  let g = loops[name];
  if (!g) {
    if (!volume) return true;
    const s = ctx.createBufferSource(), [at, long] = table[name][0];
    g = loops[name] = ctx.createGain();
    g.gain.value = 0;
    s.buffer = takes; s.loop = true; s.loopStart = at; s.loopEnd = at + long; s.playbackRate.value = rate;
    s.connect(g).connect(out); s.start(0, at);
  }
  g.gain.setTargetAtTime(volume, ctx.currentTime, 0.04);
  return true;
}
/** 0 is silent, 1 is full. */
export const setVolume = (v: number) => { loud = v; if (ctx) out.gain.setTargetAtTime(v ** 2 * 0.7, ctx.currentTime, 0.03); };
export function tone(from: number, to: number, length: number, volume: number, type: OscillatorType = "sine", wet = 0, at = 0) {
  if (!ctx) return;
  const t = Math.max(ctx.currentTime, at), o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + length);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(out);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(hall); }
  o.start(t);
  o.stop(t + length + 0.02);
}
export function puff(freq: number, length: number, volume: number, to = freq, wet = 0) {
  if (!ctx) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise;
  s.loop = true;
  f.type = "bandpass";
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + length);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(f).connect(g).connect(out);
  if (wet) { const w = ctx.createGain(); w.gain.value = wet; g.connect(w).connect(hall); }
  s.start(t, Math.random());
  s.stop(t + length);
}
export const boom = (size: number) => { tone(110, 30, 0.5 + size * 0.3, 0.75 * size, "sine", 0.5); puff(700, 0.5, 0.9 * size, 90, 0.6); puff(3500, 0.12, 0.5 * size, 900); };
export const bell = (note: number, volume = 0.1, at = 0) => { tone(note, note, 1.3, volume, "sine", 0.7, at); tone(note * 2.76, note * 2.76, 0.5, volume * 0.35, "sine", 0.5, at); };
export const jingle = () => { for (let i = 0; i < 7; i++) setTimeout(() => { tone(4200 + (i % 3) * 700, 4100, 0.12, 0.06, "sine", 0.6); puff(7500, 0.05, 0.14); }, i * 95); };

let ripGain: GainNode | undefined, ripFilter: BiquadFilterNode, ripSource: AudioBufferSourceNode;
/** One endless ripping sound. Call every frame: level 0 is silent, 1 is a fast rip. */
export function ripping(level: number, pitch: number) {
  if (!ctx) return;
  if (!ripGain) {
    // Paper tears in tiny bursts, so the noise is chopped into random crackles.
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < d.length; i++) {
      if (i % 90 === 0 && Math.random() < 0.35) v = 0.3 + Math.random() * 0.7;
      d[i] = (Math.random() * 2 - 1) * v;
      v *= 0.9955;
    }
    ripSource = ctx.createBufferSource();
    ripSource.buffer = b;
    ripSource.loop = true;
    ripFilter = ctx.createBiquadFilter();
    ripFilter.type = "bandpass";
    ripFilter.Q.value = 0.6;
    ripGain = ctx.createGain();
    ripGain.gain.value = 0;
    ripSource.connect(ripFilter).connect(ripGain).connect(out);
    ripSource.start();
  }
  // The recorded tear carries the sound, and the crackle on top follows your speed.
  const real = loop("rip", level * 0.3);
  ripGain.gain.setTargetAtTime(level * (real ? 0.09 : 0.2), ctx.currentTime, 0.02);
  ripFilter.frequency.setTargetAtTime(pitch * (0.7 + level * 0.35), ctx.currentTime, 0.03);
  ripSource.playbackRate.setTargetAtTime(0.55 + level * 0.4, ctx.currentTime, 0.03);
}

// "Deck the Halls" and "Jingle Bells", both long out of copyright. Each note is a scale step and its length in eighths.
const HALLS = "g3 f1 e2 d2 c2 d2 e2 c2 d1 e1 f1 d1 e3 d1 c2 b2 c4 ", TURN = "d3 e1 f2 d2 e3 f1 g2 d2 e1 F1 g2 A1 B1 C2 B2 A2 g4 ", LAST = "g3 f1 e2 d2 c2 d2 e2 c2 A1 A1 A1 A1 g3 f1 e2 d2 c4 ";
const BELLS = "e2 e2 e4 e2 e2 e4 e2 g2 c3 d1 e8 f2 f2 f3 f1 f2 e2 e2 e1 e1 ";
const SONG = (HALLS + HALLS + TURN + LAST + BELLS + "e2 d2 d2 e2 d4 g4 " + BELLS + "g2 g2 f2 d2 c8").trim().split(" ");
const CHORDS = "CCGC CCGC GCGG CCFC CCCC FCGG CCCC FCGC".replaceAll(" ", "");
const STEP: Record<string, number> = { b: -1, c: 0, d: 2, e: 4, f: 5, F: 6, g: 7, A: 9, B: 11, C: 12 };
const hz = (n: number) => 523.25 * 2 ** (n / 12);
let song: HTMLAudioElement | undefined, songGain: GainNode, recorded = false, ending = false, backAt = 0;
let note = 0, noteAt = 0, beat = 0, beatAt = 0, level = 0;
function playSong() {
  if (!song) {
    song = new Audio(songUrl);
    songGain = ctx!.createGain();
    songGain.gain.value = 0;
    ctx!.createMediaElementSource(song).connect(songGain).connect(out);
    song.onended = () => { recorded = false; carols(0.8); };
  }
  recorded = true;
  // No song, no silence: then the carols play.
  song.play().catch(() => { if (recorded) (recorded = false, carols(0.1)); });
  songGain.gain.setTargetAtTime(0.28, ctx!.currentTime, 0.4);
}
function hushSong() {
  recorded = false;
  songGain?.gain.setTargetAtTime(0, ctx!.currentTime, 0.4);
  setTimeout(() => recorded || song?.pause(), 1500);
}
const carols = (wait: number) => { note = beat = backAt = 0; noteAt = beatAt = ctx!.currentTime + wait; };
/** 0 is silence. The game has two themes that take turns: the song made with VARCO, and the old carols, where a higher number is faster and has more instruments. The ending plays only the carols. */
export function setMusic(n: number, last = false) {
  if (!ctx) return void (level = 0);
  const changed = !level !== !n || last !== ending;
  level = n;
  ending = last;
  if (!changed) return;
  carols(0.1);
  if (n && !last) playSong();
  else hushSong();
}
function music() {
  if (!ctx || !level || recorded) return;
  // The carols are over, so it is the turn of the song.
  if (backAt && ctx.currentTime > backAt) return playSong();
  const eighth = 0.27 - level * 0.018, soon = ctx.currentTime + 0.2;
  if (beatAt < ctx.currentTime - 1) (noteAt += ctx.currentTime - beatAt, beatAt = ctx.currentTime);
  while (noteAt < soon && !backAt) {
    const [k, ...n] = SONG[note], f = hz(STEP[k]);
    bell(f, 0.055, noteAt);
    if (level > 3) tone(f / 2, f / 2, eighth * 1.6, 0.035, "triangle", 0.3, noteAt);
    noteAt += eighth * Number(n.join(""));
    note = (note + 1) % SONG.length;
    if (!note && !ending) backAt = noteAt;
  }
  while (beatAt < soon && !(backAt && beatAt >= backAt)) {
    const root = { C: 0, F: 5, G: 7 }[CHORDS[Math.floor(beat / 8) % CHORDS.length]]!, in8 = beat % 8;
    if (in8 % 4 === 0) tone(hz(root - 24), hz(root - 24), eighth * 3, 0.1, "triangle", 0.2, beatAt);
    if (in8 % 2 === 0) for (const third of [4, 7]) tone(hz(root + third - 12), hz(root + third - 12), eighth * 1.7, 0.016 + level * 0.002, "triangle", 0.5, beatAt);
    if (level > 1 && in8 % 2 === 0) tone(5200, 5000, 0.05, 0.018, "sine", 0.4, beatAt);
    if (level > 2 && in8 % 4 === 0) tone(120, 45, 0.14, 0.14, "sine", 0, beatAt);
    beatAt += eighth;
    beat = (beat + 1) % (CHORDS.length * 8);
  }
}
/** Santa's laugh: a deep voice through two mouth shapes, with a breath of air before every "ho". */
export function laugh() {
  if (!ctx) return;
  [0, 0.42, 0.84].forEach((at, i) => {
    const t = ctx!.currentTime + at, long = i === 2 ? 0.62 : 0.3, o = ctx!.createOscillator(), g = ctx!.createGain(), low = 128 - i * 9;
    setTimeout(() => puff(520, 0.09, 0.22, 420, 0.5), at * 1000);
    o.type = "sawtooth";
    o.frequency.setValueAtTime(low * 1.22, t + 0.04);
    o.frequency.exponentialRampToValueAtTime(low * 0.78, t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.setValueAtTime(0.0001, t + 0.04);
    g.gain.linearRampToValueAtTime(0.9, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    for (const [f, q, v] of [[430, 6, 1], [780, 8, 0.55], [2400, 9, 0.06]]) {
      const b = ctx!.createBiquadFilter(), k = ctx!.createGain();
      b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; k.gain.value = v;
      o.connect(b).connect(k).connect(g);
    }
    const w = ctx!.createGain();
    w.gain.value = 0.9;
    g.connect(out);
    g.connect(w).connect(hall);
    o.start(t);
    o.stop(t + long + 0.05);
  });
}
