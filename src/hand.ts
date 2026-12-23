import * as THREE from "three";
import { fingerprint, fresh, unpack } from "./baked";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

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

/** The hand is built once in this half closed pose, so no joint has to turn far from it. */
const BUILT: Pose = { fingers: [[32, 36, 24], [34, 38, 26], [36, 40, 26], [36, 40, 26]], thumb: [[-0.018, -0.004, 0.068], [-0.055, -0.014, 0.042], [-0.085, -0.024, 0.026], [-0.11, -0.031, 0.013]] };
const KNUCKLES: P[] = [[-0.0415, 0.004, 0.002], [-0.0138, 0.008, -0.004], [0.0138, 0.006, 0.001], [0.0395, 0, 0.012]];
const LENGTHS: P[] = [[0.044, 0.028, 0.021], [0.049, 0.032, 0.022], [0.045, 0.03, 0.022], [0.035, 0.023, 0.02]];
const RADIUS = [0.0143, 0.0147, 0.0141, 0.0128];
/** The three padded bars over the back of the hand. */
const BARS = [0.018, 0.034, 0.05].map((z, i): Bone => ({ a: [-0.031 + i * 0.002, 0.0158, z], b: [0.035 - i * 0.003, 0.0128, z + 0.004], ra: 0.0088, rb: 0.0082 }));
/** A finger piece with a sewn groove at its joints. */
const sewn = (p: P, b: Bone, start: boolean, end: boolean) => {
  const x = b.b[0] - b.a[0], y = b.b[1] - b.a[1], z = b.b[2] - b.a[2], l = Math.sqrt(x * x + y * y + z * z), t = Math.max(0, Math.min(1, ((p[0] - b.a[0]) * x + (p[1] - b.a[1]) * y + (p[2] - b.a[2]) * z) / (l * l)));
  return cone(p, b) + 0.0014 * ((start ? Math.exp(-(((t * l) / 0.0024) ** 2)) : 0) + (end ? Math.exp(-((((1 - t) * l) / 0.0024) ** 2)) : 0));
};

export const cone = (p: P, { a, b, ra, rb }: Bone) => {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2];
  const t = Math.max(0, Math.min(1, (px * x + py * y + pz * z) / (x * x + y * y + z * z)));
  // Math.sqrt is many times faster than Math.hypot, and this runs millions of times.
  const u = px - x * t, v = py - y * t, w = pz - z * t;
  return Math.sqrt(u * u + v * v + w * w) - (ra + (rb - ra) * t);
};
/** Joins two shapes with a soft fold, like skin between a finger and the palm. */
export const melt = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - (h * h * k) / 4; };

const RAD = Math.PI / 180, FRONT = new THREE.Vector3(0, 0, -1), TURN = new THREE.Euler(0, 0, 0, "YXZ");
/** Where the 15 finger bones are in a pose: three for every finger, and the last three for the thumb. */
function joints(pose: Pose, wide = 0.05) {
  const out: { at: THREE.Vector3; turn: THREE.Quaternion; long: number }[] = [];
  KNUCKLES.forEach((k, i) => {
    const at = new THREE.Vector3(...k);
    let bend = 0;
    LENGTHS[i].forEach((long, j) => {
      bend += pose.fingers[i][j] * RAD;
      const turn = new THREE.Quaternion().setFromEuler(TURN.set(-bend, -(i - 1.4) * wide * Math.max(0.15, 1 - bend * 0.6), 0));
      out.push({ at: at.clone(), turn, long });
      at.addScaledVector(FRONT.clone().applyQuaternion(turn), long);
    });
  });
  // The thumb keeps its length in every pose; a pose only says where it points.
  const at = new THREE.Vector3(...pose.thumb[0]);
  for (let j = 0; j < 3; j++) {
    const way = new THREE.Vector3(...pose.thumb[j + 1]).sub(new THREE.Vector3(...pose.thumb[j])).normalize(), long = [0.043, 0.034, 0.028][j];
    out.push({ at: at.clone(), turn: new THREE.Quaternion().setFromUnitVectors(FRONT, way), long });
    at.addScaledVector(way, long);
  }
  return out;
}
/** A pose between two others: k = 0 is the first, 1 the second. `more` adds degrees to a finger joint. */
export function between(a: Pose, b: Pose, k: number, more: (finger: number, joint: number) => number = () => 0): Pose {
  const mix = (p: P[], q: P[]) => p.map((v, i) => v.map((x, j) => x + (q[i][j] - x) * k) as P);
  return { fingers: mix(a.fingers, b.fingers).map((f, i) => f.map((x, j) => x + more(i, j)) as P), thumb: mix(a.thumb, b.thumb) };
}
let built: { shape: THREE.BufferGeometry; inverses: THREE.Matrix4[] } | undefined;
/** A glove with a bone in every finger piece. Call `userData.pose` with a pose to move the fingers. */
export function riggedHand(pose: Pose, material: THREE.Material) {
  if (!built) {
    const rest = joints(BUILT, 0.13);
    built = { shape: handShape(rest), inverses: [new THREE.Matrix4(), ...rest.map((b) => new THREE.Matrix4().compose(b.at, b.turn, new THREE.Vector3(1, 1, 1)).invert())] };
  }
  const mesh = new THREE.SkinnedMesh(built.shape, material), bones = built.inverses.map(() => new THREE.Bone());
  mesh.add(...bones);
  mesh.bind(new THREE.Skeleton(bones, built.inverses), new THREE.Matrix4());
  mesh.frustumCulled = false;
  mesh.userData.pose = (p: Pose) => joints(p).forEach((b, i) => { bones[i + 1].position.copy(b.at); bones[i + 1].quaternion.copy(b.turn); });
  mesh.userData.pose(pose);
  mesh.updateMatrixWorld(true);
  return mesh;
}
const smooth = (x: number, lo: number, hi: number) => { const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo))); return t * t * (3 - 2 * t); };

/** Makes one smooth hand. Fingers point to -z, the back of the hand to +y, the thumb to -x. Real size, in metres. */
function handShape(rest: ReturnType<typeof joints>) {
  const palm: Bone[] = KNUCKLES.map((k, i) => ({ a: [-0.0135 + i * 0.009, 0, 0.082], b: k, ra: 0.0205, rb: 0.0162 }));
  // The fat pads under the thumb and the little finger, a soft middle, and the wrist.
  palm.push({ a: [0.024, -0.01, 0.068], b: [0.034, -0.008, 0.03], ra: 0.0195, rb: 0.018 }, { a: [-0.018, -0.011, 0.066], b: [-0.032, -0.013, 0.042], ra: 0.0205, rb: 0.0185 }, { a: [-0.026, -0.006, 0.014], b: [0.028, -0.008, 0.02], ra: 0.0135, rb: 0.013 }, { a: [0, 0, 0.085], b: [0, 0, 0.125], ra: 0.026, rb: 0.027 });
  const chain = (from: number, radius: (j: number) => [number, number]) => [0, 1, 2].map((j): Bone => {
    const { at, turn, long } = rest[from + j], end = at.clone().addScaledVector(FRONT.clone().applyQuaternion(turn), long), [ra, rb] = radius(j);
    return { a: at.toArray(), b: end.toArray(), ra, rb };
  });
  const fingers = RADIUS.map((r, i) => chain(i * 3, (j) => [r * (1.05 - j * 0.045), r * (1.01 - j * 0.045)])), thumb = chain(12, (j) => [[0.02, 0.0188], [0.0182, 0.016], [0.016, 0.0142]][j] as [number, number]);
  // Every finger piece has a soft pad on its inner side.
  const pads = [...fingers, thumb].map((f, i) => f.map((b, j): Bone => {
    const down = new THREE.Vector3(0, -1, 0).applyQuaternion(rest[i * 3 + j].turn).multiplyScalar(b.ra * 0.3), spot = (t: number) => new THREE.Vector3(...b.a).lerp(new THREE.Vector3(...b.b), t).add(down).toArray();
    return { a: spot(0.38), b: spot(0.68), ra: b.ra * 0.86, rb: b.rb * 0.86 };
  }));
  const field = (p: P) => {
    let body = 1;
    for (const b of palm) body = melt(body, cone(p, b), 0.013);
    for (const b of BARS) body = melt(body, cone(p, b), 0.0022);
    let all = body;
    // Each finger melts into the palm, but never into the finger next to it.
    for (const [i, f] of [...fingers, thumb].entries()) {
      let d = 1;
      f.forEach((b, j) => (d = melt(d, melt(sewn(p, b, j > 0, j < 2), cone(p, pads[i][j]), 0.004), 0.003)));
      all = Math.min(all, melt(body, d, f === thumb ? 0.016 : 0.009));
    }
    return all;
  };
  // Small stitches lie on the leather: around the bars, along the edge of the back, and around the thumb pad on the palm.
  const piece = new THREE.SphereGeometry(1, 5, 4), at = new THREE.Object3D(), stitches: THREE.BufferGeometry[] = [], sewing = (line: [number, number][], up: number) => {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z))), n = Math.round(curve.getLength() / 0.0036);
    const spots = curve.getSpacedPoints(n).map((v) => { let y = up * 0.05; while (Math.abs(y) > 0.001 && field([v.x, y, v.z]) > 0) y -= up * 0.0007; return v.setY(y); });
    for (let i = 0; i < n; i++) {
      if (Math.abs(spots[i].y - spots[i + 1].y) > 0.004) continue;
      at.position.lerpVectors(spots[i], spots[i + 1], 0.5);
      at.lookAt(spots[i + 1]);
      at.scale.set(0.00055, 0.00055, 0.0012);
      at.updateMatrix();
      stitches.push(piece.clone().applyMatrix4(at.matrix));
    }
  };
  for (const { a, b } of BARS) for (const s of [-1, 1]) sewing([[a[0] - 0.004, a[2] + s * 0.0075], [0, (a[2] + b[2]) / 2 + s * 0.0088], [b[0] + 0.004, b[2] + s * 0.0075]], 1);
  sewing([[-0.042, 0.012], [-0.038, 0.04], [-0.029, 0.066], [0, 0.072], [0.029, 0.066], [0.041, 0.04], [0.046, 0.016]], 1);
  sewing([[-0.03, 0.012], [-0.008, 0.02], [0.004, 0.044], [-0.002, 0.068], [-0.016, 0.082]], -1);
  sewing([[-0.04, 0.01], [0, 0.005], [0.038, 0.016]], -1);
  const thread = mergeGeometries(stitches)!, dye = new Float32Array(thread.getAttribute("position").count * 3);
  for (let i = 0; i < dye.length; i += 3) dye.set([0.42, 0.29, 0.17], i);
  thread.setAttribute("color", new THREE.BufferAttribute(dye, 3));
  thread.deleteAttribute("uv");
  const g = mergeGeometries([skin(field, [-0.128, -0.12, -0.15], [0.085, 0.046, 0.115], 0.0024, undefined, true), thread])!;
  // Every point follows the palm (bone 0) and the pieces of its nearest finger, with a soft change at each joint.
  const spots = g.getAttribute("position"), which = new Uint16Array(spots.count * 4), share = new Float32Array(spots.count * 4), q = new THREE.Vector3(), all = [...fingers, thumb], ways = rest.map((b) => FRONT.clone().applyQuaternion(b.turn));
  for (let v = 0; v < spots.count; v++) {
    q.fromBufferAttribute(spots, v);
    const p = q.toArray(), far = all.map((f) => Math.min(...f.map((b) => cone(p, b)))), f = far.indexOf(Math.min(...far)), past = (j: number) => q.clone().sub(rest[f * 3 + j].at).dot(j ? ways[f * 3 + j - 1].clone().add(ways[f * 3 + j]).normalize() : ways[f * 3]);
    const body = Math.min(...palm.map((b) => cone(p, b)));
    const root = f < 4 ? smooth(past(0), -0.009, 0.013) : smooth(past(0), 0.004, 0.034) * smooth(body - far[f], -0.008, 0.01), one = smooth(past(1), -0.009, 0.009), two = smooth(past(2), -0.008, 0.008) * one;
    which.set([0, f * 3 + 1, f * 3 + 2, f * 3 + 3], v * 4);
    share.set([1 - root, root * (1 - one), root * (one - two), root * two], v * 4);
  }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(which, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(share, 4));
  return g;
}

/** Covers a shape with triangles: one point in every small cube that the surface crosses. */
export function skin(field: (p: P) => number, lo: P, hi: P, step: number, paint?: (p: P, out: P) => P, exact = false) {
  const key = fingerprint(field, lo, hi, step, paint), kept = unpack(key);
  if (kept) return kept;
  const n = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 1), at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const f = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(f.length).fill(-1), pos: number[] = [], nor: number[] = [], col: number[] = [], index: number[] = [];
  // Exact distances let us skip a whole block of cubes when its middle is far from the surface.
  const B = exact ? 5 : 1, reach = ((B - 1) / 2) * 1.7321 * step * 1.25 + step * 1.5;
  for (let k = 0; k < n[2]; k += B) for (let j = 0; j < n[1]; j += B) for (let i = 0; i < n[0]; i += B) {
    const mid = exact ? field([lo[0] + (i + 2) * step, lo[1] + (j + 2) * step, lo[2] + (k + 2) * step]) : 0, far = Math.abs(mid) > reach;
    for (let c = k; c < Math.min(k + B, n[2]); c++) for (let b = j; b < Math.min(j + B, n[1]); b++) for (let a = i; a < Math.min(i + B, n[0]); a++) f[at(a, b, c)] = far ? mid : field([lo[0] + a * step, lo[1] + b * step, lo[2] + c * step]);
  }
  const corners = Array.from({ length: 8 }, (_, c): P => [c & 1, (c >> 1) & 1, c >> 2]), edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    if (exact && Math.abs(f[at(i, j, k)]) > step * 2.4) continue;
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
    if (paint) { col.push(...paint(q, g.map((x) => x / l) as P)); continue; }
    // Cream leather, with shade in every groove and wherever another finger is close.
    const near = (d: number) => Math.max(0, Math.min(1, field([q[0] + (g[0] / l) * d, q[1] + (g[1] / l) * d, q[2] + (g[2] / l) * d]) / d)), shade = (0.45 + 0.55 * near(0.009)) * (0.35 + 0.65 * near(0.003) ** 1.5);
    col.push(0.9 * shade, 0.82 * shade ** 1.08, 0.69 * shade ** 1.18);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    if (exact && Math.abs(f[at(i, j, k)]) > step * 2.4) continue;
    const inside = f[at(i, j, k)] < 0;
    for (const [d, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]]) {
      if (f[at(i + d[0], j + d[1], k + d[2])] < 0 === inside) continue;
      const q = [id[at(i, j, k)], id[at(i - a[0], j - a[1], k - a[2])], id[at(i - a[0] - b[0], j - a[1] - b[1], k - a[2] - b[2])], id[at(i - b[0], j - b[1], k - b[2])]];
      // A field that jumps has places without a corner.
      if (Math.min(...q) < 0) continue;
      if (inside) index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
      else index.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(index);
  if (fresh.on) fresh.all.set(key, g);
  return g;
}
