import * as THREE from "three";

export type P = [number, number, number];
export type Bone = { a: P; b: P; ra: number; rb: number };
/** How far each finger bends at its three joints, in degrees, from the index finger to the little finger. */
export type Pose = { fingers: P[]; thumb: P[] };
export const RELAXED: Pose = { fingers: [[12, 26, 16], [20, 32, 20], [26, 36, 22], [30, 38, 24]], thumb: [[-0.018, -0.004, 0.068], [-0.045, -0.016, 0.034], [-0.06, -0.024, 0.004], [-0.06, -0.026, -0.024]] };
export const PINCH: Pose = { fingers: [[48, 52, 26], [58, 62, 34], [64, 72, 40], [66, 76, 40]], thumb: [[-0.018, -0.004, 0.068], [-0.042, -0.024, 0.034], [-0.045, -0.044, 0.006], [-0.034, -0.054, -0.018]] };
/** Closed around a handle as thick as a broomstick. */
export const WRAP: Pose = { fingers: [[60, 62, 42], [62, 64, 44], [64, 64, 44], [64, 62, 42]], thumb: [[-0.018, -0.004, 0.068], [-0.046, -0.022, 0.042], [-0.048, -0.052, 0.026], [-0.034, -0.071, 0.012]] };
/** The same, with the index finger on the trigger. */
export const TRIGGER: Pose = { fingers: [[28, 44, 30], ...WRAP.fingers.slice(1)], thumb: [[-0.018, -0.004, 0.068], [-0.046, -0.02, 0.04], [-0.052, -0.044, 0.018], [-0.044, -0.056, -0.008]] };
/** An open hand that carries something from below. */
export const CUP: Pose = { fingers: [[30, 38, 24], [32, 40, 26], [34, 40, 26], [36, 40, 26]], thumb: [[-0.018, -0.004, 0.068], [-0.05, -0.016, 0.044], [-0.066, -0.036, 0.022], [-0.07, -0.056, 0.002]] };

const KNUCKLES: P[] = [[-0.036, 0.004, 0.002], [-0.012, 0.008, -0.004], [0.012, 0.006, 0.001], [0.034, 0, 0.012]];
const LENGTHS: P[] = [[0.043, 0.027, 0.021], [0.048, 0.031, 0.022], [0.044, 0.029, 0.022], [0.034, 0.022, 0.02]];
const RADIUS = [0.0112, 0.0114, 0.0108, 0.0096];

export const cone = (p: P, { a, b, ra, rb }: Bone) => {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2];
  const t = Math.max(0, Math.min(1, (px * x + py * y + pz * z) / (x * x + y * y + z * z)));
  return Math.hypot(px - x * t, py - y * t, pz - z * t) - (ra + (rb - ra) * t);
};
/** Joins two shapes with a soft fold, like skin between a finger and the palm. */
export const melt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };

/** Makes one smooth hand. Fingers point to -z, the back of the hand to +y, the thumb to -x. Real size, in metres. */
export function handShape(pose: Pose) {
  const palm: Bone[] = KNUCKLES.map((k, i) => ({ a: [-0.014 + i * 0.0095, 0, 0.088], b: k, ra: 0.0175, rb: 0.0135 }));
  palm.push({ a: [0.026, -0.008, 0.066], b: [0.03, -0.006, 0.03], ra: 0.016, rb: 0.014 }, { a: [0, 0, 0.085], b: [0, 0, 0.125], ra: 0.026, rb: 0.027 });
  const fingers = KNUCKLES.map((k, i) => {
    let at = k, bend = 0;
    return LENGTHS[i].map((long, j): Bone => {
      bend += (pose.fingers[i][j] * Math.PI) / 180;
      const from = at, spread = (i - 1.4) * 0.05 * Math.max(0, 1 - bend);
      at = [from[0] + Math.sin(spread) * long, from[1] - Math.sin(bend) * long, from[2] - Math.cos(bend) * long];
      return { a: from, b: at, ra: RADIUS[i] * (1.06 - j * 0.07), rb: RADIUS[i] * (1 - j * 0.07) };
    });
  });
  const t = pose.thumb, thumb: Bone[] = [{ a: t[0], b: t[1], ra: 0.017, rb: 0.0165 }, { a: t[1], b: t[2], ra: 0.0155, rb: 0.0125 }, { a: t[2], b: t[3], ra: 0.0128, rb: 0.0112 }];
  const field = (p: P) => {
    let body = 1;
    for (const b of palm) body = melt(body, cone(p, b), 0.013);
    let all = body;
    // Each finger melts into the palm, but never into the finger next to it.
    for (const f of [...fingers, thumb]) {
      let d = 1;
      for (const b of f) d = melt(d, cone(p, b), 0.005);
      all = Math.min(all, melt(body, d, f === thumb ? 0.016 : 0.009));
    }
    return all;
  };
  return skin(field, [-0.09, -0.1, -0.15], [0.065, 0.04, 0.115], 0.0029);
}

/** Covers a shape with triangles: one point in every small cube that the surface crosses. */
export function skin(field: (p: P) => number, lo: P, hi: P, step: number, paint?: (p: P) => P) {
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 1), at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const f = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(f.length).fill(-1), pos: number[] = [], nor: number[] = [], col: number[] = [], index: number[] = [];
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) f[at(i, j, k)] = field([lo[0] + i * step, lo[1] + j * step, lo[2] + k * step]);
  const corners = Array.from({ length: 8 }, (_, c): P => [c & 1, (c >> 1) & 1, c >> 2]), edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const v = corners.map((c) => f[at(i + c[0], j + c[1], k + c[2])]), p: P = [0, 0, 0];
    let hits = 0;
    for (const [a, b] of edges) {
      if (v[a] < 0 === v[b] < 0) continue;
      const t = v[a] / (v[a] - v[b]);
      hits++;
      for (let d = 0; d < 3; d++) p[d] += corners[a][d] + (corners[b][d] - corners[a][d]) * t;
    }
    if (!hits) continue;
    const q: P = [lo[0] + (i + p[0] / hits) * step, lo[1] + (j + p[1] / hits) * step, lo[2] + (k + p[2] / hits) * step], e = 0.0012;
    const g = [0, 1, 2].map((d) => { const a: P = [...q], b: P = [...q]; a[d] += e; b[d] -= e; return field(a) - field(b); }), l = Math.hypot(...g) || 1;
    id[at(i, j, k)] = pos.length / 3;
    pos.push(...q);
    nor.push(...g.map((x) => x / l));
    if (paint) { col.push(...paint(q)); continue; }
    // Three stitched lines on the back of the glove, and soft shade wherever another finger is close.
    const line = q[2] > 0.018 && q[2] < 0.068 && g[1] > 0 ? Math.min(...[-0.024, 0, 0.023].map((x) => Math.abs(q[0] - x * (1 - (q[2] - 0.018) * 5)))) : 1;
    const open = Math.max(0, Math.min(1, field([q[0] + (g[0] / l) * 0.009, q[1] + (g[1] / l) * 0.009, q[2] + (g[2] / l) * 0.009]) / 0.009)), shade = (0.5 + 0.5 * open) * (line < 0.0016 ? 0.62 : 1);
    col.push(0.93 * shade, 0.9 * shade, 0.86 * shade);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const inside = f[at(i, j, k)] < 0;
    for (const [d, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) {
      if (f[at(i + d[0], j + d[1], k + d[2])] < 0 === inside) continue;
      const q = [id[at(i, j, k)], id[at(i - a[0], j - a[1], k - a[2])], id[at(i - a[0] - b[0], j - a[1] - b[1], k - a[2] - b[2])], id[at(i - b[0], j - b[1], k - b[2])]];
      if (inside) index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  return g;
}
