import * as THREE from "three";
import { PARTS, TOOLS, type Tool } from "./rules";
import { holly } from "./tools";
import { ball, cone, join, painted, part, soft, tube, turned } from "./world";

/** The parts that upgrades bolt on your tools. All places are metres, seen from the point where the hand holds the tool; -z is the front. */
type At = [number, number, number];
type Geo = THREE.BufferGeometry;
/** Paint takes light, glow shines by itself. `on` hangs the part on a moving piece of the tool. */
type Piece = { paint?: Geo[]; glow?: Geo[]; on?: string };
const GOLD = "#f4b52f", RED = "#dd2a24", CREAM = "#fff6ea", ICE = "#a9e2ff", DARK = "#3a3540", QUARTER = Math.PI / 2;
const LAMPS = ["#ff4a3c", "#ffd23c", "#4be37a", "#5ab8ff"];
const both = <T,>(f: (s: number) => T[]) => [-1, 1].flatMap(f);
/** A golden ring around the barrel. */
const hoop = (y: number, z: number, r: number, thick = 0.011, color = GOLD, x = 0) => part(new THREE.TorusGeometry(r, thick, 10, 40), color, [x, y, z], 1, [0, 0, 0], 0.2);
const lamps = (r: number, ...at: At[]): Piece => ({ glow: at.map((p, i) => part(ball, LAMPS[i % 4], p, r, [0, 0, 0], 0)), paint: at.length < 2 ? [] : [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(at.map((p) => new THREE.Vector3(...p))), at.length * 5, r * 0.28, 6), "#1f5a33")] });
/** A rounded star or a snowflake that looks along z. */
const star = (at: At, r: number, turn: At = [0, 0, 0], color = GOLD) => {
  const s = new THREE.Shape();
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? r * 0.5 : r; s[i ? "lineTo" : "moveTo"](Math.sin(a) * q, Math.cos(a) * q); }
  return part(new THREE.ExtrudeGeometry(s, { depth: r * 0.16, bevelSize: r * 0.14, bevelThickness: r * 0.14, bevelSegments: 2 }), color, at, 1, turn, 0.2);
};
export const flake = (at: At, r: number, turn: At = [0, 0, 0], color = ICE) => {
  const arms = Array.from({ length: 6 }, (_, i) => join(part(soft(r * 0.17, r, r * 0.17, r * 0.05, 1), color, [0, r / 2, 0], 1, [0, 0, 0], 0), ...[-1, 1].map((s) => part(soft(r * 0.13, r * 0.42, r * 0.15, r * 0.04, 1), color, [s * r * 0.15, r * 0.7, 0], 1, [0, 0, -s * 0.8], 0))).rotateZ((i * Math.PI) / 3));
  return part(join(...arms), color, at, 1, turn, 0.15);
};
const jingleBell = (at: At, r: number) => [part(turned([0, 1], [0.35, 0.95], [0.6, 0.55], [0.72, -0.2], [1, -0.75], [0.9, -0.85], [0, -0.7]), GOLD, at, r, [0, 0, 0], 0.3), part(ball, "#a8691a", [at[0], at[1] - r * 0.95, at[2]], r * 0.32), part(new THREE.TorusGeometry(r * 0.25, r * 0.09, 6, 16), "#c98a1c", [at[0], at[1] + r * 1.15, at[2]])];
const gem = (at: At, r: number, turn: At = [0, 0, 0], color = "#ff2b4e"): Piece => ({ glow: [part(new THREE.IcosahedronGeometry(r, 0), color, at, [1, 1, 0.7], turn, 0.55)], paint: [part(new THREE.TorusGeometry(r * 1.08, r * 0.25, 8, 28), GOLD, at, 1, turn, 0.2)] });
/** A cone between two places. */
const spike = (from: At, to: At, r: number, color: string) => {
  const a = new THREE.Vector3(...from), d = new THREE.Vector3(...to).sub(a);
  return part(cone, color, [0, 0, 0], [r, d.length(), r], [0, 0, 0], 0.25).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())).translate(...a.addScaledVector(d, 0.5).toArray());
};
/** Spikes around a mouth that looks forward. */
const crown = (y: number, z: number, r: number, n: number, long: number, colors: string[]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return spike([Math.cos(a) * r, y + Math.sin(a) * r, z], [Math.cos(a) * r * 1.35, y + Math.sin(a) * r * 1.35, z - long], long * 0.24, colors[i % colors.length]); });
const candy = (from: At, to: At, r: number) => { const n = 7, a = new THREE.Vector3(...from), b = new THREE.Vector3(...to); return Array.from({ length: n }, (_, i) => part(new THREE.TubeGeometry(new THREE.LineCurve3(a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n)), 1, r, 14), i % 2 ? CREAM : RED, [0, 0, 0], 1, [0, 0, 0], 0.1)); };
/** Two pipes with golden mouths and a fire inside. */
const exhausts = (x: number, y: number, z: number, r: number): Piece => ({ paint: both((s) => [...candy([s * x, y, z], [s * x * 1.25, y + r * 5, z + r * 5], r), part(new THREE.TorusGeometry(r, r * 0.32, 8, 22), GOLD, [s * x * 1.25, y + r * 5, z + r * 5], 1, [-Math.PI / 4, 0, 0])]), glow: both((s) => [part(ball, "#ff9a2e", [s * x * 1.25, y + r * 5, z + r * 5], r * 0.85, [0, 0, 0], 0)]) });
/** Glowing tanks at the sides. */
const tanks = (x: number, y: number, z: number, r: number, long: number, color: string): Piece => ({ glow: both((s) => [part(new THREE.CapsuleGeometry(r, long, 6, 18), color, [s * x, y, z], 1, [QUARTER, 0, 0], 0.45)]), paint: both((s) => [-0.5, 0, 0.5].map((k) => part(new THREE.TorusGeometry(r * 1.06, r * 0.2, 8, 26), GOLD, [s * x, y, z + k * long], 1, [0, 0, 0], 0.2))) });
const scope = (x: number, y: number, z: number, r: number, long: number): Piece => ({ paint: [part(tube, DARK, [x, y, z], [r * 0.72, long, r * 0.72], [QUARTER, 0, 0], 0.2), ...[-0.5, 0.5].map((k) => part(new THREE.CylinderGeometry(r, r * 0.85, long * 0.24, 24, 1, true), DARK, [x, y, z + k * long], 1, [-QUARTER, 0, 0], 0.2)), hoop(y, z - long * 0.62, r, r * 0.16, GOLD, x), hoop(y, z + long * 0.62, r, r * 0.16, GOLD, x), part(soft(r * 0.7, r * 1.5, long * 0.35, 0.004), GOLD, [x, y - r * 1.2, z])], glow: [part(ball, "#ff5a4a", [x, y, z + long * 0.5], [r * 0.9, r * 0.9, r * 0.2], [0, 0, 0], 0.4)] });
/** Golden wings at the sides, made of three feathers each. */
const wings = (x: number, y: number, z: number, size: number): Geo[] => both((s) => [0, 1, 2].map((i) => part(ball, i % 2 ? CREAM : GOLD, [s * (x + size * (0.42 - i * 0.07)), y + size * (0.42 - i * 0.24), z + size * (0.3 + i * 0.1)], [size * 0.1, size * (0.58 - i * 0.1), size * 0.17], [0.55 + i * 0.12, 0, -s * (0.75 + i * 0.28)], 0.25)));
/** Stars that stand in a ring around the tool. */
const stars = (y: number, z: number, r: number, n: number, size: number, flat = false): Piece => ({ glow: Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.3; return flat ? star([Math.sin(a) * r, y, z + Math.cos(a) * r], size, [0, a, 0], "#ffd860") : star([Math.sin(a) * r, y + Math.cos(a) * r, z], size, [0, 0, -a], "#ffd860"); }), paint: [part(new THREE.TorusGeometry(r, size * 0.16, 8, 48), GOLD, [0, y, z], 1, flat ? [QUARTER, 0, 0] : [0, 0, 0], 0.2)] });
const leaves = (at: At, size: number, turn: At = [0, 0, 0]) => join(holly(0, 0, 0, 0.9), holly(0, 0, 0, -0.9), ...[[0, 0.04], [-0.05, -0.03], [0.05, -0.03]].map(([x, y]) => part(ball, "#e02a22", [x, y, 0.06], 0.05))).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(size, size, size)));
const rocketAt = ([x, y, z]: At, r: number) => [part(tube, CREAM, [x, y, z], [r, 0.2, r], [QUARTER, 0, 0], 0.2), spike([x, y, z - 0.1], [x, y, z - 0.1 - r * 2.6], r * 1.25, RED), hoop(y, z - 0.02, r, r * 0.25, RED, x), hoop(y, z + 0.07, r, r * 0.25, GOLD, x), ...[0, 1, 2].map((i) => part(soft(r * 0.2, r * 1.3, 0.06, 0.004, 1), RED, [x + Math.sin(i * 2.094) * r * 1.3, y + Math.cos(i * 2.094) * r * 1.3, z + 0.08], 1, [0, 0, -i * 2.094]))];
const arc = (n: number, f: (k: number) => At) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

/** In the order of PARTS in rules.ts. */
const KIT: Record<Tool["id"], () => Piece[]> = {
  // The glove is small, and its own scale of 1.75 comes on top.
  hands: () => {
    const row = [[-0.0415, 0.02, 0.004], [-0.0138, 0.026, -0.002], [0.0138, 0.024, 0.003], [0.0395, 0.017, 0.014]] as At[];
    return [
      { paint: row.map((p) => part(ball, GOLD, p, [0.0115, 0.009, 0.0115], [0, 0, 0], 0.2)) }, { paint: row.flatMap(([x, y, z]) => [spike([x, y + 0.004, z - 0.002], [x, y + 0.024, z - 0.04], 0.0075, RED), spike([x, y + 0.0145, z - 0.0215], [x, y + 0.0245, z - 0.0405], 0.0042, CREAM)]) },
      { glow: [flake([0, 0.036, 0.045], 0.02, [-QUARTER, 0, 0])], paint: [part(new THREE.CylinderGeometry(0.025, 0.027, 0.006, 28), GOLD, [0, 0.031, 0.045], 1, [0, 0, 0], 0.2)] }, lamps(0.0062, ...arc(9, (k) => [Math.cos(k * Math.PI) * 0.055, 0.004 + Math.sin(k * Math.PI) * 0.04, 0.085])),
      { paint: [-0.04, 0, 0.04].flatMap((x) => jingleBell([x, 0.04 - Math.abs(x) * 0.35, 0.115], 0.012)) }, { paint: [leaves([0.03, 0.045, 0.078], 0.1, [-1.1, 0, -0.3])] },
      { paint: row.slice(0, 4).map(([x, y, z]) => part(soft(0.02, 0.008, 0.032, 0.004), GOLD, [x * 0.95, y + 0.006, z + 0.024], 1, [0.12, 0, -x * 6], 0.25)) }, gem([0, 0.042, 0.045], 0.015, [-QUARTER, 0, 0]), { paint: wings(0.035, 0.02, 0.07, 0.1) }, stars(0.004, 0.11, 0.072, 9, 0.012),
    ];
  },
  scissors: () => {
    const edge = (f: (s: number) => Piece): Piece => ({ ...f(1), on: "blade" });
    return [
      edge((s) => ({ paint: [0.08, 0.12, 0.16, 0.2, 0.24, 0.28].map((z, i) => spike([-s * 0.04 + s * z * 0.03, s * 0.011, -z], [-s * 0.075 + s * z * 0.03, s * 0.011, -z - 0.018], 0.013, i % 2 ? CREAM : RED)) })), edge((s) => ({ paint: [part(soft(0.013, 0.014, 0.27, 0.005), GOLD, [-s * 0.012, s * 0.024, -0.2], 1, [0, -s * 0.03, 0], 0.2)] })),
      edge((s) => ({ paint: [spike([-s * 0.004, s * 0.011, -0.33], [s * 0.004, s * 0.011, -0.52], 0.024, "#e8edf6"), part(new THREE.TorusGeometry(0.02, 0.006, 8, 20), GOLD, [-s * 0.004, s * 0.011, -0.345])] })), { ...lamps(0.009, ...arc(7, (k) => [-0.012, 0.034, -0.05 - k * 0.26])), on: "blade" },
      edge((s) => ({ paint: [part(soft(0.045, 0.012, 0.24, 0.005), "#d3d8e2", [-s * 0.075, s * 0.011 + 0.004, -0.14], 1, [0, s * 0.35, 0]), spike([-s * 0.115, s * 0.011 + 0.004, -0.24], [-s * 0.15, s * 0.011 + 0.004, -0.36], 0.022, "#e8edf6")] })), { paint: both((s) => jingleBell([s * 0.05, -0.05, 0.01], 0.022)) },
      gem([0, 0.052, 0], 0.024, [-QUARTER, 0, 0]), { paint: [leaves([0, 0.045, 0.05], 0.2, [-1.1, 0, 0])] }, { paint: wings(0.03, 0.03, 0.02, 0.17) }, stars(0.045, 0, 0.085, 8, 0.02, true),
    ];
  },
  saw: () => [
    { paint: [...both((s) => [part(soft(0.012, 0.028, 0.34, 0.005), GOLD, [s * 0.02, -0.011, -0.62], 1, [0, 0, 0], 0.2), star([s * 0.024, -0.011, -0.82], 0.035, [0, QUARTER, 0])])], on: "bar" }, exhausts(0.06, 0.14, -0.2, 0.026), lamps(0.014, ...arc(9, (k) => [0.135 * Math.cos(k * Math.PI), 0.16 + 0.03 * Math.sin(k * Math.PI), -0.34 + 0.02 * Math.sin(k * 9)])),
    { paint: both((s) => [part(soft(0.02, 0.13, 0.42, 0.01), "#dfe4ee", [s * 0.085, -0.011, -0.55]), part(soft(0.024, 0.04, 0.36, 0.008), RED, [s * 0.085, -0.011, -0.54]), ...Array.from({ length: 7 }, (_, i) => spike([s * 0.085, 0.052, -0.38 - i * 0.055], [s * 0.085, 0.09, -0.4 - i * 0.055], 0.018, i % 2 ? CREAM : GOLD))]) },
    { paint: [part(tube, "#b8c0d0", [0, 0.2, -0.27], [0.06, 0.09, 0.06], [QUARTER, 0, 0], 0.3), hoop(0.2, -0.32, 0.06, 0.012), ...Array.from({ length: 6 }, (_, i) => part(soft(0.012, 0.1, 0.02, 0.004), DARK, [0, 0.2, -0.32], 1, [0, 0, (i * Math.PI) / 6]))], glow: [part(ball, "#ff8a2e", [0, 0.2, -0.325], 0.02, [0, 0, 0], 0)] }, { paint: both((s) => [...jingleBell([s * 0.16, 0.06, -0.33], 0.032), ...jingleBell([s * 0.16, -0.08, -0.33], 0.026)]) },
    tanks(0.165, 0.03, -0.17, 0.04, 0.14, "#ff7a3c"), { paint: crown(0, -0.36, 0.11, 10, 0.12, [RED, CREAM]) }, { paint: wings(0.13, 0.12, -0.14, 0.24) }, stars(0.0, -0.4, 0.2, 10, 0.03),
  ],
  cane: () => {
    const hook = (k: number, r: number): At => { const a = Math.PI * (1 - k); return [0.128 + Math.cos(a) * r, 0.44 + Math.sin(a) * r, 0]; };
    const list: Piece[] = [
      { paint: [0.08, 0.27, 0.4].map((y) => part(new THREE.TorusGeometry(0.056, 0.012, 10, 34), GOLD, [0, y, 0], 1, [QUARTER, 0, 0], 0.2)) }, { paint: arc(7, (k) => [k, 0, 0]).map(([k], i) => spike(hook(k, 0.17), hook(k, 0.255), 0.022, i % 2 ? CREAM : GOLD)) }, lamps(0.013, ...arc(12, (k) => [Math.cos(k * 14) * 0.062, 0.08 + k * 0.33, Math.sin(k * 14) * 0.062])),
      { glow: [star([0.255, 0.35, 0], 0.075, [0, 0, 0], "#ffd860")] }, { paint: [[0.13, 0.4, 0.07], [0.04, 0.42, 0.075], [0.2, 0.41, 0.07]].flatMap((p) => jingleBell(p as At, 0.027)) }, { paint: [...candy([0, 0.1, -0.05], [-0.2, 0.42, -0.05], 0.036), part(new THREE.TorusGeometry(0.07, 0.034, 10, 24, Math.PI), RED, [-0.27, 0.42, -0.05], 1, [0, 0, 0.1]), part(new THREE.TorusGeometry(0.057, 0.018, 8, 20), GOLD, [-0.02, 0.14, -0.05], 1, [QUARTER, 0, 0])] },
      { paint: [leaves([0, 0.2, 0.09], 0.42)] }, gem([0, 0.33, 0.07], 0.035), { paint: wings(0.05, 0.22, -0.02, 0.24) }, stars(0.3, 0, 0.17, 9, 0.028, true),
    ];
    return list.map((p) => ({ ...p, on: "cane" }));
  },
  deer: () => [
    { paint: [hoop(0.181, -0.27, 0.115, 0.018), hoop(0.181, -0.31, 0.1, 0.012), hoop(0.181, -0.23, 0.118, 0.012, RED)] }, lamps(0.012, ...arc(9, (k) => [0.1 * Math.cos(k * Math.PI), 0.275 + 0.012 * Math.sin(k * Math.PI), -0.05])),
    { paint: both((s) => [spike([s * 0.145, 0.17, -0.22], [s * 0.14, 0.17, -0.5], 0.05, "#f27a14"), part(ball, "#f27a14", [s * 0.145, 0.17, -0.21], [0.05, 0.05, 0.035]), hoop(0.17, -0.23, 0.052, 0.009, GOLD, s * 0.145), ...[-0.3, 0, 0.3].map((a) => spike([s * 0.145, 0.17, -0.19], [s * 0.145 + a * 0.1, 0.23, -0.12], 0.013, "#3f9b41"))]) }, { paint: both((s) => [...jingleBell([s * 0.11, 0.05, -0.18], 0.028), ...jingleBell([s * 0.11, 0.06, -0.06], 0.024)]) },
    scope(0, 0.34, -0.09, 0.035, 0.17), tanks(0.13, 0.22, -0.09, 0.03, 0.1, "#ff7a3c"), { paint: [leaves([-0.1, 0.19, -0.02], 0.26, [0, -0.9, 0])] }, exhausts(0.07, 0.24, 0, 0.022), { paint: wings(0.1, 0.24, -0.06, 0.22) }, { paint: crown(0.181, -0.29, 0.125, 12, 0.13, [RED, CREAM]) },
  ],
  snow: () => [
    { paint: [hoop(0.181, -0.47, 0.112, 0.016), hoop(0.181, -0.3, 0.075, 0.012), hoop(0.181, -0.1, 0.108, 0.013)] }, { glow: crown(0.181, -0.46, 0.125, 10, 0.14, [ICE, "#e9f8ff"]) }, lamps(0.013, ...arc(11, (k) => [Math.cos(k * 6.283) * 0.128, 0.375, -0.111 + Math.sin(k * 6.283) * 0.128])),
    { paint: both((s) => [part(tube, "#3a78c9", [s * 0.13, 0.13, -0.27], [0.035, 0.3, 0.035], [QUARTER, 0, 0], 0.2), hoop(0.13, -0.42, 0.038, 0.011, GOLD, s * 0.13), part(tube, "#12203a", [s * 0.13, 0.13, -0.421], [0.028, 0.004, 0.028], [QUARTER, 0, 0], 0)]) }, tanks(0.14, 0.22, -0.08, 0.036, 0.12, "#6fd0ff"),
    { glow: [flake([-0.13, 0.17, -0.15], 0.06, [0, -QUARTER, 0]), flake([0, 0.33, 0.03], 0.05)] }, scope(-0.13, 0.33, -0.12, 0.032, 0.16), { paint: [leaves([0, 0.24, 0.02], 0.26)] }, { paint: wings(0.11, 0.24, -0.05, 0.24) }, stars(0.181, -0.38, 0.17, 10, 0.028),
  ],
  rocket: () => [
    { paint: [hoop(0.195, -0.37, 0.118, 0.017), hoop(0.195, -0.12, 0.106, 0.012), hoop(0.195, 0.05, 0.106, 0.012)] }, { paint: both((s) => rocketAt([s * 0.165, 0.17, -0.2], 0.042)) }, lamps(0.013, ...arc(11, (k) => [Math.sin(k * 16) * 0.107, 0.195 + Math.cos(k * 16) * 0.107, -0.3 + k * 0.36])), scope(-0.1, 0.35, -0.1, 0.035, 0.17), { paint: crown(0.195, -0.36, 0.13, 12, 0.12, [RED, CREAM]) },
    { paint: [-0.07, 0.07].flatMap((x) => rocketAt([x, 0.345, -0.24], 0.036)) }, tanks(0.14, 0.11, 0.06, 0.032, 0.12, "#ff7a3c"), { paint: [leaves([-0.05, 0.3, 0.12], 0.26, [-0.3, 0, 0])] }, { paint: wings(0.12, 0.24, 0.02, 0.24) }, stars(0.195, -0.33, 0.18, 10, 0.03),
  ],
  // In the size of the real engine, whose nose looks along +x.
  train: () => {
    const list: Piece[] = [
      { paint: [part(soft(0.16, 0.5, 1.25, 0.05), GOLD, [1.62, 0.36, 0], 1, [0, 0, -0.35]), ...[-0.45, -0.15, 0.15, 0.45].map((z, i) => spike([1.6, 0.25, z], [2.05, 0.1, z], 0.1, i % 2 ? CREAM : RED))] }, lamps(0.085, ...arc(10, (k) => [-0.78 + Math.cos(k * 6.283) * 0.56, 2.1, Math.sin(k * 6.283) * 0.6])), { paint: [part(tube, DARK, [0.05, 1.7, 0], [0.16, 0.8, 0.16]), part(cone, RED, [0.05, 2.15, 0], [0.32, 0.4, 0.32], [Math.PI, 0, 0]), part(new THREE.TorusGeometry(0.31, 0.05, 8, 26), GOLD, [0.05, 2.34, 0], 1, [QUARTER, 0, 0])] },
      { paint: both((s) => [...jingleBell([0.45, 1.05, s * 0.6], 0.19), ...jingleBell([0.95, 1.05, s * 0.58], 0.16)]) }, { paint: both((s) => [...candy([-0.2, 0.9, s * 0.55], [-1.2, 1.5, s * 0.85], 0.12), part(new THREE.TorusGeometry(0.13, 0.05, 8, 20), GOLD, [-1.2, 1.5, s * 0.85], 1, [0, QUARTER, 0])]), glow: both((s) => [part(ball, "#ff9a2e", [-1.22, 1.51, s * 0.85], 0.11, [0, 0, 0], 0)]) }, { paint: [leaves([1.35, 1.0, 0], 1.5, [0, QUARTER, 0])] },
      { glow: [star([1.5, 1.35, 0], 0.32, [0, QUARTER, 0], "#ffd860")] }, { glow: both((s) => [part(new THREE.CapsuleGeometry(0.16, 0.7, 6, 18), "#ff7a3c", [0.35, 1.5, s * 0.42], 1, [0, 0, QUARTER], 0.45)]), paint: both((s) => [0.05, 0.65].map((x) => part(new THREE.TorusGeometry(0.17, 0.04, 8, 24), GOLD, [x, 1.5, s * 0.42], 1, [0, QUARTER, 0]))) }, { paint: wings(0.45, 1.4, 0, 1.2).map((g) => g.rotateY(-QUARTER)) }, stars(2.35, 0, 0.75, 9, 0.16, true),
    ];
    const turn = new THREE.Matrix4().makeScale(0.17, 0.17, 0.17).multiply(new THREE.Matrix4().makeRotationY(QUARTER + 0.55));
    list[9].glow!.concat(list[9].paint!).forEach((g) => g.translate(-0.78, 0, 0));
    return list.map((p) => ({ paint: p.paint?.map((g) => g.applyMatrix4(turn)), glow: p.glow?.map((g) => g.applyMatrix4(turn)), on: "toy" }));
  },
  sleigh: () => {
    const round = (y: number, r: number, n: number, f: (at: At, a: number, i: number) => Geo[]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.25; return f([Math.sin(a) * r, y, Math.cos(a) * r], a, i); }).flat(), rim = (y: number, r: number, thick: number, color = GOLD) => part(new THREE.TorusGeometry(r, thick, 10, 48), color, [0, y, 0], 1, [QUARTER, 0, 0], 0.2);
    return [
      { paint: [rim(-0.43, 0.165, 0.018), rim(-0.25, 0.088, 0.01, RED)] }, { paint: round(-0.47, 0.17, 7, (at) => jingleBell(at, 0.026)) }, lamps(0.012, ...arc(13, (k) => [Math.sin(k * 6.283) * 0.118, -0.34, Math.cos(k * 6.283) * 0.118])), { glow: round(-0.385, 0.142, 5, (at, a) => [flake(at, 0.036, [0.3, a, 0], "#ffffff")]) }, { glow: round(-0.29, 0.1, 5, (at, a) => [part(new THREE.IcosahedronGeometry(0.02, 0), "#ff2b4e", at, 1, [0, a, 0], 0.5)]) },
      { paint: [rim(-0.4, 0.185, 0.013, RED), rim(-0.44, 0.195, 0.015)] }, { paint: [leaves([0, -0.1, 0.12], 0.3)] }, { paint: round(-0.43, 0.2, 12, ([x, y, z], _, i) => [spike([x, y, z], [x * 1.4, y - 0.05, z * 1.4], 0.02, i % 2 ? CREAM : RED)]) }, { paint: wings(0.08, -0.16, 0, 0.26) }, stars(-0.1, 0, 0.2, 9, 0.03, true),
    ];
  },
};

/** Hangs all parts on the tools, hidden. The returned function shows as many as the level says and gives back the newest ones. */
export function bolt(models: THREE.Group[]) {
  const paint = painted(0.3), shine = new THREE.MeshBasicMaterial({ vertexColors: true }), sets: (THREE.Object3D[][] | undefined)[] = [];
  /** Parts are only built for tools that need them. */
  const build = (i: number) => {
    const id = TOOLS[i].id, model = models[i], at: At = model.userData.at;
    return (sets[i] = KIT[id]().map((p) => {
      const homes = id === "hands" ? [model.children[0]] : p.on ? model.children.filter((c) => c.name === p.on) : [model];
      return homes.flatMap((home, side) => [[p.paint, paint], [p.glow, shine]].flatMap(([list, material]) => {
        if (!(list as Geo[] | undefined)?.length) return [];
        const g = join(...(list as Geo[]).map((x) => (x.index ? x.toNonIndexed() : x)));
        // The second blade is a mirror of the first.
        if (side) g.scale(-1, -1, 1);
        const mid = new THREE.Vector3();
        g.computeBoundingBox();
        g.boundingBox!.getCenter(mid);
        // Around its own middle, so a new part can pop up in its place.
        const m = new THREE.Mesh(g.translate(-mid.x, -mid.y, -mid.z), material as THREE.Material);
        m.position.copy(mid);
        if (home === model) m.position.add(new THREE.Vector3(...at));
        m.visible = false;
        home.add(m);
        return [m];
      }));
    }));
  };
  return (i: number, level: number) => {
    // The whole tool grows a little, too.
    models[i].scale.setScalar(1 + Math.min(level, 10) * 0.015);
    if (!level && !sets[i]) return [];
    const parts = sets[i] ?? build(i);
    parts.forEach((p, k) => p.forEach((m) => { m.visible = k < level; m.scale.setScalar(1); }));
    return parts[level - 1] ?? [];
  };
}
