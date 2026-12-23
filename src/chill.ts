import * as THREE from "three";
import { CUP, WRAP } from "./hand";
import { firePuffs, holding } from "./tools";
import { painted, part, soft, tube, join } from "./world";

// Things to do in the chair by the fire: roast marshmallows and scroll on the phone.
const W = 270, H = 480;
type Pen = CanvasRenderingContext2D;
/** A short funny video. `draw` paints one moment, `song` is a loop of notes. */
type Clip = { by: string; text: string; likes: string; sky: [string, string]; song: number[]; draw: (c: Pen, t: number) => void };
const dot = (c: Pen, x: number, y: number, r: number, color: string, flat = 1) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, r * flat, 0, 0, 7); c.fill(); };
const box = (c: Pen, x: number, y: number, w: number, h: number, color: string, r = 8) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const line = (c: Pen, color: string, width: number, ...p: [number, number][]) => { c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = "round"; c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const face = (c: Pen, x: number, y: number, s: number, mood: number) => { for (const k of [-1, 1]) dot(c, x + k * 13 * s, y, 4 * s, "#2a1716", 1.3); c.strokeStyle = "#2a1716"; c.lineWidth = 3.5 * s; c.lineCap = "round"; c.beginPath(); if (mood > 0) c.arc(x, y + 6 * s, 9 * s, 0.3, 2.84); else c.arc(x, y + 20 * s, 9 * s, 3.5, 5.9); c.stroke(); };
const elf = (c: Pen, x: number, y: number, s: number, t: number, hat = "#d92b27") => {
  const b = Math.abs(Math.sin(t * 7)) * 14 * s, w = Math.sin(t * 7);
  for (const k of [-1, 1]) { line(c, "#fff1dc", 9 * s, [x + k * 10 * s, y - b], [x + k * (18 + w * k * 12) * s, y + 34 * s - Math.max(0, w * k) * 22 * s]); line(c, "#3f9b56", 11 * s, [x + k * 18 * s, y - 40 * s - b], [x + k * 40 * s, y - (44 + w * k * 34) * s - b]); }
  box(c, x - 22 * s, y - 52 * s - b, 44 * s, 56 * s, "#3f9b56", 14 * s);
  dot(c, x, y - 78 * s - b, 30 * s, "#f5c39d");
  c.fillStyle = hat; c.beginPath(); c.moveTo(x - 32 * s, y - 88 * s - b); c.lineTo(x + 32 * s, y - 88 * s - b); c.lineTo(x + (10 + w * 16) * s, y - 144 * s - b); c.fill();
  dot(c, x + (10 + w * 16) * s, y - 146 * s - b, 9 * s, "#fff");
  face(c, x, y - 76 * s - b, s, 1);
};
const snowman = (c: Pen, x: number, y: number, s: number, mood = 1) => { dot(c, x, y, 52 * s, "#f4f6ff"); dot(c, x, y - 68 * s, 36 * s, "#ffffff"); box(c, x - 26 * s, y - 128 * s, 52 * s, 30 * s, "#2b2a36", 5); box(c, x - 38 * s, y - 102 * s, 76 * s, 9 * s, "#2b2a36", 5); box(c, x - 34 * s, y - 42 * s, 68 * s, 13 * s, "#d92b27", 6); face(c, x, y - 74 * s, s, mood); };
const gift = (c: Pen, x: number, y: number, s: number, mood: number) => { box(c, x - 60 * s, y - 60 * s, 120 * s, 110 * s, "#c62019", 8); box(c, x - 10 * s, y - 60 * s, 20 * s, 110 * s, "#f2b92e", 0); box(c, x - 68 * s, y - 78 * s, 136 * s, 26 * s, "#e0332c", 8); box(c, x - 34 * s, y - 34 * s, 68 * s, 52 * s, "#fff1dc", 8); face(c, x, y - 14 * s, s, mood); };
const CLIPS: Clip[] = [
  { by: "elf_on_break", text: "boss said ONE MILLION layers", likes: "1.2M", sky: ["#5b2a86", "#d4567d"], song: [523, 659, 784, 659, 587, 698, 880, 698], draw: (c, t) => { for (const [x, s, d] of [[65, 0.7, 0.4], [205, 0.7, 0.8], [135, 1.15, 0]]) elf(c, x, 330 + s * 20, s, t + d, d ? "#3f86d8" : "#d92b27"); } },
  { by: "present.official", text: "he STILL hasn't stopped unwrapping me", likes: "999K", sky: ["#1b2a55", "#5f78b8"], song: [440, 415, 392, 370, 349, 330, 311, 294], draw: (c, t) => { gift(c, 135 + Math.sin(t * 30) * 2, 280, 1.35, -1); for (let i = 0; i < 6; i++) { const k = (t * 0.8 + i / 6) % 1; dot(c, 135 + (i % 2 ? 24 : -24), 270 + k * 110, 6 * (1 - k), "#8fd0ff", 1.5); } } },
  { by: "frosty_fit", text: "leg day (I have no legs)", likes: "640K", sky: ["#2e6f8e", "#a9dbe8"], song: [196, 196, 294, 196, 262, 196, 233, 220], draw: (c, t) => { const u = Math.max(0, Math.sin(t * 3)) * 70; snowman(c, 135, 340, 1.1); line(c, "#5b3b28", 7, [90, 300], [70, 250 - u]); line(c, "#5b3b28", 7, [180, 300], [200, 250 - u]); line(c, "#d6dbe6", 8, [30, 245 - u], [240, 245 - u]); for (const x of [28, 242]) dot(c, x, 245 - u, 30, "#2b2a36"); if (u > 60) { c.fillStyle = "#fff"; c.font = "700 30px Fredoka"; c.fillText("UGH", 104, 130); } } },
  { by: "rudolph.shines", text: "NOSE REVEAL (not clickbait)", likes: "3.4M", sky: ["#1a1030", "#4a2350"], song: [659, 0, 659, 0, 784, 659, 988, 0], draw: (c, t) => { const g = 0.5 + 0.5 * Math.sin(t * 5); for (const k of [-1, 1]) { line(c, "#7a4a30", 12, [135 + k * 30, 190], [135 + k * 62, 140], [135 + k * 84, 112]); line(c, "#7a4a30", 10, [135 + k * 55, 150], [135 + k * 46, 112]); dot(c, 135 + k * 78, 225, 24, "#a95522", 0.6); } dot(c, 135, 255, 74, "#a95522"); dot(c, 135, 295, 50, "#efc79c", 0.8); for (const k of [-1, 1]) { dot(c, 135 + k * 28, 235, 17, "#fff", 1.2); dot(c, 135 + k * 26, 238, 9, "#2a1716", 1.3); } c.globalAlpha = 0.35 * g; dot(c, 135, 278, 100 * g + 30, "#ff3020"); c.globalAlpha = 1; dot(c, 135, 278, 25 + g * 5, "#ff2a1c"); } },
  { by: "polar.barry", text: "get ready with me: claws edition", likes: "812K", sky: ["#c9678a", "#f6c4b4"], song: [587, 740, 880, 740, 659, 784, 988, 784], draw: (c, t) => { dot(c, 85, 170, 24, "#efe5d8"); dot(c, 185, 170, 24, "#efe5d8"); dot(c, 135, 225, 78, "#f8f1e6"); dot(c, 135, 255, 36, "#fffaf2", 0.7); dot(c, 135, 240, 12, "#2a1716", 0.7); for (const k of [-1, 1]) dot(c, 135 + k * 32, 215, 7, "#2a1716", 1.3); dot(c, 135, 385, 56, "#f8f1e6", 0.8); for (let i = 0; i < 4; i++) dot(c, 96 + i * 26, 350, 9, (t * 1.2) % 5 > i ? ["#e0332c", "#f2b92e", "#3f9b56", "#3f86d8"][i] : "#3a2a26", 1.9); } },
  { by: "wrap.asmr", text: "so satisfying... wait for it", likes: "2.7M", sky: ["#23402f", "#4f8a66"], song: [330, 0, 392, 0, 440, 0, 392, 0], draw: (c, t) => { const k = (t * 0.45) % 1, e = k * k * (3 - 2 * k), y = 130 + e * 260; box(c, 45, 120, 180, 280, "#2f62b5", 6); for (let i = 0; i < 30; i++) dot(c, 63 + (i % 5) * 36, 142 + Math.floor(i / 5) * 46, 5, "#fff"); c.save(); c.beginPath(); c.rect(45, y, 180, 400 - y); c.clip(); box(c, 45, 120, 180, 280, "#c62019", 6); for (let i = 0; i < 9; i++) box(c, 45, 128 + i * 32, 180, 9, "#f2b92e", 0); c.restore(); box(c, 41, y - 13, 188, 26, "#fff1dc", 13); } },
  { by: "santa.hq", text: "eating cookies until the chimney says no", likes: "5.1M", sky: ["#6b1a22", "#d0503f"], song: [392, 392, 440, 392, 523, 494, 392, 330], draw: (c, t) => { const n = Math.floor(t * 1.4) % 9, s = 1 + n * 0.055; dot(c, 135, 370, 74 * s, "#c81c1c"); box(c, 135 - 74 * s, 362, 148 * s, 20, "#2b2a36", 4); dot(c, 135, 262, 46, "#f1b28c"); dot(c, 135, 292, 44, "#fbf7f2", 0.8); dot(c, 135, 288, 9 + 6 * Math.abs(Math.sin(t * 9)), "#7a1d18", 0.8); c.fillStyle = "#d92b27"; c.beginPath(); c.moveTo(88, 240); c.lineTo(182, 240); c.lineTo(190, 180); c.fill(); box(c, 82, 232, 106, 18, "#fff", 9); dot(c, 192, 178, 13, "#fff"); for (const k of [-1, 1]) dot(c, 135 + k * 17, 262, 5, "#2a1716"); const h = (t * 1.4) % 1; dot(c, 235 - h * 90, 390 - h * 98, 17 * (1 - h * 0.6), "#d9974a"); c.fillStyle = "#fff"; c.font = "700 26px Fredoka"; c.fillText(`${n + 1} cookies`, 78, 120); } },
  { by: "gingerbread_homes", text: "POV: you ARE the snack", likes: "470K", sky: ["#3b2a6b", "#8a63b8"], song: [523, 494, 523, 587, 523, 440, 392, 440], draw: (c, t) => { const b = Math.max(0, (t % 5) - 2.5) * 34; dot(c, 135, 300, 46, "#c17a3a"); for (const k of [-1, 1]) { line(c, "#c17a3a", 32, [135, 330], [135 + k * 66, 306 + Math.sin(t * 8) * 16 * k]); line(c, "#c17a3a", 34, [135 + k * 10, 370], [135 + k * 36, 430]); } dot(c, 135, 356, 40, "#c17a3a", 1.2); face(c, 135, 292, 1.2, b ? -1 : 1); for (const y of [345, 370]) dot(c, 135, y, 6, "#fff"); if (b) { box(c, 40, 40 + b, 190, 46, "#f5c39d", 23); for (let i = 0; i < 6; i++) box(c, 62 + i * 25, 72 + b, 20, 22, "#fff", 5); } } },
];

/** How brown the marshmallow is: 0 is raw, 1 is black. */
export const roastResult = (toast: number) => toast < 0.3 ? "raw" as const : toast < 0.55 ? "soft" as const : toast < 0.82 ? "perfect" as const : "burnt" as const;
/** Seconds over the fire until it is black. */
const BURN = 8.5;
const RAW = new THREE.Color("#fffaf2"), GOLDEN = new THREE.Color("#d98a35"), BLACK = new THREE.Color("#1d1411");

export class Chill {
  group = new THREE.Group();
  phoneOut = true;
  toast = 0;
  private stick = new THREE.Group();
  private phone = new THREE.Group();
  private sweet: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  private smoke = firePuffs("smoke", 10, "#8d8796", 0.25);
  private fire = firePuffs("fire", 12, "#ff9a2a", 0.75);
  private pen: Pen;
  private screen: THREE.CanvasTexture;
  private out = 0;
  private bite = -1;
  private raise = 0;
  private clip = Math.floor(Math.random() * CLIPS.length);
  private slide = 1;
  private paint = 0;
  private beat = 0;
  constructor(parent: THREE.Object3D, private note: (f: number) => void) {
    const wood = new THREE.Mesh(join(part(tube, "#7a4a2c", [0, 0, -0.75], [0.011, 1.6, 0.011], [Math.PI / 2, 0, 0])), painted(0.8));
    this.sweet = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.045, 8, 22).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.75 }));
    this.sweet.position.z = -1.5;
    this.smoke.position.z = this.fire.position.z = -1.5;
    this.stick.add(wood, this.sweet, this.smoke, this.fire, holding(WRAP, [0, 0, -0.02], 0.018, [0.35, -0.25, 1], [0.35, 1, 0], [0.4, -0.55, 1]));
    const canvas = document.createElement("canvas");
    canvas.width = W; canvas.height = H;
    this.pen = canvas.getContext("2d")!;
    this.screen = new THREE.CanvasTexture(canvas);
    this.screen.colorSpace = THREE.SRGBColorSpace;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.302), new THREE.MeshBasicMaterial({ map: this.screen, toneMapped: false }));
    glass.position.z = 0.0125;
    this.phone.add(new THREE.Mesh(join(part(soft(0.186, 0.322, 0.022, 0.011, 3), "#26232e")), painted(0.3)), glass, holding(CUP, [0, -0.1, -0.012], 0.012, [-0.5, -1, 0.25], [-0.1, -0.1, -1], [-0.5, -1, 0.75], true));
    this.group.add(this.stick, this.phone);
    this.group.visible = false;
    parent.add(this.group);
  }
  sit(on: boolean) { this.group.visible = on; this.out = 0; this.toast = 0; this.bite = -1; this.raise = 0; }
  /** True when a new video starts. */
  next(way: number) { if (!this.phoneOut || this.slide < 1) return false; this.clip = (this.clip + way + CLIPS.length) % CLIPS.length; this.slide = this.beat = 0; return true; }
  /** Returns how the marshmallow was when it is eaten. */
  step(dt: number, clock: number, hold: boolean) {
    if (!this.group.visible) return null;
    let eaten: ReturnType<typeof roastResult> | null = null;
    // Hold to roast, let go to eat. A marshmallow that is still raw stays on the stick.
    const eating = this.bite >= 0;
    if (eating) {
      const before = this.bite;
      this.bite += dt * 1.5;
      if (before < 0.75 && this.bite >= 0.75) (eaten = roastResult(this.toast), this.sweet.visible = false);
      if (this.bite >= 1.6) (this.bite = -1, this.toast = 0, this.sweet.visible = true);
    } else if (hold) this.toast = Math.min(1, this.toast + (this.out > 0.8 ? dt / BURN : 0));
    else if (this.toast > 0.12 && this.out > 0.3) this.bite = 0;
    this.out += ((hold && !eating ? 1 : 0) - this.out) * Math.min(1, dt * 4);
    const o = this.out, e = eating ? Math.sin(Math.min(1, this.bite / 1.5) * Math.PI) : 0;
    this.stick.position.set(0.34 - o * 0.04 - e * 0.2, -0.36 + o * 0.02 + e * 0.02, -0.55 - o * 0.45 + e * 0.75);
    this.stick.rotation.set(0.2 - o * 0.2 + e * 0.06 + Math.sin(clock * 1.7) * 0.006, 0.2 - e * 0.12, 0);
    this.sweet.rotation.z = o * clock * 1.2;
    this.sweet.scale.setScalar(1 + this.toast * 0.18);
    this.sweet.material.color.copy(RAW).lerp(GOLDEN, Math.min(1, this.toast / 0.6)).lerp(BLACK, Math.max(0, (this.toast - 0.72) / 0.28));
    const hot = this.sweet.visible && o > 0.5 ? this.toast : 0;
    this.smoke.userData.fly(clock, 0.9, (_: number, k: number, s: number, m: THREE.Object3D) => { m.position.set(Math.sin(s + k * 2) * 0.03, 0.05 + k * 0.3, 0); m.scale.setScalar(hot > 0.3 ? (0.012 + k * 0.035) * Math.min(1, (1 - k) * 3) : 0); });
    this.fire.userData.fly(clock, 2.2, (_: number, k: number, s: number, m: THREE.Object3D) => { m.position.set(Math.sin(s * 3) * 0.04 * (1 - k), k * 0.17, Math.cos(s * 5) * 0.04 * (1 - k)); m.scale.setScalar(hot > 0.86 ? 0.045 * (1 - k) : 0); });
    // The phone slides in from below.
    this.raise += ((this.phoneOut ? 1 : 0) - this.raise) * Math.min(1, dt * 7);
    this.phone.visible = this.raise > 0.02;
    this.phone.position.set(-0.27, -0.085 - (1 - this.raise) * 0.6 + Math.sin(clock * 1.2) * 0.003, -0.6);
    this.phone.rotation.set(-0.16, 0.34, 0.05);
    if (this.phone.visible) this.play(dt, clock);
    return eaten;
  }
  private play(dt: number, clock: number) {
    this.slide = Math.min(1, this.slide + dt * 4.5);
    const now = CLIPS[this.clip], step = Math.floor((this.beat += dt * 5.2)), f = now.song[step % now.song.length];
    if (step !== Math.floor(this.beat - dt * 5.2) && f) this.note(f);
    // Twenty pictures per second are enough for a small screen.
    if ((this.paint -= dt) > 0) return;
    this.paint = 0.05;
    const c = this.pen, k = 1 - (1 - this.slide) ** 3;
    this.frame(CLIPS[(this.clip + CLIPS.length - 1) % CLIPS.length], clock, -k * H);
    this.frame(now, clock, (1 - k) * H);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "700 19px Fredoka"; c.fillText("GiftTok", W / 2, 34); c.textAlign = "left";
    this.screen.needsUpdate = true;
  }
  private frame(v: Clip, t: number, y: number) {
    if (y <= -H || y >= H) return;
    const c = this.pen, sky = c.createLinearGradient(0, 0, 0, H);
    c.setTransform(1, 0, 0, 1, 0, y);
    sky.addColorStop(0, v.sky[0]); sky.addColorStop(1, v.sky[1]);
    c.fillStyle = sky; c.fillRect(0, 0, W, H);
    v.draw(c, t);
    const shade = c.createLinearGradient(0, 350, 0, H);
    shade.addColorStop(0, "#0000"); shade.addColorStop(1, "#000c");
    c.fillStyle = shade; c.fillRect(0, 350, W, H - 350);
    c.fillStyle = "#fff"; c.font = "700 17px Fredoka"; c.fillText(`@${v.by}`, 14, 418); c.font = "500 15px Fredoka";
    // Two short lines of text.
    const words = v.text.split(" "), rows = ["", ""];
    for (const w of words) rows[c.measureText(`${rows[0]} ${w}`).width < 200 && !rows[1] ? 0 : 1] += `${w} `;
    rows.forEach((r, i) => c.fillText(r.trim(), 14, 440 + i * 19));
    // Heart and number of likes.
    const b = 1 + Math.max(0, Math.sin(t * 4)) * 0.12;
    c.fillStyle = "#ff3b5c"; c.beginPath(); c.moveTo(243, 318 + 12 * b); c.bezierCurveTo(243 - 26 * b, 318 - 6 * b, 243 - 12 * b, 318 - 22 * b, 243, 318 - 8 * b); c.bezierCurveTo(243 + 12 * b, 318 - 22 * b, 243 + 26 * b, 318 - 6 * b, 243, 318 + 12 * b); c.fill();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.font = "600 13px Fredoka"; c.fillText(v.likes, 243, 348); c.textAlign = "left";
  }
}
