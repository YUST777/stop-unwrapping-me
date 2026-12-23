import * as THREE from "three";
import { type At, GOLD, type Geo, QUARTER, at, bone, both, bright, cable, chain, cute, egg, eggAt, fiveStar, flame, fuse, glassy, many, mirror, sculpt, solid, taper } from "./clay";
import { type P, melt } from "./hand";
import { HELPERS, type Helper } from "./rules";
import { cone, join, part, scarf, soft, tube, woolly } from "./world";

// The ten magic helpers, built after their ChatGPT sheet. All look toward +z and are about 1.4 metres tall.
type Id = Exclude<Helper["id"], "elf" | "snowman" | "bear">;
/** `k` goes from 0 to 1 while it tears paper, and is -1 before and after that. */
type Model = { mesh: THREE.Group; move: (clock: number, k: number, flip?: number) => void };
const turnAll = (list: THREE.Object3D[], f: (s: number, i: number) => At) => list.forEach((o, i) => o.rotation.set(...f(i ? 1 : -1, i)));

const smile = (y: number, z: number, r: number) => [egg("#6b1a16", [0, y, z], [r, r * 0.8, r * 0.35], [0.1, 0, 0], 0), egg("#ee6a60", [0, y - r * 0.32, z + r * 0.12], [r * 0.6, r * 0.36, r * 0.28], [0, 0, 0], 0)];
const hat = (x: number, y: number, z: number, r: number) => [sculpt((p) => fuse(p, chain([0, 0, 0, 0.98], [0.1, 0.75, -0.05, 0.62], [0.42, 1.25, -0.1, 0.36], [0.95, 1.25, -0.1, 0.22], [1.25, 0.9, -0.05, 0.14]), 0.15), [-1.1, -0.2, -1.1], [1.5, 1.75, 1.1], 0.11, () => "#d8262a", 0.45), part(woolly(new THREE.TorusGeometry(0.98, 0.26, 10, 34), 0.05, 6), "#fdf8f0", [0, -0.02, 0], 1, [QUARTER, 0, 0], 0.2), part(woolly(new THREE.SphereGeometry(0.27, 12, 9), 0.04, 9), "#fdf8f0", [1.3, 0.72, -0.03], 1, [0, 0, 0], 0.2)].map((g) => g.scale(r, r, r).translate(x, y, z));
/** A wing of five feathers that melt together. It grows out to +x. */
const wing = (color: string, k = 1) => { const f = many(5, (i) => { const a = 1.05 - i * 0.42, l = 0.86 - Math.abs(i - 1.2) * 0.13; return chain([0.06, 0, 0, 0.1], [Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55, 0, 0.13], [Math.cos(a - 0.12) * l, Math.sin(a - 0.12) * l, 0, 0.075]); }).flat(); return sculpt((p) => fuse([p[0], p[1], p[2] * 2.1], f, 0.03) * 0.8, [-0.1, -0.6, -0.16], [0.95, 0.95, 0.16], 0.04, () => color, 0.6).scale(k, k, k); };
const wings = (x: number, y: number, z: number, color: string, k: number) => { const w = wing(color, k), left = mirror(w); return both((s) => [at(s * x, y, z, solid(0.7, s < 0 ? left : w))]); };

/** One kind of piece in a swarm. `turn` moves it on its own animal, like a wing. */
type Bit = { geo: Geo; mat: THREE.Material; turn?: (o: THREE.Object3D, clock: number, i: number, busy: boolean) => void };
/** Many tiny things that fly like birds: each follows its own place with its own delay, so the whole cloud flows. `place` tells where number i wants to be, in metres from the middle. */
function swarm(n: number, size: number, bits: Bit[], place: (i: number, k: number, clock: number, flip: number) => At): Model {
  const g = new THREE.Group(), sky = new THREE.Group(), o = new THREE.Object3D(), limb = new THREE.Object3D(), want = new THREE.Vector3(), all = bits.map((b) => { const m = new THREE.InstancedMesh(b.geo, b.mat, n); m.frustumCulled = false; m.castShadow = true; return m; });
  const birds = many(n, (i) => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), yaw: 0, eager: 7 + (i * 7 % n) / n * 8 }));
  let last = -1;
  o.add(limb);
  sky.add(...all);
  sky.matrixAutoUpdate = false;
  g.add(sky);
  return { mesh: g, move: (clock, k, flip = 1) => {
    const dt = Math.min(0.05, clock - last), first = last < 0 || clock - last > 1 || dt < 0;
    last = clock;
    g.updateMatrixWorld();
    // The birds live in the world, so the cloud does not turn like one stiff thing.
    sky.matrix.copy(g.matrixWorld).invert();
    sky.matrixWorldNeedsUpdate = true;
    const c = Math.cos(g.rotation.y), s = Math.sin(g.rotation.y);
    birds.forEach((b, i) => {
      const [x, y, z] = place(i, k, clock, flip);
      want.set(x * c + z * s, y + 0.65 * g.scale.x, z * c - x * s).add(g.position);
      if (first) b.at.copy(want);
      else {
        const was = want.sub(b.at);
        b.v.lerp(was.multiplyScalar(b.eager), Math.min(1, dt * 9));
        b.at.addScaledVector(b.v, dt);
        b.at.y = Math.max(0.15, b.at.y);
      }
      const go = Math.hypot(b.v.x, b.v.z), to = go > 0.6 && k < 0 ? Math.atan2(b.v.x, b.v.z) : g.rotation.y;
      b.yaw += Math.atan2(Math.sin(to - b.yaw), Math.cos(to - b.yaw)) * (first ? 1 : Math.min(1, dt * 10));
      o.position.copy(b.at);
      o.rotation.set(Math.max(-0.7, Math.min(0.7, -b.v.y * 0.1)), b.yaw, Math.sin(clock * 5 + i) * 0.2, "YXZ");
      o.scale.setScalar(size * (0.85 + (i % 4) * 0.1));
      bits.forEach((bit, n) => {
        limb.position.set(0, 0, 0);
        limb.rotation.set(0, 0, 0);
        bit.turn?.(limb, clock, i, k >= 0);
        o.updateMatrixWorld();
        all[n].setMatrixAt(i, limb.matrixWorld);
      });
    });
    all.forEach((m) => { m.instanceMatrix.needsUpdate = true; m.boundingBox = null; });
  } };
}
const paper = (rough: number) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, side: THREE.DoubleSide });
/** A swarm is many small things, so its balls are simple. */
const ball = new THREE.SphereGeometry(1, 9, 6), dab = (color: string, where: At, r: At | number, rot: At = [0, 0, 0], shade = 0.25) => part(ball, color, where, r, rot, shade), rod = (color: string, a: At, b: At, r: number) => { const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), long = way.length(); return part(new THREE.CylinderGeometry(r * 0.8, r, long, 6), color, [0, 0, 0], 1, [0, 0, 0], 0.1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
const flat = (...g: Geo[]) => join(...g.map((x) => (x.index ? x.toNonIndexed() : x)))!;
/** Around the middle in a loose ball that never stops turning. */
const cloud = (i: number, clock: number, r: number): At => { const a = clock * (1.1 + (i % 3) * 0.25) + i * 2.4, b = clock * 0.9 + i * 1.7; return [Math.cos(a) * r * (0.6 + (i % 5) * 0.12), Math.sin(b) * r * 0.55, Math.sin(a) * r * 0.8]; };
/** Where the sixteen scissors bite: spread like the seeds of a sunflower. */
const BITES = many(16, (i): [number, number] => { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 16); return [Math.cos(a) * r, Math.sin(a) * r]; });
function scissors(): Model {
  // Points forward along +z, the two halves turn around the screw.
  const half = (s: number) => flat(part(new THREE.ConeGeometry(0.1, 0.85, 4), "#e8edf6", [s * 0.02, 0, 0.46], [1, 1, 0.35], [QUARTER, 0, 0], 0.2), part(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 7), "#e23a34", [s * -0.07, 0, -0.12], 1, [QUARTER, 0, s * 0.35], 0.2), part(new THREE.TorusGeometry(0.15, 0.05, 7, 14), "#e23a34", [s * -0.17, 0, -0.38], [1, 1.2, 1], [QUARTER, 0, 0], 0.25), part(ball, "#1c1014", [s * -0.05, 0.075, 0.1], [0.045, 0.05, 0.045]));
  const snip = (s: number): Bit["turn"] => (o, clock, i, busy) => { o.rotation.y = s * (0.08 + Math.abs(Math.sin(clock * (busy ? 17 : 6) + i)) * (busy ? 0.5 : 0.28)); };
  const wing = (s: number) => flat(part(ball, "#ffffff", [s * 0.24, 0.02, 0], [0.24, 0.015, 0.12], [0, s * 0.3, 0], 0));
  const flap = (s: number): Bit["turn"] => (o, clock, i) => { o.position.y = 0.05; o.rotation.z = s * (0.2 + Math.sin(clock * 34 + i * 2) * 0.75); };
  return swarm(16, 0.5, [{ geo: half(1), mat: paper(0.25), turn: snip(1) }, { geo: half(-1), mat: paper(0.25), turn: snip(-1) }, { geo: wing(1), mat: paper(0.7), turn: flap(1) }, { geo: wing(-1), mat: paper(0.7), turn: flap(-1) }],
    (i, k, clock, flip) => { if (k < 0) return cloud(i, clock, 1.1); const [x, y] = BITES[i]; return [-x * 1.6 * flip, y * 1.6, 0.2 + Math.sin(clock * 9 + i) * 0.15]; });
}
/** A real gingerbread cookie: flat, baked brown at the rim, with white icing on both sides and one bite missing. */
function ginger(): Model {
  const THICK = 0.075, round = 0.05;
  /** A flat shape with a soft edge. */
  const slab = (d: number, z: number) => { const a = d + round, b = Math.abs(z) - THICK + round; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - round; };
  const pill = (x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number) => { const ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey))); return Math.hypot(x - ax - ex * t, y - ay - ey * t) - r; };
  const dough = (flat2: (x: number, y: number) => number) => (p: P): P => { const k = Math.max(0, Math.min(1, -flat2(p[0], p[1]) / 0.1)), c = new THREE.Color("#8a4a1c").lerp(new THREE.Color("#d08a45"), k), spot = Math.sin(p[0] * 61) * Math.sin(p[1] * 53 + 1) > 0.86 ? 0.82 : 1; return [c.r * spot, c.g * spot, c.b * spot]; };
  const bake = (f: (x: number, y: number) => number, lo: At, hi: At) => sculpt((p) => slab(f(p[0], p[1]), p[2]), lo, hi, 0.03, dough(f), 0.25);
  // Icing lies on both sides, so he looks good from behind, too.
  const ice = (r: number, ...line: [number, number][]) => both((s) => [cable("#fffdf6", r, false, ...line.map(([x, y]): At => [x, y, s * (THICK + 0.004)]))]);
  const wave = (n: number, f: (t: number, up: number) => [number, number]) => many(n, (i, t) => f(t, i % 2 ? 1 : -1));
  const dot = (color: string, x: number, y: number, r: number) => both((s) => [egg(color, [x, y, s * THICK], [r, r, r * 0.6], [0, 0, 0], 0.15)]);
  const headAt = (x: number, y: number) => Math.max(Math.hypot(x, y - 0.29) - 0.36, 0.115 - Math.hypot(x - 0.33, y - 0.56), 0.075 - Math.hypot(x - 0.2, y - 0.66));
  const head = at(0, 0.92, 0, solid(0.8, bake(headAt, [-0.42, -0.12, -0.13], [0.42, 0.7, 0.13]),
    ...both((s) => [...dot("#fffdf6", s * 0.13, 0.33, 0.075), ...both((f) => [egg("#2a1410", [s * 0.125, 0.325, f * (THICK + 0.035)], [0.05, 0.055, 0.02], [0, 0, 0], 0)]), ...dot("#f08a72", s * 0.23, 0.2, 0.045)]), ...both((s) => both((f) => [egg("#ffffff", [s * 0.125 - 0.018, 0.345, f * (THICK + 0.053)], [0.017, 0.019, 0.008], [0, 0, 0], 0)])),
    ...ice(0.019, [-0.12, 0.17], [-0.06, 0.12], [0, 0.105], [0.06, 0.12], [0.12, 0.17]), ...ice(0.021, ...wave(8, (t, up): [number, number] => [-0.25 + t * 0.33, 0.51 + Math.sin(t * 2.6) * 0.045 + up * 0.03]))));
  const bodyAt = (x: number, y: number) => Math.min(pill(x, y, 0, 0.74, 0, 0.5, 0.235), pill(x, y, -0.1, 0.44, 0.1, 0.44, 0.18));
  const body = at(0, 0, 0, solid(0.8, bake(bodyAt, [-0.34, 0.2, -0.13], [0.34, 1.02, 0.13]), ...dot("#e0322c", 0, 0.7, 0.05), ...dot("#2f9e44", 0, 0.55, 0.05), ...dot("#f2b92e", 0, 0.41, 0.045)),
    // A red bow tie.
    solid(0.5, ...both((f) => [...both((s) => [part(new THREE.ConeGeometry(0.085, 0.15, 12), "#d8262a", [s * 0.085, 0.9, f * (THICK + 0.03)], [1, 1, 0.5], [0, 0, s * QUARTER], 0.2)]), egg("#a81a1e", [0, 0.9, f * (THICK + 0.045)], 0.042)])), head);
  const limb = (x: number, y: number, dx: number, dy: number, r: number) => { const f = (u: number, v: number) => pill(u, v, 0, 0, dx, dy, r), l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l; return at(x, y, 0, solid(0.8, bake(f, [Math.min(0, dx) - r - 0.05, Math.min(0, dy) - r - 0.05, -0.13], [Math.max(0, dx) + r + 0.05, r + 0.08 + Math.max(0, dy), 0.13]), ...ice(0.02, ...wave(7, (t, up): [number, number] => [dx * 0.86 + nx * (t - 0.5) * r * 1.55 + (dx / l) * up * 0.026, dy * 0.86 + ny * (t - 0.5) * r * 1.55 + (dy / l) * up * 0.026])))); };
  const arms = both((s) => [limb(s * 0.17, 0.79, s * 0.32, -0.04, 0.125)]), legs = both((s) => [limb(s * 0.12, 0.4, s * 0.06, -0.26, 0.14)]), g = new THREE.Group();
  body.add(...arms);
  g.add(body, ...legs);
  return { mesh: g, move: (clock, k) => {
    const w = clock * (k < 0 ? 5 : 15), s = Math.sin(w), much = k < 0 ? 0.4 : 1;
    body.position.y = Math.abs(Math.cos(w)) * 0.09 * much;
    body.rotation.set(0, s * 0.2 * much, s * 0.13 * much);
    legs.forEach((l, i) => { l.rotation.set(s * (i ? 0.3 : -0.3) * much, 0, (i ? 1 : -1) * Math.max(0, s * (i ? 1 : -1)) * 0.4 * much); l.scale.z = 0.88; l.position.y = 0.4 + body.position.y + Math.max(0, s * (i ? 1 : -1)) * 0.06 * much; });
    arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (0.35 + Math.sin(w + i * Math.PI) * 0.65 * much); });
    head.rotation.z = -s * 0.14 * much;
  } };
}
/** Tiny witch brooms that fly in a row, each with a red ribbon and a bristle tail. */
function broom(): Model {
  const straw = many(9, (i) => { const a = i * 0.698; return part(new THREE.ConeGeometry(0.075, 0.55, 5), i % 2 ? "#f0b850" : "#d99a34", [Math.cos(a) * 0.1, Math.sin(a) * 0.1, -0.58], 1, [QUARTER + Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22], 0.3); });
  const geo = flat(part(new THREE.CylinderGeometry(0.034, 0.042, 1.1, 8), "#8a4f2b", [0, 0, 0.28], 1, [QUARTER, 0, 0], 0.2), part(ball, "#8a4f2b", [0, 0, 0.83], 0.05), ...straw, part(new THREE.ConeGeometry(0.17, 0.4, 10), "#e5a63c", [0, 0, -0.55], 1, [QUARTER, 0, 0], 0.3), part(new THREE.TorusGeometry(0.095, 0.035, 7, 16), "#d8262a", [0, 0, -0.33], 1, [0, 0, 0], 0.2), ...both((s) => [part(ball, "#d8262a", [s * 0.1, 0.11, -0.33], [0.1, 0.055, 0.03], [0, 0, s * 0.5], 0.2)]));
  return swarm(9, 0.62, [{ geo, mat: paper(0.75), turn: (o, clock, i, busy) => { o.rotation.y = busy ? Math.PI + Math.sin(clock * 15 + i) * 0.55 : 0; o.rotation.z = Math.sin(clock * 6 + i) * 0.3; } }],
    (i, k, clock) => (k < 0 ? cloud(i, clock, 1.25) : [Math.sin(clock * 7 + i * 0.8) * 0.18, (i / 8 - 0.5) * 2, 0.1]));
}
function owl(): Model {
  const g = new THREE.Group(), body = solid(0.8, sculpt((p) => {
    let d = melt(eggAt(p, 0, 0.5, 0, 0.4, 0.42, 0.37), eggAt(p, 0, 0.98, 0.02, 0.38, 0.34, 0.34), 0.12);
    d = fuse(p, chain([0, 1.28, 0, 0.09], [0.06, 1.45, -0.04, 0.06], [0.15, 1.5, -0.04, 0.02]), 0.05, d);
    d = fuse(p, chain([0, 0.35, -0.3, 0.17], [0, 0.18, -0.56, 0.08]), 0.08, d);
    return d + 0.008 * Math.sin(p[0] * 22) * Math.sin(p[1] * 24) * (p[1] < 0.75 ? 1 : 0);
  }, [-0.5, 0, -0.7], [0.5, 1.6, 0.5], 0.05, (p) => (p[2] > 0.1 && Math.hypot((Math.abs(p[0]) - 0.13) / 0.2, (p[1] - 0.98) / 0.22) < 1 ? "#ffffff" : p[1] > 0.78 ? "#dfe3f2" : "#f6f7ff"), 0.45), ...both((s) => [egg("#d9ab6a", [s * 0.145, 1.02, 0.3], [0.125, 0.14, 0.05], [0, s * 0.35, 0], 0), ...cute(s * 0.145, 1.02, 0.325, 0.12), ...many(3, (i) => egg("#f08a1c", [s * 0.13 + (i - 1) * 0.07, 0.07, 0.18], [0.045, 0.06, 0.1]))]), taper("#f59a1e", [[0, 0.94, 0.33, 0.065], [0, 0.9, 0.42, 0.05], [0, 0.83, 0.42, 0.008]]), ...[scarf(0.74, 0.33, 0.085, 0.42)].map((x) => { const c = x.getAttribute("color"); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getY(i) * 0.4 + 0.02, c.getX(i) * 0.75, c.getZ(i) * 0.6 + 0.03); return x; }));
  const w = wings(0.32, 0.62, 0, "#eef0fb", 1);
  g.add(body, ...w);
  return { mesh: g, move: (clock) => { const s = Math.sin(clock * 11); turnAll(w, (e) => [0.1, 0, e * (s * 0.65 + 0.1)]); body.position.y = -s * 0.05; } };
}
function robot(): Model {
  const RED = "#d8302c", GREY = "#5d5560", g = new THREE.Group(), head = at(0, 1.0, 0, solid(0.35, part(soft(0.62, 0.46, 0.5, 0.1, 3), RED, [0, 0.26, 0], 1, [0, 0, 0], 0.25), part(tube, GREY, [0, 0.54, 0], [0.09, 0.07, 0.09]), part(tube, GREY, [0, 0.62, 0], [0.025, 0.12, 0.025]), egg("#ff4b3e", [0, 0.74, 0], 0.095), ...both((s) => [part(tube, GOLD, [s * 0.33, 0.28, 0], [0.09, 0.06, 0.09], [0, 0, QUARTER])]), part(new THREE.TorusGeometry(0.115, 0.03, 8, 24), "#a81e20", [-0.15, 0.31, 0.25]), egg("#3a1a1c", [0.15, 0.31, 0.24], [0.1, 0.1, 0.03], [0, 0, 0], 0), cable("#ffd9b0", 0.014, false, [0.08, 0.29, 0.275], [0.15, 0.34, 0.28], [0.22, 0.29, 0.275]), cable("#4a1012", 0.016, false, [-0.09, 0.14, 0.255], [0, 0.1, 0.26], [0.09, 0.14, 0.255])), bright(egg("#ffd84a", [-0.15, 0.31, 0.25], [0.1, 0.1, 0.05], [0, 0, 0], 0), egg("#ffffff", [-0.18, 0.345, 0.29], [0.035, 0.035, 0.012], [0, 0, 0], 0)));
  const key = at(0, 0.72, -0.24, solid(0.3, part(tube, GOLD, [0, 0, -0.08], [0.03, 0.2, 0.03], [QUARTER, 0, 0]), ...both((s) => [part(new THREE.TorusGeometry(0.09, 0.03, 8, 18), GOLD, [s * 0.1, 0, -0.2])])));
  const body = at(0, 0, 0, solid(0.35, part(soft(0.56, 0.5, 0.42, 0.09, 3), RED, [0, 0.7, 0], 1, [0, 0, 0], 0.3), part(tube, GREY, [0, 0.98, 0], [0.1, 0.08, 0.1]), part(soft(0.36, 0.17, 0.04, 0.03), "#e3c088", [0, 0.76, 0.21]), part(tube, "#2f7fd8", [-0.09, 0.76, 0.235], [0.03, 0.02, 0.03], [QUARTER, 0, 0]), part(tube, "#d8302c", [0.03, 0.76, 0.235], [0.03, 0.02, 0.03], [QUARTER, 0, 0]), part(tube, "#2f9e44", [0.12, 0.76, 0.235], [0.03, 0.02, 0.03], [QUARTER, 0, 0]), ...both((s) => [egg("#a81e20", [s * 0.21, 0.52, 0.2], 0.022), egg("#a81e20", [s * 0.21, 0.9, 0.2], 0.022)])), head, key);
  const arms = both((s) => [at(s * 0.34, 0.86, 0, solid(0.35, egg(GREY, [0, 0, 0], 0.09), ...many(3, (i) => part(new THREE.TorusGeometry(0.055, 0.03, 7, 14), GREY, [s * (0.05 + i * 0.02), -0.09 - i * 0.07, 0], 1, [QUARTER, 0, 0])), egg(RED, [s * 0.1, -0.38, 0.02], [0.145, 0.15, 0.15]), ...many(3, (i) => egg("#c42824", [s * 0.1 + (i - 1) * 0.085, -0.44, 0.13], [0.05, 0.07, 0.06]))))]);
  const legs = both((s) => [at(s * 0.16, 0.46, 0, solid(0.35, ...many(3, (i) => part(new THREE.TorusGeometry(0.065, 0.032, 7, 14), GREY, [0, -0.04 - i * 0.065, 0], 1, [QUARTER, 0, 0])), part(soft(0.25, 0.2, 0.36, 0.08, 3), RED, [0, -0.34, 0.05], 1, [0, 0, 0], 0.35), part(soft(0.27, 0.05, 0.38, 0.02), "#a81e20", [0, -0.44, 0.05])))]);
  body.add(...arms);
  g.add(body, ...legs);
  return { mesh: g, move: (clock, k) => { const s = Math.sin(clock * 9); legs.forEach((l, i) => (l.rotation.x = s * (i ? 0.6 : -0.6))); key.rotation.z = clock * 6; head.rotation.set(0, Math.round(Math.sin(clock * 2)) * 0.25, 0); body.rotation.z = s * 0.06; turnAll(arms, (e) => (k < 0 ? [-s * e * 0.7, 0, e * 0.15] : [-1.7 + Math.sin(clock * 24 + e) * 0.5, 0, e * 0.1])); } };
}
function ghost(): Model {
  const g = new THREE.Group(), BLUE = "#a9ddff", body = glassy(0.9, "#2f8fe0", sculpt((p) => fuse(p, chain([0, 1.0, 0, 0.4], [0, 0.62, 0, 0.42], [0.05, 0.3, -0.05, 0.3], [0.2, 0.04, -0.12, 0.13], [0.42, -0.02, -0.14, 0.03]), 0.12), [-0.55, -0.15, -0.55], [0.6, 1.5, 0.55], 0.055, (p) => (p[1] < 0.35 ? "#7cc8ff" : BLUE), 0.3)), arms = both((s) => [at(s * 0.36, 0.76, 0.08, glassy(0.92, "#2f8fe0", ...bone(BLUE, [0, 0, 0, 0.13], [s * 0.2, -0.06, 0.14, 0.12], [s * 0.26, 0.02, 0.28, 0.095])))]);
  const links = many(15, (i, k) => part(new THREE.TorusGeometry(0.062, 0.022, 7, 14), i % 2 ? "#fffaf2" : "#dc2b2e", [-0.6 + k * 1.2, 0.76 - Math.sin(k * Math.PI) * 0.34, 0.3 + Math.sin(k * Math.PI) * 0.16], [1.35, 1, 1], [i % 2 ? 1.3 : 0.1, 0, (k - 0.5) * 1.2], 0.1));
  const deco = solid(0.5, ...links, ...both((s) => [taper(s < 0 ? "#fffaf2" : "#dc2b2e", [[s * 0.62, 0.76, 0.3, 0.035], [s * 0.64, 0.5, 0.32, 0.035], [s * 0.56, 0.42, 0.33, 0.035], [s * 0.49, 0.5, 0.33, 0.03]], 5, 0.05), ...cute(s * 0.145, 1.06, 0.37, 0.1)]), ...smile(0.89, 0.4, 0.085), ...hat(0, 1.27, 0, 0.36));
  g.add(body, deco, ...arms);
  return { mesh: g, move: (clock, k) => { g.children[0].rotation.y = Math.sin(clock * 2) * 0.2; deco.rotation.z = Math.sin(clock * 3) * 0.05; turnAll(arms, (s) => [k < 0 ? Math.sin(clock * 3 + s) * 0.3 : -0.9 + Math.sin(clock * 14) * 0.4, 0, s * 0.2]); } };
}
/** A cloud of small fairies with a wand each. */
function fairy(): Model {
  const SKIN = "#f8cba4", HAIR = "#7a3fc4", eye = both((s) => [dab("#1c1014", [s * 0.085, 0.98, 0.215], [0.035, 0.05, 0.02], [0, 0, 0], 0), dab("#f2917c", [s * 0.15, 0.91, 0.19], [0.035, 0.022, 0.015], [0, 0, 0], 0)]);
  const geo = flat(dab(SKIN, [0, 0.96, 0], [0.24, 0.225, 0.22]), dab(HAIR, [0, 1.03, -0.06], [0.265, 0.235, 0.235]), dab(HAIR, [0, 1.3, -0.05], [0.12, 0.12, 0.12]), dab("#ffd84a", [0, 1.19, 0.02], [0.13, 0.03, 0.13], [0.2, 0, 0], 0), ...eye, ...many(7, (i) => { const a = i * 0.898; return part(ball, i % 2 ? "#b273ec" : "#8d47cf", [Math.sin(a) * 0.15, 0.46, Math.cos(a) * 0.15], [0.1, 0.2, 0.05], [-0.4, a, 0], 0.2); }), dab("#a45fe0", [0, 0.65, 0], [0.13, 0.17, 0.11]), ...both((s) => [rod(SKIN, [s * 0.07, 0.36, 0], [s * 0.08, 0.1, -0.06], 0.04)]), rod(SKIN, [0.11, 0.72, 0.02], [0.32, 0.8, 0.14], 0.035), rod(SKIN, [-0.11, 0.72, 0.02], [-0.28, 0.6, 0.08], 0.035), rod("#8d8fb0", [0.32, 0.7, 0.15], [0.38, 1.05, 0.17], 0.035), part(fiveStar(0.12, 0.05), "#ffe05a", [0.39, 1.13, 0.17], 1, [0, 0, -0.2], 0.1));
  const sail = (s: number) => flat(part(ball, "#e6d8ff", [s * 0.3, 0.2, 0], [0.32, 0.17, 0.012], [0, 0, s * 0.6], 0), part(ball, "#c9b4ff", [s * 0.22, -0.1, 0], [0.22, 0.12, 0.012], [0, 0, -s * 0.5], 0));
  const flap = (s: number): Bit["turn"] => (o, clock, i) => { o.position.set(0, 0.68, -0.1); o.rotation.y = s * (0.25 + Math.sin(clock * 32 + i * 2) * 0.55); };
  const pane = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, transparent: true, opacity: 0.72, emissive: "#8a6bff", emissiveIntensity: 0.5, side: THREE.DoubleSide });
  return swarm(7, 0.62, [{ geo, mat: paper(0.7) }, { geo: sail(1), mat: pane(), turn: flap(1) }, { geo: sail(-1), mat: pane(), turn: flap(-1) }], (i, k, clock) => { const [x, y, z] = cloud(i, clock * (k < 0 ? 1 : 2.4), k < 0 ? 1.2 : 0.6); return [x, y - 0.3, k < 0 ? z : 0.1 + Math.abs(z) * -0.4]; });
}
function gnome(): Model {
  const RED = "#c9201f", g = new THREE.Group(), tufts = many(7, (i) => { const x = (i - 3) * 0.085; return chain([x, 0.86, 0.22, 0.1], [x * 1.05, 0.62, 0.32 - Math.abs(x) * 0.3, 0.085], [x * 0.55, 0.36 + Math.abs(x) * 0.6, 0.33, 0.02]); }).flat();
  const top = at(0, 0, 0, solid(0.8, sculpt((p) => { const a = Math.atan2(p[0], p[2]); return melt(eggAt(p, 0, 0.62, 0, 0.35, 0.38, 0.29), Math.max(eggAt(p, 0, 0.24, 0, 0.46, 0.34, 0.38), 0.17 - p[1]), 0.12) + Math.sin(a * 9) * 0.012 * Math.max(0, 0.5 - p[1]) * 3; }, [-0.6, 0.1, -0.5], [0.6, 1.1, 0.5], 0.05, () => RED), part(new THREE.CylinderGeometry(0.37, 0.39, 0.09, 26), "#4e2c1a", [0, 0.44, 0], [1, 1, 0.86]), part(soft(0.18, 0.15, 0.05, 0.02), GOLD, [0, 0.44, 0.33]), part(soft(0.1, 0.07, 0.06, 0.01), "#4e2c1a", [0, 0.44, 0.335]),
    sculpt((p) => fuse(p, tufts, 0.045) + 0.008 * Math.sin(p[0] * 45), [-0.4, 0.28, 0.02], [0.4, 1.02, 0.48], 0.038, () => "#ffffff", 0.45), egg("#f2b08a", [0, 0.92, 0.36], [0.095, 0.085, 0.085])));
  const cap = at(0, 0.9, 0, solid(0.75, sculpt((p) => { const r = 0.46 * (1 - Math.max(0, p[1]) / 1.25) ** 0.8 || 0, bent = p[0] - Math.max(0, p[1] - 0.6) ** 2 * 0.2; return Math.max((Math.hypot(bent, p[2] * 1.12) - r) * 0.85, -0.02 - p[1] - 0.12 * Math.cos(Math.atan2(p[0], -p[2])), p[1] - 1.22) + Math.sin(p[1] * 14 + p[0] * 3) * 0.008; }, [-0.6, -0.2, -0.55], [0.6, 1.3, 0.55], 0.05, () => "#d92523", 0.4)));
  const staff = at(0.42, 0.7, 0.12, solid(0.8, ...bone(RED, [-0.12, 0.02, -0.12, 0.13], [0.0, -0.12, 0.02, 0.12]), egg("#f2b08a", [0.03, -0.16, 0.08], 0.085), taper("#7a4a2a", [[0.0, -0.68, 0.08, 0.04], [0.04, -0.1, 0.1, 0.042], [0.03, 0.4, 0.1, 0.05], [0.04, 0.52, 0.1, 0.09]], 5, 0.12)), bright(part(new THREE.OctahedronGeometry(0.15), "#5cd2ff", [0.04, 0.72, 0.1], [0.85, 1.4, 0.85], [0, 0.4, 0], -0.7))), left = at(-0.34, 0.74, 0, solid(0.8, ...bone(RED, [0, 0, 0, 0.12], [-0.1, -0.2, 0.05, 0.12]), egg("#f2b08a", [-0.12, -0.32, 0.08], 0.085)));
  const boots = both((s) => [at(s * 0.17, 0.2, 0, solid(0.7, egg("#5a3320", [0, -0.09, 0.08], [0.16, 0.12, 0.23]), part(tube, "#5a3320", [0, 0, 0], [0.12, 0.18, 0.12])))]);
  top.add(cap, staff, left);
  g.add(top, ...boots);
  return { mesh: g, move: (clock, k) => { const s = Math.sin(clock * 7); staff.rotation.set(k < 0 ? 0 : -0.7 + Math.sin(clock * 20) * 0.25, 0, 0); left.rotation.set(k < 0 ? s * 0.2 : -1.8, 0, -0.1); cap.rotation.z = Math.sin(clock * 2.3) * 0.05; top.position.y = Math.abs(s) * 0.03; boots.forEach((b, i) => (b.position.y = 0.2 + Math.max(0, s * (i ? 1 : -1)) * 0.07)); } };
}
function dragon(): Model {
  const GREEN = "#4cae3a", BELLY = "#f0d692", HORN = "#c98d4a", g = new THREE.Group();
  const body = solid(0.6, sculpt((p) => { let d = melt(eggAt(p, 0, 0.52, 0, 0.36, 0.4, 0.33), eggAt(p, 0, 0.86, 0.02, 0.2, 0.24, 0.2), 0.14); d = fuse(p, chain([0, 0.32, -0.25, 0.2], [0.12, 0.17, -0.55, 0.14], [0.34, 0.24, -0.72, 0.09], [0.46, 0.44, -0.7, 0.03]), 0.1, d); return p[2] > 0.1 && Math.abs(p[0]) < 0.22 ? d + 0.009 * Math.max(0, Math.sin(p[1] * 42)) : d; }, [-0.5, 0, -0.9], [0.62, 1.15, 0.45], 0.05, (p) => (p[2] > 0.12 && Math.abs(p[0]) < 0.21 && p[1] < 0.95 ? BELLY : GREEN)), part(woolly(new THREE.TorusGeometry(0.22, 0.085, 10, 28), 0.012, 14), "#cf2328", [0, 0.92, 0.03], 1, [QUARTER + 0.12, 0, 0]), part(soft(0.17, 0.36, 0.06, 0.03), "#cf2328", [0.16, 0.7, 0.33], 1, [-0.15, 0, -0.08]), ...many(5, (i) => part(cone, "#2f8427", [0, 0.86 - i * 0.14, -0.2 - i * 0.07 - Math.sin(i * 0.7) * 0.07], [0.05, 0.16, 0.08], [-1.0, 0, 0])));
  const mouthY = 0.13, head = at(0, 1.02, 0.04, solid(0.6, sculpt((p) => { const q: P = [Math.abs(p[0]), p[1], p[2]]; let d = melt(eggAt(p, 0, 0.27, 0, 0.29, 0.27, 0.26), eggAt(p, 0, 0.19, 0.3, 0.2, 0.15, 0.2), 0.12); d = melt(d, eggAt(q, 0.08, 0.29, 0.43, 0.06, 0.05, 0.06), 0.04); d = melt(d, eggAt(p, 0, 0.03, 0.24, 0.17, 0.08, 0.19), 0.06); d = fuse(q, chain([0.24, 0.22, -0.08, 0.08], [0.42, 0.26, -0.18, 0.02]), 0.05, d); return Math.max(d, -Math.max(Math.abs(p[1] - mouthY + 0.03) - 0.055 * Math.min(1, Math.max(0, p[2]) * 4), 0.1 - p[2])); }, [-0.5, -0.12, -0.35], [0.5, 0.62, 0.58], 0.036, (p) => (p[2] > 0.14 && Math.abs(p[1] - mouthY + 0.03) < 0.05 && Math.hypot(p[0] / 0.19, (p[2] - 0.24) / 0.24) < 0.98 ? "#b8292c" : p[1] < 0.07 ? BELLY : GREEN)), ...both((s) => [...cute(s * 0.16, 0.36, 0.2, 0.09), taper(HORN, [[s * 0.13, 0.48, -0.05, 0.075], [s * 0.2, 0.64, -0.14, 0.055], [s * 0.21, 0.78, -0.12, 0.01]], 4, 0.14), part(cone, "#fffdf2", [s * 0.09, 0.13, 0.43], [0.022, 0.06, 0.022], [Math.PI, 0, 0], 0)])));
  const fire = at(0, 1.13, 0.6, flame(0, 0, 0, 0.17, 1.15)), web = new THREE.Shape(([[0, 0], [0.2, 0.42], [0.72, 0.62], [0.68, 0.24], [0.52, 0.2], [0.48, -0.06], [0.3, 0.02], [0.2, -0.16]] as const).map(([x, y]) => new THREE.Vector2(x, y)));
  fire.rotation.x = QUARTER;
  const sail = both((s) => [at(s * 0.16, 0.76, -0.24, (() => { const m = solid(0.6, part(new THREE.ExtrudeGeometry(web, { depth: 0.015, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), "#e2c678", [0, 0, 0], [s, 1, 1], [0, 0, 0], 0.2), ...bone(GREEN, [0, 0, 0, 0.05], [s * 0.2, 0.42, 0, 0.04], [s * 0.72, 0.62, 0, 0.02]), ...bone(GREEN, [s * 0.2, 0.42, 0, 0.03], [s * 0.52, 0.2, 0, 0.015]), ...bone(GREEN, [s * 0.2, 0.42, 0, 0.03], [s * 0.3, 0.02, 0, 0.015])); m.material.side = THREE.DoubleSide; return m; })())]);
  const arms = both((s) => [at(s * 0.3, 0.74, 0.1, solid(0.6, ...bone(GREEN, [0, 0, 0, 0.09], [s * 0.1, -0.13, 0.1, 0.075], [s * 0.08, -0.12, 0.23, 0.085])))]), legs = both((s) => [at(s * 0.24, 0.3, 0.04, solid(0.6, egg(GREEN, [0, 0, 0], [0.17, 0.2, 0.2]), egg(GREEN, [s * 0.02, -0.2, 0.09], [0.14, 0.1, 0.19]), ...many(3, (i) => egg("#fbe9bd", [s * 0.02 + (i - 1) * 0.085, -0.23, 0.26], [0.04, 0.045, 0.055]))))]);
  g.add(body, head, fire, ...sail, ...arms, ...legs);
  return { mesh: g, move: (clock, k) => { const s = Math.sin(clock * 10); turnAll(sail, (e) => [0, e * (0.25 + s * 0.45), 0]); fire.visible = k >= 0; fire.scale.set(1, 1.6 + Math.sin(clock * 31) * 0.3, 1); head.rotation.x = k < 0 ? Math.sin(clock * 2) * 0.08 : 0.05; legs.forEach((l, i) => (l.rotation.x = s * (i ? 0.25 : -0.25))); turnAll(arms, (e) => [s * 0.2 * e, 0, 0]); } };
}
function yeti(): Model {
  const FUR = "#f7f8ff", BLUE = "#4f9be6", g = new THREE.Group(), shag = (p: P) => { const a = Math.atan2(p[0], p[2]); return 0.028 * Math.sin(a * 11 + Math.sin(p[1] * 9) * 1.3) * Math.sin(p[1] * 13 + a * 2); }, tips = both((s) => [...chain([s * 0.3, 0.75, 0.2, 0.13], [s * 0.42, 0.45, 0.28, 0.02]), ...chain([s * 0.45, 0.8, 0, 0.13], [s * 0.6, 0.5, 0, 0.02]), ...chain([s * 0.15, 0.55, 0.32, 0.13], [s * 0.18, 0.28, 0.4, 0.02]), ...chain([s * 0.35, 1.5, 0.05, 0.13], [s * 0.56, 1.28, 0.08, 0.02]), ...chain([s * 0.25, 1.12, 0.3, 0.12], [s * 0.3, 0.88, 0.42, 0.02])]);
  const body = solid(0.9, sculpt((p) => fuse(p, tips, 0.08, melt(eggAt(p, 0, 0.8, 0, 0.5, 0.52, 0.42), eggAt(p, 0, 1.42, 0.02, 0.42, 0.38, 0.38), 0.18)) + shag(p), [-0.75, 0.15, -0.55], [0.75, 1.95, 0.58], 0.055, () => FUR, 0.6), egg(BLUE, [0, 1.42, 0.28], [0.3, 0.26, 0.17], [0, 0, 0], 0.15), ...both((s) => [...cute(s * 0.11, 1.5, 0.43, 0.065), egg("#3d86d2", [s * 0.035, 1.42, 0.45], [0.015, 0.02, 0.01], [0, 0, 0], 0), taper("#c08a4e", [[s * 0.28, 1.68, 0.02, 0.09], [s * 0.42, 1.78, 0.02, 0.07], [s * 0.44, 1.95, 0.04, 0.012]], 4, 0.12), part(cone, "#ffffff", [s * 0.07, 1.355, 0.455], [0.02, 0.05, 0.015], [Math.PI, 0, 0], 0)]), ...smile(1.32, 0.43, 0.12), ...many(3, (i) => { const x = (i - 1) * 0.1; return taper(FUR, [[x, 1.68, 0.36, 0.09], [x * 1.3, 1.62, 0.45, 0.06], [x * 1.5, 1.55, 0.46, 0.01]]); }));
  const arms = both((s) => [at(s * 0.46, 1.08, 0.02, solid(0.9, sculpt((p) => fuse(p, [...chain([0, 0, 0, 0.2], [s * 0.12, -0.36, 0.06, 0.2]), ...chain([s * 0.08, -0.3, 0.1, 0.12], [s * 0.12, -0.58, 0.18, 0.02]), ...chain([s * 0.2, -0.28, 0, 0.12], [s * 0.3, -0.54, 0, 0.02])], 0.07) + shag(p) * 0.7, [-0.5, -0.65, -0.3], [0.5, 0.28, 0.35], 0.055, () => FUR, 0.6), egg(BLUE, [s * 0.13, -0.58, 0.09], [0.16, 0.17, 0.15]), ...many(3, (i) => egg("#6fb2f2", [s * 0.13 + (i - 1) * 0.1, -0.7, 0.15], [0.06, 0.09, 0.07])), egg("#6fb2f2", [s * -0.02, -0.56, 0.2], [0.05, 0.08, 0.06])))]);
  const legs = both((s) => [at(s * 0.24, 0.36, 0, solid(0.9, sculpt((p) => fuse(p, chain([0, 0, 0, 0.21], [0, -0.16, 0, 0.2]), 0.05) + shag(p) * 0.7, [-0.3, -0.42, -0.3], [0.3, 0.3, 0.3], 0.055, () => FUR, 0.6), egg(BLUE, [0, -0.28, 0.09], [0.19, 0.1, 0.24]), ...many(3, (i) => egg("#6fb2f2", [(i - 1) * 0.12, -0.28, 0.3], [0.065, 0.07, 0.08]))))]);
  const top = at(0, 0, 0, body, ...arms);
  g.add(top, ...legs);
  return { mesh: g, move: (clock, k) => { const s = Math.sin(clock * 8), hit = k < 0 ? 0 : Math.abs(Math.sin(k * Math.PI * 2)); legs.forEach((l, i) => (l.rotation.x = k < 0 ? s * (i ? 0.5 : -0.5) : 0)); turnAll(arms, (e) => (k < 0 ? [-s * e * 0.6, 0, e * 0.25] : [-2.9 + hit * 2, 0, e * 0.2])); top.rotation.set(hit * 0.25, 0, k < 0 ? s * 0.07 : 0); } };
}
export const MODELS: Record<Id, () => Model> = { flyer: scissors, ginger, broom, owl, robot, ghost, fairy, gnome, dragon, yeti };

/** How each one works. Fliers go up to the paper, the others stay on the ground. `path` is where it is while it tears, from -1 to 1 around its place. `hits` are places it breaks at once: when, where, and how big. */
type Way = { flies?: boolean; scale: number; out: number; wide: number; reach: number; trail?: string; path: (k: number) => [number, number]; hits?: [when: number, x: number, y: number, wide: number][] };
const star = many(6, (i): [number, number] => { const a = QUARTER + (i * 4 * Math.PI) / 5; return [Math.cos(a), Math.sin(a)]; });
const along = (line: [number, number][], k: number): [number, number] => { const f = Math.min(0.9999, k) * (line.length - 1), i = Math.floor(f), t = f - i; return [line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]; };
export const WAYS: Record<Id, Way> = {
  flyer: { flies: true, scale: 1, out: 0.5, wide: 0, reach: 1.6, trail: "#ffd86a", path: () => [0, 0], hits: BITES.map(([x, y], i) => [0.04 + i * 0.06, x, y, 0.6]) },
  ginger: { flies: true, scale: 1, out: 0.45, wide: 0.9, reach: 2.6, path: (k) => [Math.sin(k * 9) * 0.28, k * 2 - 1] },
  broom: { flies: true, scale: 1, out: 0.6, wide: 2.2, reach: 1.6, trail: "#ffe9a0", path: (k) => [k * 2 - 1, Math.sin(k * 9) * 0.1] },
  owl: { flies: true, scale: 1, out: 0.9, wide: 1, reach: 3, path: (k) => [k * 2 - 1, (k * 2 - 1) ** 2 * 1.5 - 0.8] },
  robot: { scale: 1.1, out: 0.8, wide: 1.5, reach: 2.6, path: (k) => [k * 2 - 1, Math.sign(Math.sin(k * 25)) * 0.12] },
  ghost: { flies: true, scale: 1.05, out: 0.4, wide: 0.9, reach: 2.7, trail: "#8fd8ff", path: (k) => [Math.cos(k * 12) * k, Math.sin(k * 12) * k] },
  fairy: { flies: true, scale: 0.95, out: 0.8, wide: 0.5, reach: 1.9, trail: "#e9a8ff", path: (k) => along(star, k) },
  gnome: { scale: 1.05, out: 3.2, wide: 0, reach: 2.4, path: () => [0, 0], hits: [[0.1, -0.8, 0.9, 1.6], [0.3, -0.3, 0.25, 1.7], [0.5, 0.25, 0.5, 1.6], [0.7, 0.4, -0.3, 1.8], [0.9, 0.95, -0.9, 1.5]] },
  dragon: { flies: true, scale: 1.05, out: 1.9, wide: 0, reach: 1.4, path: (k) => [Math.sin(k * 6) * 0.3, 0], hits: [[0.15, 0, 0, 1.8], [0.4, 0.15, 0.3, 2.3], [0.65, -0.25, 0.2, 2], [0.9, 0, 0.95, 1.6]] },
  yeti: { scale: 1.25, out: 1.2, wide: 0, reach: 1.6, path: () => [0, 0], hits: [[0.25, -0.75, 0, 3], [0.75, 0.75, 0.1, 3]] },
};
const facing = (wall: THREE.Object3D) => new THREE.Vector3(0, 0, 1).applyQuaternion(wall.getWorldQuaternion(new THREE.Quaternion()));
export type Cut = [number, number, number, number, number];
/** One magic helper: it comes, tears its own pattern into the paper, and looks for a new place. */
export class MagicWorker {
  mesh: THREE.Group;
  way: Way;
  /** True in the frame when it starts to work, for its sound. */
  began = false;
  working = false;
  private model: Model;
  private time = Math.random() * 1.5;
  private x = 0.5;
  private y = 0.5;
  private flip = 1;
  private last: [number, number] = [0, 0];
  private turn: number;
  constructor(id: Id, public i: number) {
    this.model = MODELS[id]();
    this.mesh = this.model.mesh;
    this.way = WAYS[id];
    this.turn = HELPERS.find((h) => h.id === id)!.turn;
    this.mesh.position.y = this.way.flies ? 4 : 0;
  }
  /** `size` is the height of the wall in metres. Cuts come back in wall places, with their width in metres. */
  step(dt: number, size: number, wall: THREE.Object3D, busy: boolean, clock: number): Cut[] {
    const m = this.mesh, w = this.way, scale = w.scale * Math.min(1.35, Math.max(0.42, size * 0.14)), ru = Math.min(0.4, w.reach / size), away = facing(wall), FROM = 0.32, TO = 0.88, before = (this.time / this.turn - FROM) / (TO - FROM);
    this.time = busy ? this.time + dt : 0;
    if (this.time >= this.turn) {
      this.time = 0;
      this.flip = Math.random() < 0.5 ? -1 : 1;
      this.x = ru + 0.04 + Math.random() * (0.92 - 2 * ru);
      this.y = w.flies ? ru + 0.04 + Math.random() * (0.92 - 2 * ru) : Math.min(0.5, 1.1 / size + ru * (w.wide ? 0.1 : 1));
    }
    const k = Math.min(1, (this.time / this.turn - FROM) / (TO - FROM)), on = busy && k >= 0 && k < 1, place = (q: number): [number, number] => { const [a, b] = w.path(Math.min(1, Math.max(0, q))); return [this.x + a * ru * this.flip, this.y + b * ru]; };
    this.began = on && !this.working;
    this.working = on;
    const [px, py] = place(k), spot = wall.localToWorld(new THREE.Vector3(px - 0.5, py - 0.5, 0)).addScaledVector(away, (busy ? w.out : 2.6 + this.i * 0.8) * scale);
    // Its middle is on the paper, not its feet.
    spot.y = w.flies ? Math.max(0.15, (busy ? spot.y : 1.6) - 0.65 * scale + Math.sin(clock * 3 + this.i * 2) * 0.12) : 0;
    const gap = spot.sub(m.position), far = gap.length();
    m.position.addScaledVector(gap, on ? 1 - Math.exp(-dt * 18) : Math.min(1, (dt * 11) / (far + 0.5)));
    if (!w.flies) m.position.y = !on && far > 0.4 ? Math.abs(Math.sin(clock * 9 + this.i)) * 0.12 : 0;
    // It looks where it goes when that is far away, else at the paper, and at you while it waits.
    const to = far > 1.5 && !on ? Math.atan2(gap.x, gap.z) : busy ? Math.atan2(-away.x, -away.z) + (w.flies ? Math.sin(clock * 2) * 0.25 : 0) : Math.atan2(away.x, away.z);
    m.rotation.y += Math.atan2(Math.sin(to - m.rotation.y), Math.cos(to - m.rotation.y)) * (1 - Math.exp(-dt * 12));
    m.rotation.z = w.flies ? Math.sin(clock * 2.6 + this.i) * 0.08 : 0;
    m.scale.setScalar(scale);
    this.model.move(clock + this.i * 1.7, on ? k : -1, this.flip);
    if (!on && !(before >= 0 && before < 1)) return void (this.last = [px, py]), [];
    if (w.hits) return w.hits.filter(([when]) => before < when && k >= when).map(([, a, b, wide]) => { const x = this.x + a * ru * this.flip, y = this.y + b * ru; return [x, y, x, y, wide]; });
    if (!on) return [];
    const from = before < 0 ? place(0) : this.last;
    this.last = [px, py];
    return [[...from, px, py, w.wide]];
  }
}
