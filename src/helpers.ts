import * as THREE from "three";
import { type Bone, type P, cone as capsule, melt, skin } from "./hand";
import { kitten } from "./creatures";
import { HELPERS } from "./rules";
import { stored } from "./baked";
import { MODELS, MagicWorker } from "./magic";
import { ball, cone, join, painted, part, scarf, snowman, soft, turned, twig, woolly } from "./world";

const turnOf = (id: string) => HELPERS.find((h) => h.id === id)!.turn, ELF_TURN = turnOf("elf");

const SKIN = "#f6b48a", GOLD = "#edb23c", WHITE = "#fffaf2", SHOE = "#5a3320", HAIR = ["#c25a1c", "#8a4a22", "#e0a13a", "#5a3018"], SUITS = [["#3f8a2f", "#d02c26"], ["#d8342a", "#2f9a5a"], ["#2f7fc4", "#f0b63c"], ["#8450ae", "#2f9a5a"]];
export const limb = (name: string, x: number, y: number, z: number, g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, painted(0.75)); m.name = name; m.position.set(x, y, z); m.castShadow = true; return m; };
/** Shapes that take a while to build are made once. */
const kept = new Map<string, THREE.BufferGeometry>();
export const once = (name: string, make: () => THREE.BufferGeometry) => { let g = kept.get(name); if (!g) kept.set(name, (g = make())); return g; };
export const bones = (...line: [number, number, number, number][]): Bone[] => line.slice(1).map((b, i) => ({ a: line[i].slice(0, 3) as P, b: b.slice(0, 3) as P, ra: line[i][3], rb: b[3] }));
export const blend = (p: P, list: Bone[], k: number) => list.reduce((d, b) => melt(d, capsule(p, b), k), 9);
/** Distance to an egg, close enough for modelling. */
export const egg = (p: P, c: P, r: P) => { const k = Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]); return (k - 1) * Math.min(...r); };
export const rgb = (c: string): P => new THREE.Color(c).toArray() as P;
export const mix = (a: P, b: P, t: number): P => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
/** A round cloth edge cut into points: the collar and the hem of the jacket. */
function petals(top: [number, number], low: [number, number], points: number, drop: number) {
  const g = new THREE.CylinderGeometry(1, 1, 1, points * 6, 5, true), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i), a = Math.atan2(p.getX(i), p.getZ(i)), tip = Math.abs((((a / 6.2832) * points + 9) % 1) * 2 - 1), r = top[0] + (low[0] - top[0]) * Math.sin(t * 1.5708) + Math.sin(a * points) * 0.006 * t;
    p.setXYZ(i, Math.sin(a) * r, top[1] + (low[1] - top[1]) * t - drop * t * t * tip, Math.cos(a) * r);
  }
  g.computeVertexNormals();
  return g;
}
const both = (g: THREE.BufferGeometry, outside: string, inside: string, at: P = [0, 0, 0], scale: P | number = 1) => {
  const back = part(g, inside, at, scale), p = back.getAttribute("position"), n = back.getAttribute("normal"), c = back.getAttribute("color");
  for (const v of [p, n, c]) for (let i = 0; i < v.count; i += 3) { const x = v.getX(i), y = v.getY(i), z = v.getZ(i); v.setXYZ(i, v.getX(i + 1), v.getY(i + 1), v.getZ(i + 1)); v.setXYZ(i + 1, x, y, z); }
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return [part(g, outside, at, scale, [0, 0, 0], 0.2), back];
};
const FINE = 0.0185;
/** Where the hat sits: high on the forehead and low in the neck. */
const rim = (z: number) => 1.185 - z * 0.24;
const head = () => once("head", () => {
  const ears = [-1, 1].map((s) => ({ s, line: bones([s * 0.17, 1.0, 0.02, 0.055], [s * 0.265, 1.035, 0.03, 0.058], [s * 0.395, 1.12, 0.05, 0.014]) }));
  // Ears are flat, so depth counts more than height there.
  const ear = (p: P, e: (typeof ears)[0]) => blend([p[0], p[1], 0.03 + (p[2] - 0.03) * 2.1], e.line, 0.02) * 0.6;
  const field = (p: P) => {
    let d = melt(egg(p, [0, 1.055, 0], [0.213, 0.19, 0.188]), egg(p, [0, 0.95, -0.02], [0.182, 0.118, 0.158]), 0.05);
    for (const s of [-1, 1]) d = melt(d, egg(p, [s * 0.085, 0.935, -0.11], [0.06, 0.05, 0.05]), 0.04);
    d = melt(d, capsule(p, { a: [0, 0.86, 0], b: [0, 0.76, 0], ra: 0.06, rb: 0.065 }), 0.025);
    d = melt(d, egg(p, [0, 0.972, -0.193], [0.037, 0.033, 0.034]), 0.012);
    for (const e of ears) d = melt(d, ear(p, e), 0.02);
    return d;
  };
  const face = rgb(SKIN), rose = rgb("#ee8468"), nose = rgb("#ec7a5c");
  return skin(field, [-0.43, 0.76, -0.25], [0.43, 1.27, 0.21], FINE, (p) => {
    let c = mix(face, rose, 0.95 - Math.hypot((Math.abs(p[0]) - 0.128) / 0.055, (p[1] - 0.945) / 0.042) * 0.95);
    if (p[2] < -0.196) c = mix(c, nose, 1 - Math.hypot(p[0], p[1] - 0.975) / 0.04);
    // The inside of the ear, seen from the front.
    if (Math.abs(p[0]) > 0.2 && p[2] < 0.03) c = mix(c, rose, 0.75 - Math.abs(p[1] - (1.0 + (Math.abs(p[0]) - 0.16) * 0.42)) / 0.034);
    return mix([c[0] * 0.62, c[1] * 0.5, c[2] * 0.48], c, (p[1] - 0.8) / 0.09);
  }).toNonIndexed();
});
const TUFTS: [number, number, number, number, number, number][] = [
  // From root to tip: the curls on the forehead, then the sides, then the back.
  [0.06, 1.19, -0.15, -0.045, 1.145, -0.2], [0.03, 1.2, -0.16, 0.035, 1.165, -0.205], [0.1, 1.19, -0.13, 0.095, 1.135, -0.178], [-0.05, 1.2, -0.15, -0.105, 1.15, -0.172], [-0.12, 1.19, -0.11, -0.155, 1.11, -0.13], [0.14, 1.18, -0.09, 0.17, 1.1, -0.115],
  ...[-1, 1].flatMap((s) => [[s * 0.17, 1.14, -0.05, s * 0.192, 1.03, -0.075], [s * 0.18, 1.1, 0.0, s * 0.19, 0.985, -0.045], [s * 0.17, 1.0, 0.07, s * 0.175, 0.89, 0.03], [s * 0.13, 1.0, 0.12, s * 0.14, 0.86, 0.09], [s * 0.05, 1.0, 0.15, s * 0.055, 0.845, 0.125]] as [number, number, number, number, number, number][]),
];
const hair = () => once("hair", () => skin((p) => {
  let d = melt(egg(p, [0, 1.08, 0.035], [0.205, 0.17, 0.175]), egg(p, [0, 0.98, 0.075], [0.175, 0.13, 0.13]), 0.03);
  // Leave the face free.
  d = Math.max(d, -egg(p, [0, 1.02, -0.16], [0.18, 0.15, 0.16]));
  for (const [a, b, c, x, y, z] of TUFTS) d = melt(d, capsule(p, { a: [a, b, c], b: [x, y, z], ra: 0.038, rb: 0.013 }), 0.008);
  return Math.max(d, p[1] - rim(p[2])) + Math.sin(p[0] * 95 + p[1] * 40) * Math.cos(p[1] * 50 - p[2] * 90) * 0.0022;
}, [-0.24, 0.81, -0.25], [0.24, 1.28, 0.25], 0.0195));
const hat = () => once("hat", () => skin((p) => Math.max(rim(p[2]) - 0.01 - p[1], blend(p, bones([0, 1.19, 0.02, 0.212], [0.01, 1.27, 0.02, 0.172], [0.05, 1.335, 0.015, 0.135], [0.13, 1.355, 0.0, 0.098]), 0.03)), [-0.24, 1.1, -0.24], [0.28, 1.5, 0.26], 0.024));
/** The loose end of the hat, which swings. */
const tip = () => once("tip", () => skin((p) => blend(p, bones([0.13, 1.355, 0.0, 0.098], [0.215, 1.31, -0.015, 0.068], [0.275, 1.23, -0.025, 0.046], [0.3, 1.15, -0.03, 0.032]), 0.03) + Math.sin(p[0] * 34 + p[1] * 12) * Math.max(0, p[0] - 0.08) * 0.02, [0.0, 1.08, -0.14], [0.38, 1.48, 0.12], 0.022));
const brim = () => once("brim", () => woolly(new THREE.TorusGeometry(0.218, 0.054, 14, 64), 0.011, 88));
const pompom = () => once("pompom", () => woolly(new THREE.SphereGeometry(0.066, 30, 22), 0.008, 100));
const cuff = () => once("cuff", () => woolly(new THREE.TorusGeometry(0.042, 0.032, 12, 32), 0.007, 100));
const jacket = () => once("jacket", () => turned([0, 0.5], [0.13, 0.51], [0.136, 0.56], [0.132, 0.64], [0.122, 0.71], [0.088, 0.77], [0.05, 0.8], [0, 0.805]));
const sleeve = (low: boolean) => once(`sleeve${low}`, () => skin((p) => blend(p, low ? bones([0, -0.1, 0, 0.055], [0, -0.21, 0, 0.05]) : bones([0, 0, 0, 0.05], [0, -0.1, 0, 0.055]), 0.02) + Math.sin(p[1] * 90 + p[0] * 25) * 0.0016, [-0.08, low ? -0.28 : -0.18, -0.08], [0.08, low ? -0.02 : 0.07, 0.08], FINE));
const mitten = () => once("mitten", () => skin((p) => melt(blend(p, bones([0, -0.24, 0, 0.034], [0, -0.3, -0.004, 0.047], [0, -0.355, -0.01, 0.032]), 0.02), capsule(p, { a: [0, -0.275, -0.02], b: [0, -0.315, -0.066], ra: 0.02, rb: 0.019 }), 0.012), [-0.07, -0.42, -0.11], [0.07, -0.19, 0.07], 0.0135));
const boot = () => once("boot", () => skin((p) => {
  let d = blend(p, bones([0, -0.225, 0.005, 0.063], [0, -0.32, 0.0, 0.06], [0, -0.355, -0.03, 0.062], [0, -0.362, -0.105, 0.055]), 0.03);
  // The toe rolls up and back.
  d = melt(d, blend(p, bones([0, -0.36, -0.105, 0.053], [0, -0.352, -0.175, 0.036], [0, -0.31, -0.212, 0.026], [0, -0.265, -0.205, 0.02], [0, -0.25, -0.18, 0.017]), 0.02), 0.02);
  // A rolled edge at the top and a flat sole.
  d = Math.min(d, Math.hypot(Math.hypot(p[0], p[2] - 0.005) - 0.058, p[1] + 0.215) - 0.016);
  return Math.max(d, -0.415 - p[1]);
}, [-0.1, -0.43, -0.27], [0.1, -0.17, 0.1], 0.0175));
/** Where the joints are. Hands and feet hang below the elbow and the knee. */
const WAIST = 0.52, NECK = 0.8, ELBOW = -0.1, KNEE = -0.1555;
const TIP: P = [0.13, 1.355, 0];
/** A small helper with a big head, about 1.5 metres tall with the hat. It looks toward -z. Built after a character sheet: front, side and back. */
export function elf(i: number) {
  const [suit, trim] = SUITS[i % 4], g = new THREE.Group(), locks = HAIR[i % 4], dark = "#2a1712";
  const eye = (s: number) => [
    part(ball, "#fffdf8", [s * 0.083, 1.03, -0.157], [0.047, 0.053, 0.03], [0, -s * 0.28, 0], 0), part(ball, "#4a2a18", [s * 0.079, 1.028, -0.1735], [0.036, 0.042, 0.018], [0, -s * 0.24, 0], 0), part(ball, "#140b0c", [s * 0.078, 1.028, -0.1785], [0.025, 0.031, 0.016], [0, -s * 0.24, 0], 0),
    part(ball, "#ffffff", [s * 0.078 + 0.013, 1.046, -0.1915], [0.0105, 0.0125, 0.006], [0, 0, 0], 0), part(ball, "#c98a6a", [s * 0.076 - 0.01, 1.01, -0.1915], [0.009, 0.006, 0.004], [0, 0, 0], 0),
    // Upper lash line and eyebrow.
    part(new THREE.TorusGeometry(0.05, 0.0065, 6, 18, 2.3), dark, [s * 0.084, 1.031, -0.176], [1, 1.1, 1], [0, -s * 0.3, 0.42], 0), part(new THREE.TorusGeometry(0.05, 0.0105, 7, 16, 1.7), locks, [s * 0.09, 1.067, -0.178], [1, 0.95, 1], [0.1, -s * 0.36, 0.72], 0),
  ];
  const body = limb("body", 0, WAIST, 0, stored(`elf body ${i % 4}`, () => join(
    part(jacket(), suit, [0, 0, 0], [1, 1, 0.88], [0, 0, 0], 0.15), ...both(petals([0.13, 0.545], [0.205, 0.44], 9, 0.05), suit, "#1d3d2a"), ...both(petals([0.055, 0.815], [0.165, 0.735], 9, 0.055), trim, trim),
    part(new THREE.TorusGeometry(0.137, 0.02, 10, 36), SHOE, [0, 0.555, 0], [1, 0.9, 1.5], [Math.PI / 2, 0, 0]), part(new THREE.TorusGeometry(0.034, 0.0085, 8, 4).rotateZ(Math.PI / 4), GOLD, [0, 0.555, -0.148], [1.15, 1, 1], [0, 0, 0], 0.1), part(soft(0.035, 0.008, 0.012, 0.003), GOLD, [0.012, 0.555, -0.15]),
    ...[0.69, 0.63].map((y) => part(ball, GOLD, [0, y, y > 0.65 ? -0.113 : -0.118], [0.0165, 0.0165, 0.011])),
  )).translate(0, -WAIST, 0));
  const top = limb("head", 0, NECK - WAIST, 0, stored(`elf head ${i % 4}`, () => join(
    head(), ...eye(-1), ...eye(1), part(hair(), locks, [0, 0, 0], 1, [0, 0, 0], 0.45),
    part(new THREE.TorusGeometry(0.07, 0.006, 6, 20, 1.75), "#8c3a30", [0, 0.983, -0.168], 1, [0.12, 0, Math.PI + 0.7], 0), ...[-1, 1].map((s) => part(ball, "#d9755d", [s * 0.056, 0.942, -0.166], 0.008)),
    part(hat(), trim, [0, 0, 0], 1, [0, 0, 0], 0.18), part(brim(), WHITE, [0, 1.183, 0.012], [1, 1, 1.05], [Math.PI / 2 + 0.235, 0, 0], 0.15),
  )).translate(0, -NECK, 0));
  top.add(limb("tip", TIP[0], TIP[1] - NECK, TIP[2], join(part(tip(), trim, [0, 0, 0], 1, [0, 0, 0], 0.18), part(pompom(), WHITE, [0.305, 1.115, -0.03], 1, [0, 0, 0], 0.15)).translate(-TIP[0], -TIP[1], -TIP[2])));
  body.add(top);
  g.add(body);
  const stripes = (from: number, to: number) => Array.from({ length: to - from }, (_, j) => { const k = from + j; return part(new THREE.CylinderGeometry(0.053 - k * 0.0008, 0.0522 - k * 0.0008, 0.031, 20), k % 2 ? WHITE : "#cf2f29", [0, 0.015 - k * 0.031, 0], 1, [0, 0, 0], 0.08); });
  for (const s of [-1, 1]) {
    const arm = limb("arm", s * 0.118, 0.74 - WAIST, 0, part(sleeve(false), suit, [0, 0, 0], 1, [0, 0, 0], 0.15)), leg = limb("leg", s * 0.078, 0.415, 0, join(...stripes(0, 6)));
    arm.add(limb("elbow", 0, ELBOW, 0, join(part(sleeve(true), suit, [0, 0, 0], 1, [0, 0, 0], 0.15), part(cuff(), WHITE, [0, -0.215, 0], [1, 1, 1.15], [Math.PI / 2, 0, 0], 0.15), part(mitten(), WHITE, [0, 0, 0], 1, [0, 0, 0], 0.12)).translate(0, -ELBOW, 0)));
    // A ball fills the bent knee.
    leg.add(limb("knee", 0, KNEE, 0, join(...stripes(6, 8), part(ball, WHITE, [0, KNEE, 0], 0.0485), part(boot(), SHOE, [0, 0, 0], 1, [0, -s * 0.5, 0], 0.4), part(ball, GOLD, [s * 0.085, -0.235, -0.155], 0.029), part(ball, "#7a5215", [s * 0.095, -0.238, -0.181], [0.012, 0.005, 0.005], [0, -s * 0.5, 0])).translate(0, -KNEE, 0)));
    body.add(arm);
    g.add(leg);
  }
  return g;
}
/** A torn line on a wall: from and to in wall positions from 0 to 1, then the width in metres. */
export type Cut = [number, number, number, number, number];
/** Angles of an elf. Positive bends forward for arms, elbows and legs, and backward for the body and the head. Pairs are left, right. */
type Pose = { body: P; head: P; arm: [number, number]; wide: number; elbow: [number, number]; leg: [number, number]; knee: [number, number] };
const flatPose = (p: Pose) => [...p.body, ...p.head, ...p.arm, p.wide, ...p.elbow, ...p.leg, ...p.knee];
/** What one elf does: runs to a place, crouches, jumps up, then slides down and tears the paper hand over hand. */
export class ElfWorker {
  mesh: THREE.Group;
  time = Math.random() * 0.6;
  x = 0.5;
  top = 0.6;
  last = 0;
  /** The angles right now. They follow the wanted pose, so every move flows into the next one. */
  now: number[] = Array(15).fill(0);
  swing = { x: 0, z: 0, vx: 0, vz: 0, y: 0, turn: 0 };
  constructor(public i: number) { this.mesh = elf(i); }
  step(dt: number, size: number, wall: THREE.Object3D, busy: boolean, clock: number) {
    const m = this.mesh, scale = Math.min(1.25, Math.max(0.42, size * 0.13)), before = this.time / ELF_TURN;
    this.time += dt;
    let cut: Cut[] = [], t = this.time / ELF_TURN, high = 0, out = 0.5;
    if (!busy) { this.time = 0; t = 0; out = 1.6; }
    else if (t >= 1) {
      this.time = 0;
      t = 0;
      // The next place is close enough to run to.
      const way = this.x < 0.35 ? 1 : this.x > 0.65 ? -1 : Math.random() < 0.5 ? 1 : -1;
      this.x = Math.min(0.92, Math.max(0.08, this.x + way * (0.12 + Math.random() * 0.36)));
      this.top = 0.45 + Math.random() * 0.5;
    }
    // The hands are at the height it jumps to, so the feet stay a little lower.
    const lift = Math.max(0, this.top * size - 1.15 * scale), jump = busy && t > 0.3 && t < 0.5, slide = busy && t >= 0.5, rise = Math.min(1, (t - 0.3) / 0.2);
    if (jump) high = lift * (1 - (1 - rise) ** 2);
    else if (slide) {
      const k = Math.min(1, (t - 0.5) / 0.45);
      high = lift * (1 - k);
      out = 0.32;
      const y = (high + 1.15 * scale) / size;
      if (before >= 0.5 && before < 0.95) cut = [[this.x, this.last, this.x, Math.max(0, y), 1.1]];
      this.last = Math.max(0, y);
    }
    const spot = wall.localToWorld(new THREE.Vector3(this.x - 0.5, -0.5, 0)), away = facing(wall);
    spot.addScaledVector(away, out * scale);
    const gx = spot.x - m.position.x, gz = spot.z - m.position.z, far = Math.hypot(gx, gz), onWall = jump || slide;
    const go = onWall ? 1 - Math.exp(-dt * 26) : Math.min(1, (dt * (far > 6 ? 16 : 10)) / (far + 0.001));
    m.position.x += gx * go;
    m.position.z += gz * go;
    const run = !onWall && far > 0.25, w = clock * 17 + this.i * 2, s = Math.sin(w), c = Math.cos(w), cheer = Math.abs(Math.sin(clock * 5 + this.i));
    let pose: Pose;
    if (run) pose = { body: [-0.3, s * 0.28, 0], head: [0.2, -s * 0.28, s * 0.06], arm: [s * 1.1, -s * 1.1], wide: 0.2, elbow: [1.5, 1.5], leg: [-s * 1.05, s * 1.05], knee: [-0.25 - Math.max(0, -c) * 1.5, -0.25 - Math.max(0, c) * 1.5] };
    // Hands up and hops, while there is nothing to do.
    else if (!busy) pose = { body: [0.08, 0, Math.sin(clock * 5 + this.i) * 0.14], head: [0.15, 0, -Math.sin(clock * 5 + this.i) * 0.2], arm: [2.7 + Math.sin(clock * 11) * 0.25, 2.7 - Math.sin(clock * 11) * 0.25], wide: 0.45, elbow: [0.35 + s * 0.35, 0.35 - s * 0.35], leg: [cheer * 0.5, -cheer * 0.2], knee: [-0.15 - cheer * 0.9, -0.15 - cheer * 0.9] };
    // There early: it looks up at the paper and rubs its hands.
    else if (t > 0.05 && t < 0.2) pose = { body: [0.1, 0, s * 0.05], head: [0.5, Math.sin(clock * 6) * 0.25, 0], arm: [0.75 + s * 0.12, 0.75 - s * 0.12], wide: -0.25, elbow: [1.2, 1.2], leg: [0.05, -0.05], knee: [-0.12, -0.12] };
    // Low, with the arms back, before the jump. The same after landing.
    else if (!onWall || t > 0.95) pose = { body: [-0.6, 0, 0], head: [0.75, 0, 0], arm: onWall ? [1.3, 1.3] : [-0.9, -0.9], wide: 0.3, elbow: [0.5, 0.5], leg: [1.15, 1.15], knee: [-1.95, -1.95] };
    // Stretched on the way up, knees pulled in at the top.
    else if (jump) pose = { body: [0.12, 0, 0], head: [0.35, 0, 0], arm: [2.85, 2.85], wide: 0.3, elbow: [0.05, 0.05], leg: [-0.35 + rise * 1.2, -0.15 + rise * 0.7], knee: [-0.2 - rise * 1.2, -0.3 - rise * 0.7] };
    else { const q = Math.sin(clock * 15 + this.i), k = Math.cos(clock * 15 + this.i); pose = { body: [0.14, q * 0.22, q * 0.1], head: [0.3 - Math.abs(q) * 0.15, -q * 0.35, -q * 0.12], arm: [2.6 + q * 0.4, 2.6 - q * 0.4], wide: 0.3, elbow: [0.65 - q * 0.6, 0.65 + q * 0.6], leg: [0.8 - k * 0.4, 0.8 + k * 0.4], knee: [-1.05 + k * 0.45, -1.05 - k * 0.45] }; }
    const flow = 1 - Math.exp(-dt * 24), a = (this.now = flatPose(pose).map((v, i) => this.now[i] + (v - this.now[i]) * flow));
    const [body, legL, legR] = m.children, [top, armL, armR] = body.children, [hat] = top.children;
    body.rotation.set(a[0], a[1], a[2]);
    top.rotation.set(a[3], a[4], a[5]);
    [armL, armR].forEach((arm, k) => { arm.rotation.set(a[6 + k], 0, (k ? 1 : -1) * a[8]); arm.children[0].rotation.x = a[9 + k]; });
    [legL, legR].forEach((leg, k) => { leg.rotation.x = a[11 + k]; leg.children[0].rotation.x = a[13 + k]; });
    // The longest leg stands on the snow, so bent knees bring the whole elf down.
    const stand = Math.max(...[0, 1].map((k) => -KNEE * Math.cos(a[11 + k]) + (0.415 + KNEE) * Math.cos(a[11 + k] + a[13 + k]))) - 0.415;
    m.position.y = high + (stand * (onWall ? Math.max(0, 1 - high) : 1) + (busy ? 0 : run ? 0 : cheer * 0.35)) * scale;
    // It looks where it runs, and at the paper when it works. While waiting it looks at you.
    const to = run ? Math.atan2(-gx, -gz) : Math.atan2(away.x, away.z) + (busy ? 0 : Math.PI), turn = Math.atan2(Math.sin(to - m.rotation.y), Math.cos(to - m.rotation.y)) * (1 - Math.exp(-dt * 16));
    m.rotation.set(0, m.rotation.y + turn, 0);
    m.scale.setScalar(scale);
    // The end of the hat is a spring that lags behind every move.
    const h = this.swing, d = Math.min(dt, 0.03), fall = Math.max(-7, Math.min(7, (m.position.y - h.y) / Math.max(dt, 0.001)));
    h.vz += (-h.z * 150 - h.vz * 9 - fall * 14 - a[2] * 60) * d;
    h.vx += (-h.x * 150 - h.vx * 9 + (run ? 70 : 0) + s * 25) * d;
    h.z += h.vz * d;
    h.x += h.vx * d;
    h.y = m.position.y;
    hat.rotation.set(Math.max(-0.7, Math.min(0.7, h.x)), 0, Math.max(-0.5, Math.min(1.1, h.z)));
    return cut;
  }
}
const facing = (wall: THREE.Object3D) => new THREE.Vector3(0, 0, 1).applyQuaternion(wall.getWorldQuaternion(new THREE.Quaternion()));
export function snowThrower() {
  const g = new THREE.Group(), arm = limb("throw", 0.42, 1.14, 0, join(part(twig(0.6), "#6b3f22", [0, 0, 0], 1, [0, 0, -0.3], 0.3), part(ball, "#f4f4ff", [0.26, 0.86, 0], 0.15)));
  g.add(limb("body", 0, 0, 0, snowman([-1])), arm);
  return g;
}
/** Stands back and throws a snowball at the paper. */
export class SnowWorker {
  mesh = snowThrower();
  shot = new THREE.Mesh(part(ball, "#ffffff", [0, 0, 0]), painted(0.9));
  time = Math.random();
  from = new THREE.Vector3();
  x = 0.5;
  y = 0.5;
  constructor(public i: number) { this.shot.visible = false; }
  step(dt: number, size: number, wall: THREE.Object3D, busy: boolean, clock: number): Cut[] {
    const turn = turnOf("snowman"), m = this.mesh, away = facing(wall), before = this.time;
    const spot = wall.localToWorld(new THREE.Vector3(this.i < 2 ? -0.5 : 0.5, -0.5, 0)).addScaledVector(away, 5.5);
    spot.y = 0;
    const gap = spot.clone().sub(m.position), walk = Math.min(1, gap.length());
    // It hops from place to place, because snowmen have no legs.
    m.position.addScaledVector(gap, Math.min(1, dt * 2.5)).setY(Math.abs(Math.sin(clock * 9 + this.i)) * 0.5 * (walk > 0.3 ? 1 : 0));
    m.rotation.y = Math.atan2(-away.x, -away.z) + (this.i < 2 ? -0.3 : 0.3);
    m.scale.setScalar(1.15);
    const arm = m.children[1];
    if (!busy) { this.time = 0; this.shot.visible = false; arm.rotation.x = Math.sin(clock * 8 + this.i) * 0.5; return []; }
    this.time += dt;
    const t = this.time / turn;
    arm.rotation.x = t < 0.45 ? -1.1 * (t / 0.45) : Math.max(0, 1.5 - (t - 0.45) * 7);
    if (before / turn < 0.45 && t >= 0.45) { this.x = 0.12 + Math.random() * 0.76; this.y = 0.2 + Math.random() * 0.7; this.from.copy(m.position).setY(2.6); this.shot.visible = true; }
    if (this.shot.visible) {
      const k = Math.min(1, (t - 0.45) / 0.35), to = wall.localToWorld(new THREE.Vector3(this.x - 0.5, this.y - 0.5, 0));
      this.shot.position.lerpVectors(this.from, to, k).y += Math.sin(k * Math.PI) * 1.8;
      this.shot.scale.setScalar(0.34);
      if (k >= 1) { this.shot.visible = false; return [[this.x, this.y, this.x, this.y, 3]]; }
    }
    if (t >= 1) this.time = 0;
    return [];
  }
}
const POLAR = "#f4e9da", CLAW = "#3a2a26";
const bearBody = () => once("bear", () => {
  const fur = rgb(POLAR), light = rgb("#fff8ee");
  return skin((p) => {
    let d = melt(egg(p, [0, 1.02, 0], [0.88, 0.92, 0.78]), egg(p, [0, 1.7, -0.02], [0.72, 0.62, 0.6]), 0.35);
    d = melt(d, egg(p, [0, 0.78, -0.86], [0.19, 0.19, 0.19]), 0.08);
    return melt(d, egg(p, [0, 2.2, 0], [0.4, 0.3, 0.4]), 0.15) + FUZZ(p);
  }, [-1.05, 0.05, -1.15], [1.05, 2.65, 0.95], 0.055, (p) => mix(mix(fur, [fur[0] * 0.7, fur[1] * 0.6, fur[2] * 0.52], 0.75 - p[1] * 0.75), light, 1.25 - Math.hypot(p[0] / 0.6, (p[1] - 1.1) / 0.75) - (p[2] < 0.3 ? 2 : 0))).toNonIndexed();
});
const FUZZ = (p: P) => Math.sin(p[0] * 21 + p[1] * 9) * Math.sin(p[1] * 25) * Math.sin(p[2] * 23 + p[0] * 7) * 0.003;
const bearHead = () => once("bearHead", () => {
  const fur = rgb(POLAR), light = rgb("#fff8ee"), pink = rgb("#eec0a8");
  return skin((p) => {
    let h = melt(egg(p, [0, 2.7, 0], [0.66, 0.54, 0.56]), egg(p, [0, 2.46, 0.36], [0.4, 0.27, 0.32]), 0.16);
    for (const s of [-1, 1]) h = melt(h, Math.max(egg(p, [s * 0.5, 3.1, -0.02], [0.22, 0.22, 0.14]), -egg(p, [s * 0.5, 3.1, 0.14], [0.14, 0.14, 0.1])), 0.07);
    return h + FUZZ(p);
  }, [-0.85, 2.05, -0.7], [0.85, 3.45, 0.85], 0.055, (p) => {
    let c = fur;
    if (p[2] > 0 && p[1] > 2.9) c = mix(c, pink, 1.3 - Math.hypot(Math.abs(p[0]) - 0.5, p[1] - 3.1) / 0.12);
    return mix(c, light, 1.2 - Math.hypot(p[0] / 0.36, (p[1] - 2.45) / 0.24) - (p[2] < 0.4 ? 2 : 0));
  }).toNonIndexed();
});
const bearArm = () => once("bearArm", () => skin((p) => blend(p, bones([0, 0.02, 0, 0.26], [0, -0.45, 0.02, 0.235]), 0.1), [-0.36, -0.78, -0.32], [0.36, 0.36, 0.4], 0.05));
/** From the elbow down. */
const bearPaw = () => once("bearPaw", () => skin((p) => blend(p, bones([0, 0, 0, 0.235], [0, -0.37, 0.04, 0.26]), 0.1), [-0.36, -0.75, -0.32], [0.36, 0.32, 0.4], 0.05));
const bearLeg = () => once("bearLeg", () => skin((p) => Math.max(-0.42 - p[1], melt(egg(p, [0, 0.02, 0], [0.37, 0.46, 0.38]), egg(p, [0, -0.28, 0.2], [0.33, 0.2, 0.42]), 0.12)), [-0.45, -0.47, -0.45], [0.45, 0.55, 0.7], 0.05));
/** Built after its character sheet. It looks toward +z. */
export function polarBear() {
  const g = new THREE.Group(), HIP = 0.7, NECK = 2.2;
  // Head and arms hang on the body, so they follow when it leans and turns.
  const body = limb("body", 0, HIP, 0, join(bearBody(), scarf(1.87, 0.62, 0.15, 1.0)).translate(0, -HIP, 0));
  const head = limb("head", 0, NECK - HIP, 0, join(bearHead(), part(ball, "#2b1d1c", [0, 2.56, 0.67], [0.135, 0.095, 0.07], [-0.2, 0, 0], 0.1), part(ball, "#ffffff", [-0.03, 2.605, 0.72], [0.03, 0.015, 0.01], [0, 0, 0], 0), part(soft(0.022, 0.1, 0.02, 0.008), "#4a2f2a", [0, 2.44, 0.675], 1, [0.12, 0, 0]),
    ...[-1, 1].flatMap((s) => [
      part(ball, "#fffdf8", [s * 0.235, 2.75, 0.475], [0.118, 0.135, 0.07], [0, s * 0.35, 0], 0), part(ball, "#3d2418", [s * 0.225, 2.745, 0.515], [0.088, 0.106, 0.052], [0, s * 0.32, 0], 0), part(ball, "#120a0a", [s * 0.222, 2.745, 0.53], [0.062, 0.078, 0.046], [0, s * 0.32, 0], 0), part(ball, "#ffffff", [s * 0.222 - 0.034, 2.79, 0.572], [0.026, 0.031, 0.014], [0, 0, 0], 0),
      part(new THREE.TorusGeometry(0.13, 0.021, 7, 16, 1.5), "#5a4034", [s * 0.25, 2.83, 0.475], 1, [-0.12, s * 0.42, 0.82], 0), part(new THREE.TorusGeometry(0.085, 0.013, 6, 14, 2), "#4a2f2a", [s * 0.083, 2.435, 0.665], 1, [0.1, s * 0.2, Math.PI + 0.57], 0),
    ])).translate(0, -NECK, 0));
  g.add(body);
  body.add(head);
  for (const s of [-1, 1]) {
    const arm = limb("arm", s * 0.68, 1.82 - HIP, 0.04, part(bearArm(), POLAR, [0, 0, 0], 1, [0, 0, 0], 0.1));
    arm.add(limb("elbow", 0, -0.45, 0.02, join(part(bearPaw(), POLAR, [0, 0, 0], 1, [0, 0, 0], 0.12), ...[-1.5, -0.5, 0.5, 1.5].map((k) => part(cone, CLAW, [k * 0.095, -0.6, 0.15 - Math.abs(k) * 0.03], [0.04, 0.2, 0.04], [Math.PI - 0.25, 0, 0])))));
    body.add(arm);
    g.add(limb("leg", s * 0.44, 0.42, 0.05, join(part(bearLeg(), POLAR, [0, 0, 0], 1, [0, 0, 0], 0.3), ...[-1.5, -0.5, 0.5, 1.5].map((k) => part(ball, CLAW, [k * 0.13, -0.34, 0.6 - Math.abs(k) * 0.05], [0.04, 0.045, 0.075])))));
  }
  return g;
}
/** Walks along the wall and leaves three long claw marks. */
export class BearWorker {
  mesh = polarBear();
  time = Math.random();
  x = 0.5;
  way = 1;
  constructor(public i: number) { if (i) this.x = 0.25; }
  step(dt: number, size: number, wall: THREE.Object3D, busy: boolean, clock: number): Cut[] {
    const turn = turnOf("bear"), m = this.mesh, away = facing(wall), scale = Math.min(1.25, Math.max(0.5, size * 0.12)), before = Math.min(1, Math.max(0, (this.time / turn - 0.62) / 0.16));
    if (busy) this.time += dt;
    else this.time = 0;
    if (this.time >= turn) { this.time = 0; this.x = 0.2 + Math.random() * 0.6; this.way = Math.random() < 0.5 ? -1 : 1; }
    const t = this.time / turn, now = Math.min(1, Math.max(0, (t - 0.62) / 0.16)), spot = wall.localToWorld(new THREE.Vector3(this.x - 0.5, -0.5, 0)).addScaledVector(away, busy ? 1.5 * scale : 3.4);
    spot.y = 0;
    const gap = spot.sub(m.position), walk = gap.length() > 0.25;
    m.position.addScaledVector(gap, Math.min(1, dt * 3.2));
    m.scale.setScalar(scale);
    const [body, legA, legB] = m.children as THREE.Object3D[], [head, armA, armB] = body.children, step = Math.sin(clock * 8), ease = (a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
    const hit = this.way > 0 ? armA : armB, rest = this.way > 0 ? armB : armA, mixed = (a: number, b: number, k: number) => a + (b - a) * k;
    // It lifts one paw and leans back, hits with the whole body, then stands up again.
    const wind = busy ? ease(0.34, 0.6) : 0, back = ease(0.82, 1), pose = (idle: number, up: number, down: number) => mixed(mixed(mixed(idle, up, wind), down, now), idle, back);
    m.position.y = (walk ? Math.abs(step) * 0.1 : 0) * scale + Math.sin(now * Math.PI) * 0.22 * scale;
    m.rotation.set(0, Math.atan2(-away.x, -away.z), 0);
    const cheer = busy ? 0 : 1, breath = Math.sin(clock * 2.2);
    body.rotation.set(pose(0.05 + breath * 0.02, -0.2, 0.34), this.way * pose(0, -0.5, 0.55), walk ? step * 0.11 : cheer * Math.sin(clock * 6) * 0.1);
    body.scale.set(1, 1 + breath * 0.012, 1);
    head.rotation.set(pose(walk ? 0.08 : breath * 0.05, -0.28, 0.22), this.way * pose(Math.sin(clock * 0.9) * 0.3, 0.35, -0.4), walk ? -step * 0.09 : Math.sin(clock * 1.3) * 0.06);
    hit.rotation.set(cheer ? -2.6 + Math.sin(clock * 7) * 0.35 : pose(-0.2 + (walk ? step * 0.6 : 0), -2.95, -0.75), 0, cheer ? 0 : this.way * pose(-0.12, -0.45, 0.5));
    hit.children[0].rotation.x = cheer ? -0.5 + Math.sin(clock * 7 + 1) * 0.4 : pose(-0.45, -1.25, -0.1);
    rest.rotation.set(cheer ? -2.6 + Math.sin(clock * 7 + 2) * 0.35 : pose(-0.2 - (walk ? step * 0.6 : 0), -0.7, 0.45), 0, cheer ? 0 : this.way * 0.14);
    rest.children[0].rotation.x = cheer ? -0.5 + Math.sin(clock * 7 + 3) * 0.4 : pose(-0.55, -1.1, -0.5);
    legA.rotation.x = walk ? step * 0.7 : pose(0, -0.12, 0.2);
    legB.rotation.x = walk ? -step * 0.7 : pose(0, 0.16, -0.2);
    if (now <= before) return [];
    // From high on one side to low on the other.
    const reach = Math.min(0.45, 4.6 / size), top = Math.min(0.92, 6.6 / size), at = (k: number, lane: number): [number, number] => [this.x + this.way * (k - 0.5) * reach + lane * 0.09, top - k * reach * 1.1 + lane * 0.05];
    return [-1, 0, 1].map((lane) => [...at(before, lane), ...at(now, lane), 0.75]);
  }
}
export type Worker = ElfWorker | SnowWorker | BearWorker | MagicWorker;
/** One picture of each helper for the shop, then the kitten. Elves look the other way, so they turn around first. */
export const portraits = () => { const e = new THREE.Group(), little = elf(1); little.rotation.y = Math.PI; e.add(little); const cat = new THREE.Group(); cat.add(kitten()); return [...HELPERS.map(({ id }) => (id === "elf" ? e : id === "snowman" ? snowThrower() : id === "bear" ? polarBear() : posed(id))), cat]; };
const posed = (id: keyof typeof MODELS) => { const m = MODELS[id](); m.move(0.4, id === "dragon" ? 0.5 : -1); return m.mesh; };
export const hire = (id: (typeof HELPERS)[number]["id"], i: number): Worker => (id === "elf" ? new ElfWorker(i) : id === "snowman" ? new SnowWorker(i) : id === "bear" ? new BearWorker(i) : new MagicWorker(id, i));
