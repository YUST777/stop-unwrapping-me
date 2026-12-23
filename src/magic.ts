import * as THREE from "three";
import { type At, GOLD, QUARTER, at, bone, both, bright, cable, chain, cute, egg, eggAt, fiveStar, flame, fuse, glassy, many, mirror, sculpt, solid, taper } from "./clay";
import { type P, melt } from "./hand";
import { HELPERS, type Helper } from "./rules";
import { cone, part, scarf, soft, tube, woolly } from "./world";

// The ten magic helpers, built after their ChatGPT sheet. All look toward +z and are about 1.4 metres tall.
type Id = Exclude<Helper["id"], "elf" | "snowman" | "bear">;
/** `k` goes from 0 to 1 while it tears paper, and is -1 before and after that. */
type Model = { mesh: THREE.Group; move: (clock: number, k: number) => void };
const turnAll = (list: THREE.Object3D[], f: (s: number, i: number) => At) => list.forEach((o, i) => o.rotation.set(...f(i ? 1 : -1, i)));

const smile = (y: number, z: number, r: number) => [egg("#6b1a16", [0, y, z], [r, r * 0.8, r * 0.35], [0.1, 0, 0], 0), egg("#ee6a60", [0, y - r * 0.32, z + r * 0.12], [r * 0.6, r * 0.36, r * 0.28], [0, 0, 0], 0)];
const hat = (x: number, y: number, z: number, r: number) => [sculpt((p) => fuse(p, chain([0, 0, 0, 0.98], [0.1, 0.75, -0.05, 0.62], [0.42, 1.25, -0.1, 0.36], [0.95, 1.25, -0.1, 0.22], [1.25, 0.9, -0.05, 0.14]), 0.15), [-1.1, -0.2, -1.1], [1.5, 1.75, 1.1], 0.11, () => "#d8262a", 0.45), part(woolly(new THREE.TorusGeometry(0.98, 0.26, 10, 34), 0.05, 6), "#fdf8f0", [0, -0.02, 0], 1, [QUARTER, 0, 0], 0.2), part(woolly(new THREE.SphereGeometry(0.27, 12, 9), 0.04, 9), "#fdf8f0", [1.3, 0.72, -0.03], 1, [0, 0, 0], 0.2)].map((g) => g.scale(r, r, r).translate(x, y, z));
/** A wing of five feathers that melt together. It grows out to +x. */
const wing = (color: string, k = 1) => { const f = many(5, (i) => { const a = 1.05 - i * 0.42, l = 0.86 - Math.abs(i - 1.2) * 0.13; return chain([0.06, 0, 0, 0.1], [Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55, 0, 0.13], [Math.cos(a - 0.12) * l, Math.sin(a - 0.12) * l, 0, 0.075]); }).flat(); return sculpt((p) => fuse([p[0], p[1], p[2] * 2.1], f, 0.03) * 0.8, [-0.1, -0.6, -0.16], [0.95, 0.95, 0.16], 0.04, () => color, 0.6).scale(k, k, k); };
const wings = (x: number, y: number, z: number, color: string, k: number) => { const w = wing(color, k), left = mirror(w); return both((s) => [at(s * x, y, z, solid(0.7, s < 0 ? left : w))]); };

function scissors(): Model {
  const blade = new THREE.ExtrudeGeometry(new THREE.Shape(([[-0.1, 0.12], [0.1, 0.12], [0.13, -0.2], [0.03, -1.12], [-0.08, -0.3]] as const).map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.03, bevelSize: 0.025, bevelThickness: 0.022, bevelSegments: 2 }).toNonIndexed();
  const half = (s: number) => solid(0.25, part(blade.clone().scale(s, 1, 1).translate(0, 0, s * 0.045), "#ffc93a", [0, 0, 0], 1, [0, 0, 0], 0.25), ...bone("#f2ab24", [0, 0, s * 0.045, 0.085], [s * 0.2, 0.32, 0.02, 0.075]), part(new THREE.TorusGeometry(0.285, 0.075, 12, 30), "#f7b42b", [s * 0.34, 0.6, 0], [1, 1.1, 1], [0, 0, 0], 0.3), egg("#ffffff", [s * 0.34, 0.6, 0], [0.24, 0.27, 0.1], [0, 0, 0], 0.1), ...cute(s * 0.3, 0.58, 0.085, 0.14));
  // The light side of a mirrored blade must still look outward.
  const a = half(1), b = half(-1), w = wings(0.42, 0.42, -0.12, "#ffffff", 0.75), g = new THREE.Group();
  b.traverse((o) => { if (o instanceof THREE.Mesh) (o.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide; });
  g.add(at(0, 0.1, 0, a, b, solid(0.3, part(tube, "#ffd95e", [0, 0, 0], [0.09, 0.2, 0.09], [QUARTER, 0, 0]))), ...w);
  return { mesh: g, move: (clock, k) => {
    const open = k < 0 ? 0.3 + Math.sin(clock * 3) * 0.08 : 0.08 + Math.abs(Math.sin(clock * 16)) * 0.42;
    (a.rotation.z = -open), (b.rotation.z = open);
    turnAll(w, (s) => [0, s * -0.35 + s * Math.sin(clock * 17) * 0.5, 0]);
  } };
}
function ginger(): Model {
  const DOUGH = "#b96a2e", icing = (...line: At[]) => cable("#fffaf0", 0.024, false, ...line), limb = (x: number, y: number, long: number, r: number, cuff: number) => at(x, y, 0, solid(0.75, sculpt((p) => fuse([p[0], p[1], p[2] * 1.15], chain([0, 0, 0, r], [0, -long, 0, r * 1.08]), 0.05), [-0.22, -long - 0.25, -0.22], [0.22, 0.22, 0.22], 0.04, () => DOUGH, 0.4), icing(...many(7, (i): At => { const a = (i - 3) * 0.42; return [Math.sin(a) * r * 1.02, cuff + (i % 2) * 0.05, Math.cos(a) * r * 0.92]; }))));
  const head = at(0, 0.98, 0, solid(0.75, sculpt((p) => eggAt(p, 0, 0.3, 0, 0.42, 0.39, 0.29), [-0.5, -0.15, -0.35], [0.5, 0.75, 0.35], 0.05, () => DOUGH, 0.4), ...both((s) => [...cute(s * 0.145, 0.34, 0.25, 0.085), egg("#e2703c", [s * 0.26, 0.22, 0.2], [0.07, 0.05, 0.03], [0, s * 0.5, 0], 0)]), ...smile(0.2, 0.265, 0.075), icing(...many(9, (i): At => { const x = (i - 4) * 0.055; return [x, 0.55 + (i % 2) * 0.05 - x * x * 1.4, 0.21 - x * x * 0.9]; }))));
  const body = at(0, 0, 0, solid(0.75, sculpt((p) => melt(eggAt(p, 0, 0.72, 0, 0.27, 0.32, 0.2), eggAt(p, 0, 0.52, 0, 0.25, 0.2, 0.19), 0.1), [-0.35, 0.25, -0.28], [0.35, 1.1, 0.28], 0.045, () => DOUGH, 0.4), egg("#2f9e44", [0, 0.8, 0.2], [0.055, 0.055, 0.035]), egg("#d8262a", [0, 0.63, 0.2], [0.055, 0.055, 0.035])), head);
  const arms = both((s) => [limb(s * 0.27, 0.88, 0.24, 0.115, -0.2)]), legs = both((s) => [limb(s * 0.14, 0.42, 0.26, 0.13, -0.2)]), g = new THREE.Group();
  body.add(...arms);
  g.add(body, ...legs);
  return { mesh: g, move: (clock) => { const w = clock * 13, s = Math.sin(w); body.position.y = Math.abs(Math.cos(w)) * 0.1; body.rotation.set(0.1, 0, s * 0.08); legs.forEach((l, i) => (l.rotation.x = s * (i ? 1 : -1))); turnAll(arms, (e) => [-s * e * 1.1 - 0.4, 0, e * 0.7]); head.rotation.z = -s * 0.1; } };
}
function broom(): Model {
  const straw = new THREE.CylinderGeometry(0.17, 0.42, 0.62, 48, 6, true), p = straw.getAttribute("position"), g = new THREE.Group();
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 0.5 - p.getY(i) / 0.62, f = 1 - Math.abs(Math.sin(a * 8)) ** 0.5 * 0.13 * (0.4 + k); p.setXYZ(i, p.getX(i) * f, p.getY(i) + (Math.sin(a * 5) * 0.03 - 0.02) * k, p.getZ(i) * f); }
  straw.computeVertexNormals();
  const skirt = at(0, 0.62, 0, solid(0.85, part(straw, "#eeb24e", [0, -0.28, 0], 1, [0, 0, 0], 0.35), part(new THREE.CircleGeometry(0.38, 24), "#a06a24", [0, -0.56, 0], 1, [QUARTER, 0, 0], 0), part(new THREE.TorusGeometry(0.18, 0.045, 8, 24), "#b32a26", [0, 0.03, 0], 1, [QUARTER, 0, 0])));
  const top = at(0, 0.62, 0, solid(0.7, sculpt((q) => fuse(q, chain([0, 0.05, 0, 0.15], [0, 0.3, 0, 0.2], [0, 0.52, 0, 0.235], [0, 0.7, 0, 0.2]), 0.08) + Math.sin(q[0] * 48) * 0.003, [-0.3, -0.12, -0.3], [0.3, 0.95, 0.3], 0.045, () => "#dfa050", 0.4), taper("#7a4526", [[0.02, 0.55, -0.12, 0.055], [0.42, 1.0, -0.2, 0.06], [0.68, 1.3, -0.24, 0.08], [0.72, 1.36, -0.24, 0.03]]), ...both((s) => [...cute(s * 0.095, 0.55, 0.2, 0.075), egg("#ef7d5a", [s * 0.165, 0.45, 0.17], [0.04, 0.03, 0.02], [0, 0, 0], 0)]), ...smile(0.41, 0.215, 0.055),
    // A big red bow.
    ...both((s) => [sculpt((q) => eggAt([q[0] - 0.2, q[1] * (1 + 0.5 * Math.max(0, 0.25 - q[0]) * 4), q[2]], 0, 0, 0, 0.19, 0.16, 0.09), [-0.05, -0.2, -0.13], [0.42, 0.2, 0.13], 0.035, () => "#d6232a", 0.5)].map((m) => (s < 0 ? mirror(m) : m).rotateZ(s * 0.18).translate(0, 0.17, 0.2))), egg("#b81a22", [0, 0.17, 0.24], [0.075, 0.08, 0.07]), ...hat(0, 0.76, 0, 0.23)));
  g.add(skirt, top);
  return { mesh: g, move: (clock, k) => { const s = Math.sin(clock * (k < 0 ? 4 : 15)); skirt.rotation.z = s * 0.4; top.rotation.z = -s * 0.12; } };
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
function fairy(): Model {
  const SKIN = "#f8cba4", HAIR = "#7a3fc4", DRESS = "#a45fe0", g = new THREE.Group();
  const head = at(0, 1.02, 0, solid(0.7, egg(SKIN, [0, 0.24, 0.02], [0.27, 0.25, 0.24], [0, 0, 0], 0.15), sculpt((p) => { let d = eggAt(p, 0, 0.3, -0.05, 0.31, 0.29, 0.28); d = Math.max(d, -eggAt(p, 0.03, 0.14, 0.32, 0.235, 0.27, 0.3)); for (const s of [-1, 1]) d = fuse(p, chain([s * 0.24, 0.24, 0.08, 0.1], [s * 0.32, 0.05, 0.08, 0.07], [s * 0.42, 0.04, 0.05, 0.015]), 0.05, d); return melt(d, eggAt(p, 0, 0.66, -0.06, 0.16, 0.14, 0.15), 0.04); }, [-0.5, -0.1, -0.4], [0.5, 0.85, 0.35], 0.04, () => HAIR, 0.55), part(new THREE.TorusGeometry(0.12, 0.035, 8, 20), "#f4e7ff", [0, 0.56, -0.05], 1, [QUARTER, 0, 0]), ...both((s) => [...cute(s * 0.1, 0.22, 0.235, 0.07), egg("#f08a7a", [s * 0.17, 0.14, 0.2], [0.04, 0.026, 0.02], [0, 0, 0], 0)]), ...smile(0.115, 0.245, 0.04), part(fiveStar(0.09, 0.035), GOLD, [-0.2, 0.5, 0.18], 1, [0, -0.4, 0.2])));
  const dress = solid(0.7, ...bone(DRESS, [0, 0.98, 0, 0.1], [0, 0.78, 0, 0.14]), ...[0, 1].flatMap((j) => many(8, (i) => { const a = ((i + j * 0.5) / 8) * 6.283; return part(new THREE.SphereGeometry(1, 12, 10), (i + j) % 2 ? "#b273ec" : "#8d47cf", [0, -0.17, 0], [0.13, 0.23 + j * 0.05, 0.04], [-0.75 + j * 0.25, 0, 0], -0.2).translate(0, 0, 0.2).rotateY(a).translate(0, 0.76 - j * 0.03, 0); })), part(fiveStar(0.05, 0.02), GOLD, [0, 0.82, 0.15]));
  const arm = at(0.13, 0.94, 0.02, solid(0.6, ...bone(SKIN, [0, 0, 0, 0.045], [0.17, 0.02, 0.08, 0.04], [0.32, 0.12, 0.14, 0.045])), solid(0.4, ...bone("#8d8fb0", [0.3, 0.02, 0.14, 0.018], [0.4, 0.38, 0.14, 0.018])), bright(part(fiveStar(0.13, 0.05), "#ffe05a", [0.42, 0.48, 0.14], 1, [0, 0, -0.2], 0.1))), other = at(-0.13, 0.94, 0.02, solid(0.6, ...bone(SKIN, [0, 0, 0, 0.045], [-0.19, -0.07, 0.04, 0.04], [-0.34, -0.03, 0.08, 0.045])));
  const legs = both((s) => [at(s * 0.08, 0.6, 0, solid(0.6, ...bone(SKIN, [0, 0, 0, 0.06], [0, -0.22, 0.02, 0.05], [0, -0.38, -0.06, 0.04]), ...bone("#7a3fc4", [0, -0.38, -0.05, 0.055], [0, -0.5, 0.02, 0.03])))]);
  const pane = (s: number, y: number, k: number) => glassy(0.5, "#8a6bff", part(new THREE.SphereGeometry(1, 14, 10), "#e3d6ff", [s * 0.34 * k, 0.24 * k * y, 0], [0.36 * k, 0.19 * k, 0.012], [0, 0, s * y * 0.75], 0.1), ...many(3, (i) => bone("#ffffff", [0, 0, 0.01, 0.008], [s * (0.35 + i * 0.1) * k, y * (0.46 - i * 0.14) * k, 0.01, 0.004])).flat()), sails = both((s) => [at(s * 0.05, 0.92, -0.12, pane(s, 1, 1.15), pane(s, -0.7, 0.8))]);
  g.add(head, dress, arm, other, ...legs, ...sails);
  return { mesh: g, move: (clock, k) => { turnAll(sails, (s) => [0, s * Math.sin(clock * 30) * 0.55, 0]); arm.rotation.z = k < 0 ? Math.sin(clock * 3) * 0.2 : Math.sin(clock * 12) * 0.6; other.rotation.z = Math.sin(clock * 3) * 0.15; legs.forEach((l, i) => (l.rotation.x = 0.35 + Math.sin(clock * 4 + i * 1.8) * 0.3)); head.rotation.z = Math.sin(clock * 2.5) * 0.1; } };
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
  flyer: { flies: true, scale: 1, out: 0.7, wide: 0.75, reach: 2.6, trail: "#ffd86a", path: (k) => [k * 2 - 1, 0.7 - k * 1.4 + Math.sin(k * 19) * 0.12] },
  ginger: { flies: true, scale: 1, out: 0.45, wide: 0.9, reach: 2.6, path: (k) => [Math.sin(k * 9) * 0.28, k * 2 - 1] },
  broom: { flies: true, scale: 1, out: 0.7, wide: 1.1, reach: 1.7, trail: "#ffe9a0", path: (k) => [Math.sin(k * Math.PI * 5), 0.8 - k * 1.6] },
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
    this.model.move(clock + this.i * 1.7, on ? k : -1);
    if (!on && !(before >= 0 && before < 1)) return void (this.last = [px, py]), [];
    if (w.hits) return w.hits.filter(([when]) => before < when && k >= when).map(([, a, b, wide]) => { const x = this.x + a * ru * this.flip, y = this.y + b * ru; return [x, y, x, y, wide]; });
    if (!on) return [];
    const from = before < 0 ? place(0) : this.last;
    this.last = [px, py];
    return [[...from, px, py, w.wide]];
  }
}
