import * as THREE from "three";
import { seeded } from "./world";

export type Paper = { map: THREE.Texture; colors: string[]; kind: "paper" | "foil" | "bubble"; pays: number; name?: string };
type Pen = CanvasRenderingContext2D;
const S = 1024;
function sheet(kind: Paper["kind"], colors: string[], draw: (g: Pen) => void, pays = 1, name?: string): Paper {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = colors[0];
  g.fillRect(0, 0, S, S);
  draw(g);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return { map, colors, kind, pays, name };
}
const disc = (g: Pen, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const line = (g: Pen, ...p: number[]) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
const starPath = (g: Pen, r: number, points = 5, inner = 0.45) => { g.beginPath(); for (let i = 0; i < points * 2; i++) { const a = (i / points) * Math.PI - Math.PI / 2, d = i % 2 ? r * inner : r; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); };
/** Small line drawings, each about 100 wide and centred on 0,0. */
const DOODLES: ((g: Pen) => void)[] = [
  (g) => { for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); line(g, 0, 0, 0, -48); line(g, -14, -42, 0, -28, 14, -42); } },
  (g) => { starPath(g, 44); g.stroke(); },
  (g) => { g.beginPath(); g.moveTo(-36, 28); g.quadraticCurveTo(-26, 16, -26, -8); g.quadraticCurveTo(-24, -38, 0, -38); g.quadraticCurveTo(24, -38, 26, -8); g.quadraticCurveTo(26, 16, 36, 28); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 32, 9, 0, Math.PI); g.stroke(); },
  (g) => { line(g, 0, -46, -20, -18, -10, -18, -30, 10, -14, 10, -36, 36, 36, 36, 14, 10, 30, 10, 10, -18, 20, -18, 0, -46); line(g, -6, 36, -6, 48, 6, 48, 6, 36); },
  (g) => { g.lineWidth = 15; g.beginPath(); g.moveTo(-14, 46); g.lineTo(-14, -14); g.arc(6, -20, 20, Math.PI, 0); g.stroke(); },
  (g) => { g.strokeRect(-34, -14, 68, 50); g.strokeRect(-40, -30, 80, 16); line(g, 0, -30, 0, 36); g.beginPath(); g.ellipse(-14, -40, 14, 8, 0.4, 0, 7); g.ellipse(14, -40, 14, 8, -0.4, 0, 7); g.stroke(); },
  (g) => { g.beginPath(); g.moveTo(-16, -44); g.lineTo(14, -44); g.lineTo(14, 4); g.quadraticCurveTo(44, 10, 40, 32); g.quadraticCurveTo(34, 44, 4, 38); g.quadraticCurveTo(-16, 34, -16, 10); g.closePath(); g.stroke(); line(g, -16, -28, 14, -28); },
  (g) => { for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.7); g.beginPath(); g.ellipse(0, -26, 13, 24, 0, 0, 7); g.stroke(); g.restore(); } for (const [x, y] of [[-9, 8], [9, 8], [0, 22]]) { g.beginPath(); g.arc(x, y, 8, 0, 7); g.stroke(); } },
];
/** Scatters drawings so that the picture repeats without a seam. */
function scatter(g: Pen, seed: number, color: string, size: number, pick: number[], cols = 6) {
  const r = seeded(seed), step = S / cols;
  g.strokeStyle = g.fillStyle = color;
  g.lineJoin = g.lineCap = "round";
  for (let j = 0; j < cols; j++) for (let i = 0; i < cols; i++) {
    const x = (i + 0.5 + (r() - 0.5) * 0.35 + (j % 2) * 0.5) * step, y = (j + 0.5 + (r() - 0.5) * 0.3) * step, a = (r() - 0.5) * 0.9, d = DOODLES[pick[Math.floor(r() * pick.length)]], k = size * (0.85 + r() * 0.3);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) {
      if (x + ox < -90 || x + ox > S + 90 || y + oy < -90 || y + oy > S + 90) continue;
      g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.scale(k, k); g.lineWidth = 6; d(g); g.restore();
    }
    const dx = ((i + (j % 2) * 0.5) * step + S) % S, dy = j * step;
    g.save(); g.translate(dx, dy); starPath(g, 9 + r() * 6, 4, 0.3); g.fill(); g.restore();
  }
}
const bands = (g: Pen, color: string, at: number[], width: number, alpha: number) => { g.globalAlpha = alpha; g.fillStyle = color; for (const p of at) { g.fillRect(p, 0, width, S); g.fillRect(0, p, S, width); } g.globalAlpha = 1; };

export const makePapers = (): Paper[] => [
  sheet("paper", ["#b3140f", "#f0ac3a"], (g) => scatter(g, 11, "#f0ac3a", 0.72, [0, 1, 2, 3, 4, 5, 6, 7])),
  sheet("paper", ["#17593a", "#e9b13c", "#f6ead0"], (g) => { bands(g, "#0c3a27", [64, 320, 576, 832], 128, 0.6); bands(g, "#e9b13c", [20, 532], 26, 0.95); bands(g, "#b3140f", [276, 788], 26, 0.9); }),
  sheet("paper", ["#f7ecd6", "#c01d18"], (g) => { g.fillStyle = "#c01d18"; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * 256, 0); g.lineTo(i * 256 + 120, 0); g.lineTo(i * 256 + 120 + S, S); g.lineTo(i * 256 + S, S); g.fill(); } g.fillStyle = "#2f8a57"; for (let i = -4; i < 5; i++) { g.beginPath(); g.moveTo(i * 256 + 176, 0); g.lineTo(i * 256 + 200, 0); g.lineTo(i * 256 + 200 + S, S); g.lineTo(i * 256 + 176 + S, S); g.fill(); } }),
  sheet("bubble", ["#8fbcd4", "#e6f5fb"], (g) => { const n = 14, w = S / n; for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { const x = (i + 0.5 + (j % 2) * 0.5) * w, y = (j + 0.5) * w, f = g.createRadialGradient(x - w * 0.14, y - w * 0.16, 2, x, y, w * 0.47); f.addColorStop(0, "#ffffff"); f.addColorStop(0.25, "#cfe9f4"); f.addColorStop(0.8, "#9cc8dd"); f.addColorStop(1, "#5f93b0"); g.fillStyle = f; disc(g, x, y, w * 0.45); } }, 1.5, "BUBBLE WRAP"),
  sheet("paper", ["#152a66", "#f0bf4c", "#dfe6ff"], (g) => { const r = seeded(5); for (let i = 0; i < 46; i++) { const k = 10 + r() * 34; g.save(); g.translate(60 + r() * 904, 60 + r() * 904); g.rotate(r()); g.fillStyle = i % 4 ? "#f0bf4c" : "#dfe6ff"; starPath(g, k, i % 3 ? 5 : 4, i % 3 ? 0.45 : 0.25); g.fill(); g.restore(); } }),
  sheet("foil", ["#d99a22", "#ffe08a"], (g) => { g.fillStyle = "#efb93f"; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.save(); g.translate(i * 128 + 64, j * 128 + 64); starPath(g, 58, 4, 0.42); g.fill(); g.restore(); } }, 3, "GOLD! PAYS TRIPLE"),
  sheet("paper", ["#a9743f", "#f7ecd6"], (g) => { const r = seeded(9); g.strokeStyle = "#8f5f31"; g.lineWidth = 2; for (let i = 0; i < 500; i++) { const x = r() * S, y = r() * S; line(g, x, y, x + r() * 22, y + r() * 6); } scatter(g, 21, "#f7ecd6", 0.85, [0, 3], 5); }),
  sheet("paper", ["#e9e0cb", "#2f2b2a"], (g) => {
    g.fillStyle = "#2f2b2a"; g.textAlign = "center";
    g.font = "900 104px Georgia, serif"; g.fillText("DO NOT OPEN", 512, 118, 960); g.fillRect(24, 146, 976, 6);
    g.font = "700 46px Georgia, serif"; g.fillText("Local present begs: “I have feelings!”", 512, 206, 960); g.fillText("Paper prices up 1,000,000%", 512, 700, 960);
    g.fillStyle = "#6f6860"; for (let c = 0; c < 4; c++) for (let i = 0; i < 38; i++) { const y = 240 + i * 20; if (y > 640 && y < 722) continue; if (c === 1 && y < 480) continue; g.fillRect(28 + c * 248, y, i % 6 === 5 ? 130 : 222, 7); }
    g.fillStyle = "#b9ae98"; g.fillRect(276, 236, 222, 236); g.fillStyle = "#8b1712"; g.fillRect(332, 310, 110, 110); g.fillStyle = "#c99a35"; g.fillRect(376, 310, 22, 110); g.fillRect(322, 296, 130, 24);
  }),
  sheet("paper", ["#0f5b5e", "#f7ecd6", "#e0654a"], (g) => { g.lineJoin = "miter"; for (let j = -1; j < 9; j++) { g.strokeStyle = j % 2 ? "#e0654a" : "#f7ecd6"; g.lineWidth = j % 2 ? 26 : 44; line(g, ...Array.from({ length: 19 }, (_, i) => [(i - 1) * 64, j * 128 + (i % 2 ? 0 : 74)]).flat()); } }),
  sheet("paper", ["#4c2470", "#f58fbd", "#f7ecd6"], (g) => { for (let j = 0; j < 9; j++) for (let i = 0; i <= 8; i++) { g.fillStyle = (i + j) % 2 ? "#f58fbd" : "#f7ecd6"; disc(g, i * 128 + (j % 2) * 64, j * 128, 34); } }),
  sheet("paper", ["#8f1220", "#f7ecd6", "#1f6a45"], (g) => {
    // A knitted sweater: rows of small V stitches in a pattern.
    const n = 48, w = S / n;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const row = j % 24, x = i % 12, d = Math.abs(x - 6), on = row === 0 || row === 11 ? i % 2 === 0 : row === 2 || row === 9 ? true : row > 13 && row < 22 ? d <= (row - 13) * 0.62 : false;
      g.strokeStyle = on ? (row > 12 ? "#2f8a5c" : "#f7ecd6") : (i + j) % 2 ? "#9c1a29" : "#84101c";
      g.lineWidth = w * 0.42; g.lineCap = "round";
      line(g, i * w + 3, j * w + 3, i * w + w / 2, j * w + w * 0.85, (i + 1) * w - 3, j * w + 3);
    }
  }),
];
/** Plain white paper with one word, for the very last layer. */
export const lastPaper = () => sheet("paper", ["#f3e9d6", "#c01d18"], (g) => { g.fillStyle = "#c01d18"; g.textAlign = "center"; g.font = "600 150px Fredoka, sans-serif"; g.fillText("please", 512, 560); });

/** Bumps for real-looking paper: soft folds and fine grain. */
export function creases() {
  const n = 512, h = new Float32Array(n * n), r = seeded(31);
  for (let k = 0; k < 46; k++) {
    const x0 = r() * n, y0 = r() * n, a = r() * Math.PI, nx = Math.cos(a), ny = Math.sin(a), long = 50 + r() * 170, tall = (r() - 0.5) * 2.6;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = ((x - x0 + n * 1.5) % n) - n / 2, dy = ((y - y0 + n * 1.5) % n) - n / 2, off = Math.abs(dx * nx + dy * ny), along = Math.abs(dx * -ny + dy * nx);
      if (off < 26 && along < long) h[y * n + x] += tall * (1 - off / 26) * (1 - along / long);
    }
  }
  const d = new Uint8Array(n * n * 4), at = (x: number, y: number) => h[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const gx = (at(x - 1, y) - at(x + 1, y)) * 3 + (r() - 0.5) * 0.09, gy = (at(x, y - 1) - at(x, y + 1)) * 3 + (r() - 0.5) * 0.09, l = Math.hypot(gx, gy, 1), i = (y * n + x) * 4;
    d[i] = (gx / l) * 127 + 128; d[i + 1] = (gy / l) * 127 + 128; d[i + 2] = (1 / l) * 127 + 128; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.repeat.set(2, 2);
  t.needsUpdate = true;
  return t;
}
