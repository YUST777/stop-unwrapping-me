import * as THREE from "three";
import type { P } from "./hand";
import { cone as capsule, melt, skin } from "./hand";
import { blend, bones, egg, limb, mix, once, rgb } from "./helpers";
import { flake } from "./parts";
import { ball, join, part, soft, tube, woolly } from "./world";

/** Coat, trousers and backpack of the four players. The first one is the character sheet: front, side and back. */
const LOOKS = [["#c92a24", "#3c5a3f", "#4c7a45"], ["#2f8a4f", "#5a3b3f", "#c0392f"], ["#2f6fc4", "#39424f", "#d59a2c"], ["#d99a1e", "#4a3560", "#7a4bb0"]];
const QUARTER = Math.PI / 2, SKIN = "#f3b184", HAIR = "#4a2a1a", FUR = "#fff6ec", GOLD = "#dfa032", LEATHER = "#7c4426", SOLE = "#c98d45", GLOVE = "#f6eee4";
const HIP = 0.52, NECK = 0.9, ELBOW = -0.15, KNEE = -0.19;
/** Rows of knitting. */
const wool = (p: P) => Math.sin(p[1] * 130) * 0.0018 + Math.sin(Math.atan2(p[0], p[2]) * 34) * 0.0014;

const headShape = (p: P) => {
  let d = melt(egg(p, [0, 1.15, 0], [0.178, 0.17, 0.165]), egg(p, [0, 1.055, -0.03], [0.142, 0.088, 0.128]), 0.05);
  for (const s of [-1, 1]) d = melt(d, egg(p, [s * 0.08, 1.075, -0.092], [0.06, 0.052, 0.055]), 0.04);
  return melt(d, capsule(p, { a: [0, 0.98, 0], b: [0, 0.86, 0], ra: 0.066, rb: 0.07 }), 0.03);
};
const face = () => once("heroface", () => {
  const field = (p: P) => melt(headShape(p), egg(p, [0, 1.108, -0.177], [0.03, 0.026, 0.028]), 0.01);
  const plain = rgb(SKIN), rose = rgb("#ec8060");
  return skin(field, [-0.2, 0.84, -0.23], [0.2, 1.34, 0.19], 0.0165, (p) => {
    let c = mix(plain, rose, 0.9 - Math.hypot((Math.abs(p[0]) - 0.115) / 0.05, (p[1] - 1.072) / 0.038) * 0.9);
    if (p[2] < -0.182) c = mix(c, rose, 1 - Math.hypot(p[0], p[1] - 1.11) / 0.036);
    return c;
  }).toNonIndexed();
});
/** Locks that fall out of the hat on the forehead and at the sides. */
const locks = () => once("herohair", () => skin((p) => {
  const list = [[0.02, 1.27, -0.14, -0.055, 1.205, -0.178], [0.05, 1.27, -0.135, 0.012, 1.215, -0.186], [0.1, 1.26, -0.12, 0.075, 1.205, -0.172], [-0.05, 1.27, -0.13, -0.112, 1.2, -0.152], [0.14, 1.24, -0.09, 0.135, 1.17, -0.135], [-0.14, 1.24, -0.09, -0.152, 1.15, -0.112], [0.16, 1.2, -0.05, 0.165, 1.09, -0.08], [-0.16, 1.2, -0.05, -0.165, 1.09, -0.08]];
  return list.reduce((d, [a, b, c, x, y, z]) => melt(d, capsule(p, { a: [a, b, c], b: [x, y, z], ra: 0.036, rb: 0.01 }), 0.01), egg(p, [0, 1.1, 0.07], [0.165, 0.15, 0.11]));
}, [-0.21, 0.94, -0.22], [0.21, 1.33, 0.2], 0.018).toNonIndexed());
const hat = () => once("herohat", () => skin((p) => Math.max(egg(p, [0, 1.25, 0.012], [0.215, 0.215, 0.212]), 1.215 - p[2] * 0.42 - p[1]) - Math.max(0, 0.004 - Math.abs(p[0]) * 0.5), [-0.24, 1.09, -0.23], [0.24, 1.49, 0.25], 0.02).toNonIndexed());
const flap = () => once("heroflap", () => woolly(new THREE.SphereGeometry(1, 30, 22).scale(0.056, 0.145, 0.095), 0.009, 90));
const rim = () => once("herorim", () => woolly(new THREE.TorusGeometry(0.192, 0.05, 14, 60), 0.01, 90));
const jumper = () => once("herojumper", () => skin((p) => blend([p[0], p[1], p[2] * 1.18], bones([0, 0.6, 0, 0.178], [0, 0.72, 0, 0.168], [0, 0.8, 0, 0.14], [0, 0.85, 0, 0.09]), 0.03) + wool(p), [-0.21, 0.4, -0.19], [0.21, 0.97, 0.19], 0.018).toNonIndexed());
const sleeve = (low: boolean) => once(`herosleeve${low}`, () => skin((p) => blend(p, low ? bones([0, ELBOW, 0, 0.064], [0, -0.25, 0, 0.069]) : bones([0, 0, 0, 0.068], [0, ELBOW, 0, 0.066]), 0.02) + Math.sin(p[1] * 130) * 0.0018, [-0.09, low ? -0.34 : -0.24, -0.09], [0.09, low ? -0.07 : 0.09, 0.09], 0.0165).toNonIndexed());
/** A thick glove: palm, four fingers a little bent, and a thumb to the front. */
const glove = () => once("heroglove", () => skin((p) => {
  let d = blend([p[0] * 1.25, p[1], p[2]], bones([0, -0.3, 0, 0.042], [0, -0.365, 0, 0.057], [0, -0.395, 0, 0.05]), 0.02);
  for (const [i, z] of [-0.04, -0.013, 0.014, 0.039].entries()) d = melt(d, blend(p, bones([0, -0.4, z, 0.02], [0.004, -0.45 + Math.abs(i - 1.4) * 0.006, z * 1.12, 0.0185], [0.014, -0.475 + Math.abs(i - 1.4) * 0.008, z * 1.12, 0.016]), 0.01), 0.008);
  return melt(d, blend(p, bones([0, -0.345, -0.035, 0.022], [0.002, -0.375, -0.075, 0.02], [0.006, -0.41, -0.088, 0.0175]), 0.01), 0.012);
}, [-0.075, -0.51, -0.12], [0.075, -0.25, 0.08], 0.0115).toNonIndexed());
const boot = () => once("heroboot", () => skin((p) => {
  const d = blend(p, bones([0, -0.36, 0.012, 0.07], [0, -0.45, 0.006, 0.072], [0, -0.455, -0.07, 0.07], [0, -0.462, -0.135, 0.064]), 0.035);
  return Math.max(d, -0.5 - p[1]);
}, [-0.1, -0.52, -0.22], [0.1, -0.28, 0.11], 0.017).toNonIndexed());
/** Wide trousers that sit on the boots in a fold. */
const leg = (low: boolean) => once(`heroleg${low}`, () => skin((p) => blend(p, low ? bones([0, KNEE, 0, 0.083], [0, -0.27, 0, 0.09], [0, -0.31, 0, 0.074]) : bones([0, 0.0, 0, 0.09], [0, KNEE, 0, 0.083]), 0.02) + Math.sin(p[1] * 62 + p[0] * 22) * 0.003, [-0.14, low ? -0.4 : -0.31, -0.14], [0.14, low ? -0.06 : 0.14, 0.14], 0.02).toNonIndexed());
const fluff = (r: number, thick: number) => once(`herofluff${r}`, () => woolly(new THREE.TorusGeometry(r, thick, 12, 38), thick * 0.2, 95));

/** A thin shape that lies on the face, `up` metres above the skin. */
const onFace = (draw: (s: THREE.Shape) => void, color: string, up: number) => {
  const s = new THREE.Shape();
  draw(s);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 14 }), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { let z = -0.25; while (headShape([p.getX(i), p.getY(i), z]) > up) z += 0.0008; p.setZ(i, z + p.getZ(i)); }
  g.computeVertexNormals();
  return part(g, color, [0, 0, 0], 1, [0, 0, 0], 0);
};
/** A player: a person in winter clothes, 1.45 metres tall, looking toward -z. The parts have the same order as in an elf, so both walk the same way. */
export function hero(id: number) {
  const [coat, trousers, pack] = LOOKS[id % 4], g = new THREE.Group(), white = "#fffdf8";
  const eye = (s: number) => [
    part(ball, white, [s * 0.066, 1.158, -0.146], [0.041, 0.05, 0.026], [0, -s * 0.26, 0], 0), part(ball, "#3b2015", [s * 0.062, 1.156, -0.161], [0.0305, 0.038, 0.016], [0, -s * 0.22, 0], 0), part(ball, "#120a0a", [s * 0.061, 1.156, -0.166], [0.0205, 0.027, 0.0145], [0, -s * 0.22, 0], 0),
    part(ball, "#ffffff", [s * 0.061 + 0.011, 1.172, -0.178], [0.0095, 0.0115, 0.005], [0, 0, 0], 0),
    part(new THREE.TorusGeometry(0.044, 0.0055, 6, 18, 2.2), "#2a1712", [s * 0.067, 1.16, -0.163], [1, 1.12, 1], [0, -s * 0.3, 0.47], 0), part(new THREE.CapsuleGeometry(0.0095, 0.046, 4, 10), HAIR, [s * 0.071, 1.226, -0.166], 1, [0, -s * 0.35, QUARTER + s * 0.2], 0),
  ];
  const stripes = Array.from({ length: 16 }, (_, i) => part(new THREE.TorusGeometry(0.122, 0.052, 12, 6, (Math.PI * 2) / 16 + 0.01).rotateZ((i / 16) * Math.PI * 2).rotateX(QUARTER), i % 2 ? white : "#cf2b25", [0, 0.915, 0], [1.06, 1, 1], [0.08, 0, 0], 0.15));
  const tail = Array.from({ length: 8 }, (_, i) => part(soft(0.088, 0.05, 0.034, 0.014), i % 2 ? white : "#cf2b25", [-0.085 - i * 0.004, 0.87 - i * 0.047, -0.172 - Math.sin(i * 0.4) * 0.016], 1, [0.06, 0, -0.05], 0.1));
  const body = limb("body", 0, HIP, 0, join(
    part(jumper(), coat, [0, 0, 0], 1, [0, 0, 0], 0.2), part(new THREE.TorusGeometry(0.17, 0.02, 10, 40), coat, [0, 0.505, 0], [1, 0.86, 1.4], [QUARTER, 0, 0], 0), part(new THREE.SphereGeometry(1, 24, 16), trousers, [0, 0.5, 0], [0.165, 0.09, 0.142]),
    // The cream band with golden snowflakes goes around the chest.
    part(new THREE.CylinderGeometry(0.168, 0.1755, 0.105, 44, 1, true), "#f7ead2", [0, 0.71, 0], [1.02, 1, 0.88], [0, 0, 0], 0.05), ...[-0.06, 0.06].map((x) => flake([x, 0.71, -0.153 + Math.abs(x) * 0.18], 0.036, [0, -x * 5, 0], "#d9972a")), ...Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2; return [0.664, 0.757].map((y) => part(ball, "#d9972a", [Math.sin(a) * 0.178, y, Math.cos(a) * 0.153], 0.0075)); }).flat(),
    ...stripes, ...tail, ...Array.from({ length: 5 }, (_, i) => part(new THREE.CapsuleGeometry(0.0075, 0.03, 3, 6), "#cf2b25", [-0.15 + i * 0.018, 0.5, -0.176])),
    // The backpack with its pockets, patches, straps and a roll of paper.
    part(soft(0.33, 0.35, 0.17, 0.07, 4), pack, [0, 0.7, 0.235], 1, [0, 0, 0], 0.3), part(soft(0.345, 0.16, 0.2, 0.07, 4), pack, [0, 0.845, 0.235], 1, [0.1, 0, 0], 0.15), part(soft(0.22, 0.15, 0.07, 0.03, 3), pack, [0, 0.62, 0.325], 1, [0, 0, 0], 0.3), ...[-1, 1].map((s) => part(soft(0.07, 0.16, 0.13, 0.03, 3), pack, [s * 0.18, 0.64, 0.24], 1, [0, 0, 0], 0.3)),
    part(new THREE.TorusGeometry(0.05, 0.014, 8, 20, Math.PI), pack, [0, 0.92, 0.23]), part(new THREE.TorusGeometry(0.034, 0.009, 8, 4).rotateZ(Math.PI / 4), GOLD, [0, 0.765, 0.346], [1.1, 1, 1], [0, 0, 0], 0.1), part(soft(0.03, 0.1, 0.012, 0.004), LEATHER, [0, 0.76, 0.338]), ...[[0.86, 0.336], [0.62, 0.362]].map(([y, z]) => part(soft(0.045, 0.045, 0.012, 0.005), GOLD, [0, y, z], 1, [0, 0, Math.PI / 4])),
    ...[-1, 1].flatMap((s) => [part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.115, 0.86, 0.16], [0.125, 0.905, 0.06], [0.13, 0.86, -0.075], [0.135, 0.75, -0.137], [0.15, 0.62, -0.115], [0.17, 0.55, 0.0], [0.14, 0.55, 0.16]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z))), 30, 0.017, 8), pack), part(soft(0.045, 0.03, 0.014, 0.005), GOLD, [s * 0.137, 0.72, -0.15])]),
    part(tube, "#cf2b25", [0.11, 0.99, 0.23], [0.036, 0.26, 0.036], [0, 0, -0.32], 0.1), part(tube, "#e8c08a", [0.1525, 1.119, 0.23], [0.029, 0.004, 0.029], [0, 0, -0.32], 0), ...[[0.03, 0], [0.09, 1], [0.12, 2.4], [0.06, 3.6]].map(([up, a]) => part(ball, white, [0.12 + up * 0.33 + Math.sin(a) * 0.035, 1.0 + up * 0.8, 0.23 + Math.cos(a) * 0.035], 0.009)),
  ).translate(0, -HIP, 0));
  const grin = (top: number, low: number, wide: number) => (s: THREE.Shape) => { s.moveTo(-wide, top); s.quadraticCurveTo(0, top - 0.017, wide, top); s.quadraticCurveTo(wide * 0.72, low, 0, low); s.quadraticCurveTo(-wide * 0.72, low, -wide, top); };
  const head = limb("head", 0, NECK - HIP, 0, join(
    face(), ...eye(-1), ...eye(1), onFace(grin(1.078, 1.01, 0.066), "#6b1d1c", 0.0015), onFace(grin(1.076, 1.048, 0.057), white, 0.0035), onFace((s) => s.ellipse(0, 1.026, 0.024, 0.0095, 0, Math.PI * 2, false), "#e0635a", 0.003),
    part(locks(), HAIR, [0, 0, 0], 1, [0, 0, 0], 0.4), part(hat(), coat, [0, 0, 0], 1, [0, 0, 0], 0.25), part(rim(), FUR, [0, 1.222, 0.012], [1.02, 1.08, 0.9], [QUARTER + 0.4, 0, 0], 0.12),
    ...[-1, 1].flatMap((s) => [part(flap(), FUR, [s * 0.196, 1.105, 0.0], 1, [0, 0, s * 0.12], 0.15), part(ball, coat, [s * 0.229, 1.12, 0.004], [0.034, 0.105, 0.062], [0, 0, s * 0.12], 0.25)]),
    // Goggles on the hat.
    part(new THREE.TorusGeometry(0.209, 0.0125, 8, 50), "#4a2f22", [0, 1.318, 0.012], [1, 1, 1.7], [QUARTER + 0.16, 0, 0], 0.1), part(soft(0.05, 0.022, 0.03, 0.008), GOLD, [0, 1.358, -0.2]),
    ...[-1, 1].flatMap((s) => { const at: P = [s * 0.078, 1.362, -0.178], turn: P = [-0.42, -s * 0.36, 0]; return [part(new THREE.TorusGeometry(0.056, 0.015, 10, 30), GOLD, at, 1, turn, 0.25), part(ball, "#27304f", at, [0.053, 0.053, 0.02], turn, 0.2), part(ball, "#a9bfe8", [at[0] - 0.018, at[1] + 0.021, at[2] - 0.017], [0.013, 0.008, 0.004], [-0.3, -s * 0.36, 0.6], 0)]; }),
    // A big head on a small body, like on the sheet.
  ).translate(0, -NECK, 0).scale(1.17, 1.17, 1.17));
  body.add(head);
  g.add(body);
  for (const s of [-1, 1]) {
    const arm = limb("arm", s * 0.168, 0.8 - HIP, 0, part(sleeve(false), coat, [0, 0, 0], 1, [0, 0, 0], 0.1)), thigh = limb("leg", s * 0.092, 0.5, 0, join(part(leg(false), trousers, [0, 0, 0], 1, [0, 0, 0], 0.1), part(ball, trousers, [0, KNEE, 0], 0.088, [0, 0, 0], 0.1)));
    arm.add(limb("elbow", 0, ELBOW, 0, join(part(sleeve(true), coat, [0, 0, 0], 1, [0, 0, 0], 0.15), part(fluff(0.052, 0.036), FUR, [0, -0.275, 0], [1, 1, 1.05], [QUARTER, 0, 0], 0.12), part(new THREE.TorusGeometry(0.044, 0.013, 8, 26), GOLD, [0, -0.322, 0], [0.95, 1, 1.4], [QUARTER, 0, 0], 0.1), part(soft(0.012, 0.03, 0.036, 0.004), GOLD, [s * 0.053, -0.322, 0], 1, [0, 0, 0], 0.1), part(glove(), GLOVE, [0, 0, 0], 1, [0, 0, 0], 0.2)).translate(0, -ELBOW, 0)));
    thigh.add(limb("knee", 0, KNEE, 0, join(part(leg(true), trousers, [0, 0, 0], 1, [0, 0, 0], 0.15), part(fluff(0.066, 0.036), FUR, [0, -0.345, 0.008], [1, 1, 1.05], [QUARTER, 0, 0], 0.12), part(boot(), LEATHER, [0, 0, 0], 1, [0, -s * 0.22, 0], 0.35), part(soft(0.15, 0.026, 0.285, 0.011, 3), SOLE, [0, -0.49, -0.06], 1, [0, 0, 0], 0.1).rotateY(-s * 0.22), part(new THREE.TorusGeometry(0.076, 0.009, 8, 26), GOLD, [0, -0.415, 0.006], [1, 1, 1.5], [QUARTER + 0.12, 0, 0], 0.1)).translate(0, -KNEE, 0)));
    body.add(arm);
    g.add(thigh);
  }
  return g;
}
