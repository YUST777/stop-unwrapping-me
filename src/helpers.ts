import * as THREE from "three";
import { HELPERS } from "./rules";
import { ball, cone, join, painted, part, ring, snowman, soft, tube } from "./world";

const ELF_TURN = HELPERS[0].turn;

const SKIN = "#f3bd98", GOLD = "#edb23c", WHITE = "#fffaf2", SHOE = "#5a3320", HAIR = ["#8a4a22", "#d98a3a", "#4a2c1c", "#c9502c"], SUITS = [["#2f9a5a", "#d8342a"], ["#d8342a", "#2f9a5a"], ["#2f7fc4", "#f0b63c"], ["#8450ae", "#2f9a5a"]];
/** A round shape made by turning a line around, like a vase. Points are [radius, height]. */
const turned = (...line: [number, number][]) => new THREE.LatheGeometry(new THREE.SplineCurve(line.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(22), 28);
const limb = (name: string, x: number, y: number, z: number, g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, painted(0.75)); m.name = name; m.position.set(x, y, z); m.castShadow = true; return m; };
/** A small helper with a big head, about 1.3 metres tall. It looks toward -z. */
export function elf(i: number) {
  const [suit, trim] = SUITS[i % 4], g = new THREE.Group();
  // The hat bends to one side: each piece starts where the last one ended.
  const hat = [[0, 1.12, 0.02, 0.235, 0.2], [0.02, 1.25, 0.05, 0.185, 0.16], [0.06, 1.36, 0.1, 0.135, 0.13], [0.12, 1.42, 0.17, 0.092, 0.1], [0.185, 1.41, 0.235, 0.06, 0.08]];
  g.add(limb("body", 0, 0, 0, join(
    part(turned([0, 0.27], [0.24, 0.25], [0.255, 0.28], [0.2, 0.4], [0.165, 0.52], [0.15, 0.62], [0.08, 0.7], [0, 0.71]), suit, [0, 0, 0], 1, [0, 0, 0], 0.12),
    part(ring, WHITE, [0, 0.275, 0], [0.235, 0.235, 0.36], [Math.PI / 2, 0, 0]), part(ring, SHOE, [0, 0.445, 0], [0.18, 0.18, 0.3], [Math.PI / 2, 0, 0]), part(soft(0.085, 0.075, 0.03, 0.012), GOLD, [0, 0.445, -0.2]),
    ...[0.56, 0.35].map((y) => part(ball, GOLD, [0, y, y > 0.5 ? -0.16 : -0.225], 0.02)),
    // A collar with points.
    ...Array.from({ length: 8 }, (_, k) => { const a = (k / 8) * 6.283; return part(cone, trim, [Math.sin(a) * 0.13, 0.63, Math.cos(a) * 0.13], [0.055, 0.11, 0.03], [Math.PI + Math.cos(a) * -0.5, a * 0, Math.sin(a) * 0.5]); }),
    part(ball, SKIN, [0, 0.93, 0], [0.245, 0.225, 0.23]), part(ball, "#ee9478", [0, 0.905, -0.235], [0.042, 0.036, 0.036]),
    ...[-1, 1].flatMap((s) => [
      part(ball, "#2b1a1a", [s * 0.088, 0.955, -0.213], [0.026, 0.036, 0.014]), part(ball, "#ffffff", [s * 0.088 - 0.008, 0.968, -0.226], 0.008), part(ball, "#f09a86", [s * 0.145, 0.885, -0.18], [0.042, 0.028, 0.02]),
      part(ball, SKIN, [s * 0.275, 0.945, 0.02], [0.1, 0.055, 0.028], [0, 0, s * 0.42]), part(cone, SKIN, [s * 0.38, 1.0, 0.03], [0.036, 0.13, 0.022], [0, 0, -s * 1.02]), part(ball, "#e58f74", [s * 0.27, 0.943, -0.006], [0.055, 0.028, 0.014], [0, 0, s * 0.42]),
      part(ball, HAIR[i % 4], [s * 0.19, 1.02, -0.09], [0.07, 0.075, 0.09]),
    ]),
    part(new THREE.TorusGeometry(0.05, 0.009, 6, 14, 2.4), "#a8433a", [0, 0.862, -0.212], 1, [0, 0, Math.PI + 0.37]),
    part(ball, HAIR[i % 4], [0, 0.95, 0.06], [0.25, 0.21, 0.21]),
    part(ring, WHITE, [0, 1.07, 0.012], [0.215, 0.215, 0.62], [Math.PI / 2 - 0.1, 0, 0]),
    ...hat.map(([x, y, z, r, h]) => part(ball, trim, [x, y, z], [r, h, r], [0.1, 0, -0.2], 0.08)), part(ball, WHITE, [0.225, 1.36, 0.285], 0.062),
  )));
  for (const s of [-1, 1]) {
    g.add(limb("arm", s * 0.155, 0.6, 0, join(part(new THREE.CapsuleGeometry(0.052, 0.17, 5, 14), suit, [0, -0.1, 0]), part(ring, WHITE, [0, -0.215, 0], [0.052, 0.052, 0.12], [Math.PI / 2, 0, 0]), part(ball, WHITE, [0, -0.275, 0], [0.06, 0.066, 0.056]), part(ball, WHITE, [-s * 0.05, -0.262, -0.02], [0.026, 0.036, 0.026]))));
    g.add(limb("leg", s * 0.095, 0.29, 0, join(...[0, 1, 2, 3, 4].map((k) => part(new THREE.CylinderGeometry(0.056, 0.056, 0.044, 16), k % 2 ? trim : WHITE, [0, -0.02 - k * 0.044, 0])), part(ball, SHOE, [0, -0.245, -0.045], [0.075, 0.052, 0.125]), part(ball, SHOE, [0, -0.215, -0.165], [0.034, 0.04, 0.034]), part(ball, GOLD, [0, -0.17, -0.18], 0.026))));
  }
  return g;
}
/** A torn line on a wall: from and to in wall positions from 0 to 1, then the width in metres. */
export type Cut = [number, number, number, number, number];
/** What one elf does: walks to a place, jumps up, then slides down and tears the paper with both hands. */
export class ElfWorker {
  mesh: THREE.Group;
  time = Math.random() * 0.6;
  x = 0.5;
  top = 0.6;
  last = 0;
  constructor(public i: number) { this.mesh = elf(i); }
  step(dt: number, size: number, wall: THREE.Object3D, busy: boolean, clock: number) {
    const m = this.mesh, scale = Math.min(1.9, Math.max(0.6, size * 0.2)), before = this.time / ELF_TURN;
    this.time += dt;
    let cut: Cut[] = [], t = this.time / ELF_TURN, high = 0, out = 0.5, reach = 0;
    if (!busy) { this.time = 0; t = 0; out = 1.6; high = Math.abs(Math.sin(clock * 5 + this.i)) * 0.35 * scale; }
    else if (t >= 1) { this.time = 0; t = 0; this.x = 0.08 + Math.random() * 0.84; this.top = 0.45 + Math.random() * 0.5; }
    // The hands are at the height it jumps to, so the feet stay a little lower.
    const lift = Math.max(0, this.top * size - 1.15 * scale);
    if (busy && t > 0.3 && t < 0.5) { const k = (t - 0.3) / 0.2; high = lift * (1 - (1 - k) ** 2); reach = 1; }
    else if (busy && t >= 0.5) {
      const k = Math.min(1, (t - 0.5) / 0.45);
      high = lift * (1 - k); reach = 1; out = 0.32;
      const y = (high + 1.15 * scale) / size;
      if (before >= 0.5 && before < 0.95) cut = [[this.x, this.last, this.x, Math.max(0, y), 1.1]];
      this.last = Math.max(0, y);
    }
    const spot = wall.localToWorld(new THREE.Vector3(this.x - 0.5, -0.5, 0)), away = new THREE.Vector3(0, 0, 1).applyQuaternion(wall.getWorldQuaternion(new THREE.Quaternion()));
    spot.addScaledVector(away, out * scale);
    const walk = t < 0.3 && busy, near = 1 - Math.exp(-dt * (t < 0.3 ? 9 : 26));
    m.position.x += (spot.x - m.position.x) * near;
    m.position.z += (spot.z - m.position.z) * near;
    m.position.y = high + (walk ? Math.abs(Math.sin(clock * 16 + this.i)) * 0.08 : 0);
    m.rotation.set(0, Math.atan2(away.x, away.z), reach ? Math.sin(clock * 30 + this.i) * 0.06 : 0);
    m.scale.setScalar(scale);
    m.children.forEach((c, k) => {
      const s = k % 2 ? 1 : -1;
      if (c.name === "arm") c.rotation.z = s * (reach || !busy ? -0.55 : 0.25);
      if (c.name === "arm") c.rotation.x = reach ? 2.7 + Math.sin(clock * 24 + k) * 0.18 : busy ? Math.sin(clock * 16 + this.i) * 0.9 * s : 2.6 + Math.sin(clock * 9 + k) * 0.4;
      if (c.name === "leg") c.rotation.x = reach ? 0.5 * s + Math.sin(clock * 20) * 0.3 * s : walk ? Math.sin(clock * 16 + this.i) * -0.9 * s : 0;
    });
    return cut;
  }
}
const facing = (wall: THREE.Object3D) => new THREE.Vector3(0, 0, 1).applyQuaternion(wall.getWorldQuaternion(new THREE.Quaternion()));
export function snowThrower() {
  const g = new THREE.Group(), arm = limb("throw", 0.36, 1.35, 0, join(part(tube, "#5a3824", [0.05, 0.3, 0], [0.035, 0.62, 0.035], [0, 0, -0.15]), part(ball, "#f4f4ff", [0.1, 0.68, 0], 0.15)));
  g.add(limb("body", 0, 0, 0, snowman), arm);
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
    const turn = HELPERS[1].turn, m = this.mesh, away = facing(wall), before = this.time;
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
const POLAR = "#f7f3ee";
export function polarBear() {
  const g = new THREE.Group();
  g.add(limb("body", 0, 0, 0, join(
    part(turned([0, 0.3], [0.62, 0.42], [0.86, 0.95], [0.78, 1.6], [0.55, 2.15], [0.34, 2.4], [0, 2.45]), POLAR, [0, 0, 0]), part(ball, "#ffffff", [0, 1.15, 0.36], [0.6, 0.72, 0.52]),
    part(ball, POLAR, [0, 2.72, 0.06], [0.5, 0.45, 0.47]), part(ball, "#ffffff", [0, 2.6, 0.46], [0.24, 0.19, 0.22]), part(ball, "#2b2028", [0, 2.68, 0.65], [0.085, 0.062, 0.05]),
    ...[-1, 1].flatMap((s) => [part(ball, "#2b2028", [s * 0.19, 2.84, 0.44], 0.045), part(ball, POLAR, [s * 0.36, 3.08, -0.02], [0.15, 0.15, 0.09]), part(ball, "#e8b7ae", [s * 0.36, 3.08, 0.05], [0.085, 0.085, 0.045])]),
    part(ring, "#c9302a", [0, 2.28, 0.02], [0.45, 0.45, 0.6], [Math.PI / 2, 0, 0]), part(soft(0.24, 0.8, 0.1, 0.04), "#c9302a", [0.26, 1.88, 0.62], 1, [-0.12, 0, 0.14]), part(ball, POLAR, [0, 0.72, -0.8], 0.17),
  )));
  for (const s of [-1, 1]) {
    g.add(limb("arm", s * 0.62, 1.98, 0.08, join(part(new THREE.CapsuleGeometry(0.23, 0.72, 6, 18), POLAR, [0, -0.42, 0]), part(ball, POLAR, [0, -0.95, 0.03], [0.27, 0.24, 0.27]), ...[-1, 0, 1].map((k) => part(cone, "#3a3038", [k * 0.13, -1.16, 0.16], [0.04, 0.2, 0.04], [Math.PI, 0, 0])))));
    g.add(limb("leg", s * 0.42, 0.42, 0.05, join(part(ball, POLAR, [0, 0, 0], [0.34, 0.42, 0.36]), part(ball, POLAR, [0, -0.27, 0.22], [0.3, 0.17, 0.42]))));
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
    const turn = HELPERS[2].turn, m = this.mesh, away = facing(wall), scale = Math.min(1.25, Math.max(0.5, size * 0.12)), before = Math.min(1, Math.max(0, (this.time / turn - 0.62) / 0.16));
    if (busy) this.time += dt;
    else this.time = 0;
    if (this.time >= turn) { this.time = 0; this.x = 0.2 + Math.random() * 0.6; this.way = Math.random() < 0.5 ? -1 : 1; }
    const t = this.time / turn, now = Math.min(1, Math.max(0, (t - 0.62) / 0.16)), spot = wall.localToWorld(new THREE.Vector3(this.x - 0.5, -0.5, 0)).addScaledVector(away, busy ? 1.5 * scale : 3.4);
    spot.y = 0;
    const gap = spot.sub(m.position), walk = gap.length() > 0.25;
    m.position.addScaledVector(gap, Math.min(1, dt * 3.2)).setY(0);
    m.rotation.set(0, Math.atan2(-away.x, -away.z), walk ? Math.sin(clock * 9) * 0.07 : 0);
    m.scale.setScalar(scale);
    const [, armA, legA, armB, legB] = m.children, hit = this.way > 0 ? armA : armB, rest = this.way > 0 ? armB : armA;
    hit.rotation.set(t > 0.4 && t < 0.62 ? -2.9 : t < 0.8 && t >= 0.62 ? -2.9 + now * 2.2 : -0.15, 0, t > 0.4 && t < 0.8 ? this.way * (now - 0.5) * 0.9 : 0);
    rest.rotation.set(busy ? -0.35 + (walk ? Math.sin(clock * 9) * 0.4 : 0) : -2.6 + Math.sin(clock * 7) * 0.3, 0, 0);
    legA.rotation.x = walk ? Math.sin(clock * 9) * 0.5 : 0;
    legB.rotation.x = -legA.rotation.x;
    if (now <= before) return [];
    // From high on one side to low on the other.
    const reach = Math.min(0.45, 4.6 / size), top = Math.min(0.92, 6.6 / size), at = (k: number, lane: number): [number, number] => [this.x + this.way * (k - 0.5) * reach + lane * 0.09, top - k * reach * 1.1 + lane * 0.05];
    return [-1, 0, 1].map((lane) => [...at(before, lane), ...at(now, lane), 0.75]);
  }
}
export type Worker = ElfWorker | SnowWorker | BearWorker;
/** One picture of each helper for the wheel. Elves look the other way, so they turn around first. */
export const portraits = () => { const e = new THREE.Group(), little = elf(1); little.rotation.y = Math.PI; e.add(little); return [e, snowThrower(), polarBear()]; };
