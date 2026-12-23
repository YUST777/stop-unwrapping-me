import * as THREE from "three";
import { TOOLS, type Tool } from "./rules";
import { ball, cone, join, painted, part, soft, tube, turned } from "./world";

/** The parts that upgrades bolt on your tools. All places are metres, seen from the point where the hand holds the tool; -z is the front. */
type At = [number, number, number];
type Geo = THREE.BufferGeometry;
/** Paint takes light, glow shines by itself. `on` hangs the part on a moving piece of the tool. */
type Piece = { paint?: Geo[]; glow?: Geo[]; on?: string };
const GOLD = "#f4b52f", RED = "#dd2a24", CREAM = "#fff6ea", ICE = "#a9e2ff", DARK = "#3a3540", QUARTER = Math.PI / 2;
const STEEL = "#aab3c4";
const bellAt = (at: At, r: number) => [part(turned([0, 1], [0.35, 0.95], [0.6, 0.55], [0.72, -0.2], [1, -0.75], [0.9, -0.85], [0, -0.7]), GOLD, at, r, [0, 0, 0], 0.3), part(ball, "#a8691a", [at[0], at[1] - r * 0.95, at[2]], r * 0.32)];
const both = <T,>(f: (s: number) => T[]) => [-1, 1].flatMap(f);
/** A golden ring around the barrel. */
const hoop = (y: number, z: number, r: number, thick = 0.011, color = GOLD, x = 0) => part(new THREE.TorusGeometry(r, thick, 10, 40), color, [x, y, z], 1, [0, 0, 0], 0.2);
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
const rocketAt = ([x, y, z]: At, r: number) => [part(tube, CREAM, [x, y, z], [r, 0.2, r], [QUARTER, 0, 0], 0.2), spike([x, y, z - 0.1], [x, y, z - 0.1 - r * 2.6], r * 1.25, RED), hoop(y, z - 0.02, r, r * 0.25, RED, x), hoop(y, z + 0.07, r, r * 0.25, GOLD, x), ...[0, 1, 2].map((i) => part(soft(r * 0.2, r * 1.3, 0.06, 0.004, 1), RED, [x + Math.sin(i * 2.094) * r * 1.3, y + Math.cos(i * 2.094) * r * 1.3, z + 0.08], 1, [0, 0, -i * 2.094]))];
/** A fan that sucks in air at the back, where you see it. */
const turbo = (y: number, z: number, r: number): Piece => ({ paint: [part(new THREE.CylinderGeometry(r, r * 0.8, r * 1.1, 30, 1, true), STEEL, [0, y, z - r * 0.4], 1, [QUARTER, 0, 0], 0.3), part(new THREE.CylinderGeometry(r * 0.94, r * 0.94, 0.004, 30), "#17141d", [0, y, z - r * 0.35], 1, [QUARTER, 0, 0], 0), hoop(y, z + r * 0.15, r, r * 0.13), ...Array.from({ length: 7 }, (_, i) => part(soft(r * 0.3, r * 1.7, r * 0.08, 0.002), "#dfe4ee", [0, y, z - r * 0.1], 1, [0, 0.5, (i * Math.PI) / 7], 0))], glow: [part(ball, "#6fe3ff", [0, y, z], r * 0.24, [0, 0, 0], 0)] });
/** Thick steel at the mouth, with slots that let the fire out. */
const brake = (y: number, z: number, r: number): Piece => ({ paint: [part(turned([r * 0.92, 0], [r * 1.2, 0.012], [r * 1.24, 0.05], [r * 1.12, 0.1], [r, 0.115]), STEEL, [0, y, z], 1, [QUARTER, 0, 0], 0.3), hoop(y, z + 0.012, r * 1.16, r * 0.09), hoop(y, z + 0.1, r * 1.06, r * 0.07), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return part(soft(r * 0.3, r * 0.16, 0.036, 0.004), "#17141d", [Math.cos(a) * r * 1.21, y + Math.sin(a) * r * 1.21, z + 0.052], 1, [0, 0, a + QUARTER], 0); })] });
const fins = (y: number, z: number, r: number, n = 5, gap = 0.024): Piece => ({ paint: Array.from({ length: n }, (_, i) => part(new THREE.TorusGeometry(r, 0.0075, 6, 44), i % 2 ? DARK : STEEL, [0, y, z + (i - (n - 1) / 2) * gap], [1, 1, 1.1], [0, 0, 0], 0.2)) });
/** Two small barrels under the big one. */
const barrels = (x: number, y: number, z: number, r: number, long: number, color = STEEL): Piece => ({ paint: both((s) => [part(tube, color, [s * x, y, z], [r, long, r], [QUARTER, 0, 0], 0.25), hoop(y, z - long / 2, r * 1.06, r * 0.28, GOLD, s * x), hoop(y, z + long * 0.3, r * 1.06, r * 0.2, GOLD, s * x), part(tube, "#17141d", [s * x, y, z - long / 2 - 0.001], [r * 0.78, 0.004, r * 0.78], [QUARTER, 0, 0], 0)]) });
/** Rings that lie around an upright thing. */
const flat = (y: number, r: number, thick: number, color = GOLD) => part(new THREE.TorusGeometry(r, thick, 10, 48), color, [0, y, 0], 1, [QUARTER, 0, 0], 0.2);
const crystals = (y: number, r: number, n: number, long: number, color: string, out = 0.35): Piece => ({ glow: Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.2; return part(new THREE.OctahedronGeometry(1), color, [Math.sin(a) * r, y, Math.cos(a) * r], [long * 0.26, long, long * 0.26], [Math.cos(a) * out, 0, -Math.sin(a) * out], 0.6); }) });
const arc = (n: number, f: (k: number) => At) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));

/** Six working parts for every tool, in the order of PARTS in rules.ts. The levels between them change the coat. */
const KIT: Record<Tool["id"], () => Piece[]> = {
  // The glove is small, and its own scale of 1.75 comes on top.
  hands: () => {
    const row = [[-0.0415, 0.02, 0.004], [-0.0138, 0.026, -0.002], [0.0138, 0.024, 0.003], [0.0395, 0.017, 0.014]] as At[];
    const claw = (long: number, r: number, color: string) => row.map(([x, y, z]) => spike([x, y + 0.004, z - 0.002], [x, y + 0.012 + long * 0.3, z - 0.02 - long], r, color));
    return [
      { paint: [...row.map((p) => part(ball, STEEL, p, [0.0125, 0.0095, 0.0125], [0, 0, 0], 0.2)), part(soft(0.1, 0.007, 0.012, 0.003), DARK, [0, 0.021, 0.013], 1, [0, -0.08, 0])] }, { paint: claw(0.03, 0.0075, "#e4e9f2") },
      { paint: [...row.map(([x, y, z]) => part(soft(0.022, 0.008, 0.032, 0.004), STEEL, [x * 0.95, y + 0.005, z + 0.024], 1, [0.12, 0, -x * 6], 0.25)), part(soft(0.075, 0.009, 0.034, 0.004), STEEL, [0, 0.031, 0.06], 1, [0, 0, 0], 0.25)] },
      gem([0, 0.04, 0.052], 0.015, [-QUARTER, 0, 0], "#46d8ff"), { paint: both((s) => [0, 1].flatMap((i) => [part(tube, STEEL, [s * (0.03 + i * 0.019), 0.05 - i * 0.012, 0.1], [0.009, 0.05, 0.009], [QUARTER, 0, 0]), spike([s * (0.03 + i * 0.019), 0.05 - i * 0.012, 0.076], [s * (0.03 + i * 0.019), 0.05 - i * 0.012, 0.055], 0.0095, RED)])) }, { paint: claw(0.055, 0.0095, "#ffffff") },
    ];
  },
  scissors: () => {
    const edge = (f: (s: number) => Piece): Piece => ({ ...f(1), on: "blade" });
    return [
      edge((s) => ({ paint: [0.08, 0.12, 0.16, 0.2, 0.24, 0.28].map((z) => spike([-s * 0.04 + s * z * 0.03, s * 0.011, -z], [-s * 0.075 + s * z * 0.03, s * 0.011, -z - 0.018], 0.013, STEEL)) })), edge((s) => ({ paint: [part(soft(0.014, 0.015, 0.27, 0.005), DARK, [-s * 0.012, s * 0.024, -0.2], 1, [0, -s * 0.03, 0], 0.2), ...[-0.1, -0.2, -0.3].map((z) => part(ball, GOLD, [-s * 0.012, s * 0.032, z], 0.008))] })),
      edge((s) => ({ paint: [spike([-s * 0.004, s * 0.011, -0.33], [s * 0.004, s * 0.011, -0.52], 0.024, "#e8edf6"), part(new THREE.TorusGeometry(0.02, 0.006, 8, 20), GOLD, [-s * 0.004, s * 0.011, -0.345])] })), edge((s) => ({ paint: [part(soft(0.045, 0.012, 0.24, 0.005), "#d3d8e2", [-s * 0.075, s * 0.011 + 0.004, -0.14], 1, [0, s * 0.35, 0]), spike([-s * 0.115, s * 0.011 + 0.004, -0.24], [-s * 0.15, s * 0.011 + 0.004, -0.36], 0.022, "#e8edf6")] })),
      gem([0, 0.052, 0], 0.024, [-QUARTER, 0, 0], "#46d8ff"), exhausts(0.05, 0.01, 0.01, 0.014),
    ];
  },
  saw: () => [
    { paint: both((s) => [part(soft(0.012, 0.05, 0.36, 0.005), "#dfe4ee", [s * 0.02, -0.011, -0.62], 1, [0, 0, 0], 0.2), ...[-0.5, -0.62, -0.74].map((z) => part(tube, DARK, [s * 0.026, -0.011, z], [0.013, 0.004, 0.013], [0, 0, QUARTER], 0))]), on: "bar" }, exhausts(0.06, 0.14, -0.2, 0.026), turbo(0.2, -0.2, 0.055),
    { paint: both((s) => [part(soft(0.02, 0.13, 0.42, 0.01), "#dfe4ee", [s * 0.085, -0.011, -0.55]), part(soft(0.024, 0.04, 0.36, 0.008), RED, [s * 0.085, -0.011, -0.54]), ...Array.from({ length: 7 }, (_, i) => spike([s * 0.085, 0.052, -0.38 - i * 0.055], [s * 0.085, 0.09, -0.4 - i * 0.055], 0.018, STEEL))]) }, tanks(0.165, 0.03, -0.17, 0.04, 0.14, "#ff7a3c"), { paint: crown(0, -0.36, 0.11, 10, 0.12, [STEEL, "#e4e9f2"]) },
  ],
  cane: () => {
    const hook = (k: number, r: number): At => { const a = Math.PI * (1 - k); return [0.128 + Math.cos(a) * r, 0.44 + Math.sin(a) * r, 0]; };
    const list: Piece[] = [
      { paint: [0.08, 0.27, 0.4].flatMap((y) => [part(new THREE.TorusGeometry(0.057, 0.013, 10, 34), STEEL, [0, y, 0], 1, [QUARTER, 0, 0], 0.2), part(ball, GOLD, [0, y, 0.066], 0.011)]) }, { paint: arc(7, (k) => [k, 0, 0]).map(([k]) => spike(hook(k, 0.17), hook(k, 0.255), 0.022, "#dfe4ee")) },
      { paint: [...candy([0, 0.1, -0.05], [-0.2, 0.42, -0.05], 0.036), part(new THREE.TorusGeometry(0.07, 0.034, 10, 24, Math.PI), RED, [-0.27, 0.42, -0.05], 1, [0, 0, 0.1]), part(new THREE.TorusGeometry(0.057, 0.018, 8, 20), GOLD, [-0.02, 0.14, -0.05], 1, [QUARTER, 0, 0])] },
      { paint: [part(new THREE.TorusGeometry(0.055, 0.014, 8, 26), GOLD, [0.255, 0.38, 0], 1, [QUARTER, 0, 0]), spike([0.255, 0.37, 0], [0.255, 0.2, 0], 0.045, "#e8edf6")] }, gem([0, 0.33, 0.062], 0.035, [0, 0, 0], "#46d8ff"), exhausts(0.06, 0.16, 0.03, 0.017),
    ];
    return list.map((p) => ({ ...p, on: "cane" }));
  },
  bauble: () => [brake(0.14, -0.53, 0.112), barrels(0.165, 0.075, -0.33, 0.032, 0.3), scope(0, 0.345, -0.2, 0.034, 0.17), tanks(0.17, 0.2, -0.1, 0.034, 0.12, "#4be37a"), fins(0.14, -0.42, 0.106, 4), turbo(0.15, 0.06, 0.066)],
  deer: () => [
    { paint: [hoop(0.181, -0.27, 0.115, 0.018, STEEL), hoop(0.181, -0.31, 0.1, 0.012), hoop(0.181, -0.23, 0.118, 0.012, DARK)] },
    { paint: both((s) => [spike([s * 0.145, 0.17, -0.22], [s * 0.14, 0.17, -0.5], 0.05, "#f27a14"), part(ball, "#f27a14", [s * 0.145, 0.17, -0.21], [0.05, 0.05, 0.035]), hoop(0.17, -0.23, 0.052, 0.009, GOLD, s * 0.145), ...[-0.3, 0, 0.3].map((a) => spike([s * 0.145, 0.17, -0.19], [s * 0.145 + a * 0.1, 0.23, -0.12], 0.013, "#3f9b41"))]) },
    scope(0, 0.34, -0.09, 0.035, 0.17), tanks(0.13, 0.22, -0.09, 0.03, 0.1, "#ff7a3c"), exhausts(0.07, 0.24, 0, 0.022), { paint: crown(0.181, -0.29, 0.125, 12, 0.13, [STEEL, "#e4e9f2"]) },
  ],
  snow: () => [{ paint: [hoop(0.181, -0.47, 0.112, 0.016, STEEL), hoop(0.181, -0.3, 0.075, 0.012, STEEL), hoop(0.181, -0.1, 0.108, 0.013, STEEL)] }, barrels(0.13, 0.13, -0.27, 0.035, 0.3, "#3a78c9"), tanks(0.14, 0.22, -0.08, 0.036, 0.12, "#6fd0ff"), scope(-0.13, 0.33, -0.12, 0.032, 0.16), { glow: crown(0.181, -0.46, 0.125, 10, 0.14, [ICE, "#e9f8ff"]) }, turbo(0.181, 0.045, 0.075)],
  fire: () => [brake(0.144, -0.47, 0.078), barrels(0.12, 0.05, -0.33, 0.028, 0.24), tanks(0.15, 0.26, -0.18, 0.032, 0.13, "#ff7a3c"), fins(0.144, -0.37, 0.066, 4, 0.02), exhausts(0.1, 0.24, -0.02, 0.024), turbo(0.16, 0.045, 0.05)],
  rocket: () => [
    { paint: [hoop(0.195, -0.37, 0.118, 0.017, STEEL), hoop(0.195, -0.12, 0.106, 0.012, STEEL), hoop(0.195, 0.05, 0.106, 0.012, STEEL)] }, { paint: both((s) => rocketAt([s * 0.165, 0.17, -0.2], 0.042)) }, scope(-0.1, 0.35, -0.1, 0.035, 0.17), { paint: [-0.07, 0.07].flatMap((x) => rocketAt([x, 0.345, -0.24], 0.036)) }, tanks(0.14, 0.11, 0.06, 0.032, 0.12, "#ff7a3c"), { paint: crown(0.195, -0.36, 0.13, 12, 0.12, [STEEL, "#e4e9f2"]) },
  ],
  penguin: () => [{ paint: [hoop(0.1615, -0.41, 0.158, 0.02, STEEL), hoop(0.1615, -0.375, 0.156, 0.011, DARK), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return part(ball, GOLD, [Math.cos(a) * 0.176, 0.1615 + Math.sin(a) * 0.176, -0.41], 0.01); })] }, barrels(0.168, 0.1, -0.2, 0.034, 0.28), scope(0, 0.38, -0.14, 0.034, 0.17), tanks(0.17, 0.23, -0.07, 0.034, 0.11, "#6fd0ff"), fins(0.1615, -0.295, 0.137, 4, 0.022), turbo(0.18, 0.085, 0.072)],
  // In the size of the real engine, whose nose looks along +x.
  train: () => {
    const list: Piece[] = [
      { paint: [part(soft(0.16, 0.5, 1.25, 0.05), STEEL, [1.62, 0.36, 0], 1, [0, 0, -0.35]), ...[-0.45, -0.15, 0.15, 0.45].map((z) => spike([1.6, 0.25, z], [2.05, 0.1, z], 0.1, "#dfe4ee"))] }, { paint: [part(tube, DARK, [0.05, 1.7, 0], [0.16, 0.8, 0.16]), part(cone, RED, [0.05, 2.15, 0], [0.32, 0.4, 0.32], [Math.PI, 0, 0]), part(new THREE.TorusGeometry(0.31, 0.05, 8, 26), GOLD, [0.05, 2.34, 0], 1, [QUARTER, 0, 0])] },
      { paint: both((s) => [...candy([-0.2, 0.9, s * 0.55], [-1.2, 1.5, s * 0.85], 0.12), part(new THREE.TorusGeometry(0.13, 0.05, 8, 20), GOLD, [-1.2, 1.5, s * 0.85], 1, [0, QUARTER, 0])]), glow: both((s) => [part(ball, "#ff9a2e", [-1.22, 1.51, s * 0.85], 0.11, [0, 0, 0], 0)]) },
      { paint: [part(tube, DARK, [1.4, 1.32, 0], [0.27, 0.24, 0.27], [0, 0, QUARTER]), part(new THREE.TorusGeometry(0.27, 0.05, 8, 26), GOLD, [1.53, 1.32, 0], 1, [0, QUARTER, 0])], glow: [part(ball, "#fff3b0", [1.53, 1.32, 0], [0.09, 0.23, 0.23], [0, 0, 0], 0)] },
      { glow: both((s) => [part(new THREE.CapsuleGeometry(0.16, 0.7, 6, 18), "#ff7a3c", [0.35, 1.5, s * 0.42], 1, [0, 0, QUARTER], 0.45)]), paint: both((s) => [0.05, 0.65].map((x) => part(new THREE.TorusGeometry(0.17, 0.04, 8, 24), GOLD, [x, 1.5, s * 0.42], 1, [0, QUARTER, 0]))) },
      { paint: both((s) => [part(tube, GOLD, [-0.55, 2.2, s * 0.3], [0.09, 0.5, 0.09]), part(cone, GOLD, [-0.55, 2.5, s * 0.3], [0.2, 0.24, 0.2], [Math.PI, 0, 0])]) },
    ];
    const turn = new THREE.Matrix4().makeScale(0.17, 0.17, 0.17).multiply(new THREE.Matrix4().makeRotationY(QUARTER + 0.55));
    return list.map((p) => ({ paint: p.paint?.map((g) => g.applyMatrix4(turn)), glow: p.glow?.map((g) => g.applyMatrix4(turn)), on: "toy" }));
  },
  wand: () => {
    const list: Piece[] = [{ paint: [-0.1, 0.05, 0.13].map((y) => flat(y, 0.049, 0.011, STEEL)) }, { glow: [part(new THREE.CapsuleGeometry(0.03, 0.05, 6, 18), "#46d8ff", [0, 0.27, 0], [1.6, 1, 1.6], [0, 0, 0], 0.4)], paint: [0.225, 0.315].map((y) => flat(y, 0.058, 0.011)) }, { paint: [part(new THREE.TorusGeometry(0.235, 0.014, 10, 54), STEEL, [0, 0.44, 0]), ...Array.from({ length: 5 }, (_, i) => { const a = i * 1.257; return part(soft(0.03, 0.05, 0.03, 0.006), GOLD, [Math.sin(a) * 0.235, 0.44 + Math.cos(a) * 0.235, 0], 1, [0, 0, -a]); })] },
      gem([0, 0.44, 0.09], 0.045, [0, 0, 0], "#ff5ad0"), { glow: both((s) => [part(new THREE.CapsuleGeometry(0.018, 0.1, 6, 16), "#46d8ff", [s * 0.068, 0.1, 0], 1, [0, 0, 0], 0.4)]), paint: both((s) => [0.05, 0.15].map((y) => part(new THREE.TorusGeometry(0.019, 0.005, 8, 20), GOLD, [s * 0.068, y, 0], 1, [QUARTER, 0, 0]))) }, { glow: Array.from({ length: 5 }, (_, i) => { const a = i * 1.257 + 0.628; return part(new THREE.OctahedronGeometry(1), "#c79aff", [Math.sin(a) * 0.29, 0.44 + Math.cos(a) * 0.29, 0], [0.018, 0.065, 0.018], [0, 0, -a], 0.5); }) }];
    return list.map((p) => ({ ...p, on: "wand" }));
  },
  sleigh: () => {
    const round = (y: number, r: number, n: number, f: (at: At, a: number, i: number) => Geo[]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.25; return f([Math.sin(a) * r, y, Math.cos(a) * r], a, i); }).flat();
    return [
      { paint: [flat(-0.43, 0.165, 0.02, STEEL), flat(-0.25, 0.088, 0.01, STEEL)] }, { paint: round(-0.47, 0.17, 7, (at) => bellAt(at, 0.026)) }, { glow: round(-0.29, 0.1, 5, (at, a) => [part(new THREE.IcosahedronGeometry(0.02, 0), "#ff2b4e", at, 1, [0, a, 0], 0.5)]) },
      { paint: [flat(-0.4, 0.185, 0.013, RED), flat(-0.44, 0.195, 0.015)] }, { paint: round(-0.43, 0.2, 12, ([x, y, z]) => [spike([x, y, z], [x * 1.4, y - 0.05, z * 1.4], 0.02, "#e4e9f2")]) }, { glow: [flat(-0.34, 0.135, 0.012, "#46d8ff")] },
    ];
  },
  moon: () => [{ paint: [hoop(0.16, -0.31, 0.066, 0.014, STEEL), hoop(0.16, -0.255, 0.118, 0.014, STEEL), hoop(0.16, -0.07, 0.118, 0.014, STEEL)] },
    { paint: both((s) => [part(tube, STEEL, [s * 0.15, 0.1, -0.23], [0.014, 0.3, 0.014], [QUARTER, 0, 0]), part(new THREE.TorusGeometry(0.055, 0.014, 8, 24, Math.PI), STEEL, [s * 0.15, 0.1, -0.35], 1, [QUARTER, 0, 0]), ...both((e) => [spike([s * 0.15 + e * 0.055, 0.1, -0.35], [s * 0.15 + e * 0.07, 0.1, -0.41], 0.018, "#e4e9f2")]), part(new THREE.TorusGeometry(0.018, 0.006, 8, 18), GOLD, [s * 0.15, 0.1, -0.09])]) },
    scope(0, 0.33, -0.15, 0.034, 0.17), tanks(0.155, 0.2, -0.1, 0.032, 0.11, "#c79aff"), fins(0.16, -0.165, 0.09, 6, 0.018), turbo(0.17, 0.065, 0.06)],
  globe: () => [
    { paint: [flat(0.035, 0.146, 0.012, STEEL), flat(0.135, 0.102, 0.01, STEEL)] }, { paint: Array.from({ length: 4 }, (_, i) => { const a = i * QUARTER + 0.78, x = Math.sin(a), z = Math.cos(a); return [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.1, 0.11], [0.16, 0.18], [0.155, 0.29], [0.11, 0.36]].map(([q, y]) => new THREE.Vector3(x * q, y, z * q))), 16, 0.009, 8), STEEL, [0, 0, 0]), spike([x * 0.112, 0.355, z * 0.112], [x * 0.07, 0.395, z * 0.07], 0.012, GOLD)]; }).flat() },
    gem([0, 0.08, 0.125], 0.026, [0, 0, 0], "#46d8ff"), { glow: [part(new THREE.TorusGeometry(0.185, 0.007, 8, 60), "#c79aff", [0, 0.25, 0], 1, [QUARTER + 0.35, 0.25, 0], 0)], paint: [part(ball, GOLD, [0.18, 0.21, 0], 0.017)] }, { glow: [part(new THREE.TorusGeometry(0.205, 0.006, 8, 60), "#46d8ff", [0, 0.25, 0], 1, [QUARTER - 0.5, -0.4, 0], 0)], paint: [part(ball, "#e8edf6", [-0.19, 0.33, 0], 0.02)] }, crystals(0.42, 0.07, 6, 0.05, "#d7b4ff"),
  ],
};
/** The level at which each of the six parts arrives. The others are coats. */
const ARRIVES = [1, 3, 5, 6, 8, 9], COAT = [2, 4, 7, 10];
/** Every coat moves and shines, so it needs the time. */
export const coatClock = { value: 0 };
/** Lets a painted material wear a coat: candy stripes, frost, gold or northern lights. Brass stays brass under the first one. */
function dress(m: THREE.MeshStandardMaterial, coat: { value: number }, second: THREE.Color, shine: THREE.Texture | null, fine = 1) {
  m.envMap = shine;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCoat: coat, uCoatTime: coatClock, uSecond: { value: second }, uFine: { value: fine } });
    s.vertexShader = `varying vec3 vCoat;\n${s.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n vCoat = position;");
    s.fragmentShader = `uniform float uCoat, uCoatTime, uFine; uniform vec3 uSecond; varying vec3 vCoat;\n${s.fragmentShader}`
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 own = diffuseColor.rgb, lights = vec3(0.0);
        float light = dot(own, vec3(0.3, 0.59, 0.11)), brass = smoothstep(0.18, 0.32, own.g - own.b) * step(own.g, own.r), deep = smoothstep(0.0, 0.3, light);
        if (uCoat > 3.5) {
          vec3 wave = 0.5 + 0.5 * cos(6.283 * ((vCoat.z * 1.7 + vCoat.y * 1.3 + vCoat.x) * (0.3 + 0.7 * uFine) + sin(vCoat.y * 21.0 + uCoatTime) * 0.06 - uCoatTime * 0.16 + vec3(0.62, 0.2, 0.0)));
          wave = wave * wave * vec3(0.75, 1.0, 1.0);
          diffuseColor.rgb = mix(wave * (0.3 + deep * 0.7), vec3(0.9, 0.86, 1.0), brass * 0.75); lights = wave * 0.32 * (1.0 - brass);
        } else if (uCoat > 2.5) diffuseColor.rgb = mix(vec3(0.62, 0.29, 0.03), vec3(1.0, 0.62, 0.1), smoothstep(0.0, 0.18, light)) + brass * 0.12;
        else if (uCoat > 1.5) { diffuseColor.rgb = mix(vec3(0.02, 0.13, 0.42), vec3(0.3, 0.62, 0.9), smoothstep(0.0, 0.7, light)) + 0.16 * step(0.8, sin(vCoat.x * 160.0 * uFine) * sin(vCoat.y * 150.0 * uFine) * sin(vCoat.z * 140.0 * uFine + 1.0)); lights = vec3(0.0, 0.03, 0.07); }
        else if (uCoat > 0.5) { float band = sin((vCoat.x + vCoat.y + vCoat.z) * 46.0 * uFine); diffuseColor.rgb = mix(mix(uSecond, vec3(1.0, 0.9, 0.78), smoothstep(-0.12, 0.12, band)) * (0.45 + deep * 0.55), own, brass); }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor = uCoat > 2.5 ? 0.2 : uCoat > 0.5 ? 0.28 : roughnessFactor;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor = uCoat > 3.5 ? 0.35 : uCoat > 2.5 ? 0.6 : metalnessFactor;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n totalEmissiveRadiance += lights;");
  };
  m.customProgramCacheKey = () => "coat";
  m.needsUpdate = true;
}

/** The second colour of the candy stripes. What is red already gets green ones. */
const stripes = (id: Tool["id"]) => new THREE.Color(id === "cane" || id === "wand" ? "#157a3a" : "#c4151a");
/** Which coat a level wears: none, candy, frost, gold or northern lights. */
export const coatOf = (level: number) => COAT.filter((n) => level >= n).length;
/** What a tool throws wears the same coat as the tool. The returned number says which one. */
export function wear(o: THREE.Object3D, id: Tool["id"], envMap: THREE.Texture | null) {
  const coat = { value: 0 }, second = stripes(id);
  o.traverse((c) => {
    const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    // Bigger things get wider stripes.
    if (m?.isMeshStandardMaterial && m.vertexColors) dress(((c as THREE.Mesh).material = m.clone()), coat, second, envMap, 0.3);
  });
  return coat;
}

/** Hangs all parts on the tools, hidden. The returned function shows as many as the level says and gives back the newest ones. */
export function bolt(models: THREE.Group[], envMap: THREE.Texture | null = null) {
  const shine = new THREE.MeshBasicMaterial({ vertexColors: true }), sets: ({ parts: THREE.Object3D[][]; coat: { value: number } } | undefined)[] = [];
  /** Parts are only built for tools that need them. */
  const build = (i: number) => {
    const id = TOOLS[i].id, model = models[i], at: At = model.userData.at, paint = painted(0.3), coat = { value: 0 }, second = stripes(id);
    dress(paint, coat, second, envMap);
    // Hands keep their glove, except when they are the tool.
    (function wear(o: THREE.Object3D) {
      if (o.name === "arm" || (o.name === "hand" && id !== "hands")) return;
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (m?.isMeshStandardMaterial && m.vertexColors) dress(((o as THREE.Mesh).material = m.clone()), coat, second, envMap);
      o.children.forEach(wear);
    })(model);
    const parts = KIT[id]().map((p) => {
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
    });
    return (sets[i] = { parts, coat });
  };
  return (i: number, level: number) => {
    // The whole tool grows a little, too.
    models[i].scale.setScalar(1 + Math.min(level, 10) * 0.015);
    if (!level && !sets[i]) return [];
    const { parts, coat } = sets[i] ?? build(i);
    parts.forEach((p, k) => p.forEach((m) => { m.visible = level >= ARRIVES[k]; m.scale.setScalar(1); }));
    coat.value = coatOf(level);
    return parts[ARRIVES.indexOf(level)] ?? [];
  };
}
