import * as THREE from "three";
import { CUP, type P, type Pose, RELAXED, TRIGGER, WRAP, cone, melt, riggedHand, skin } from "./hand";
import { baubleGun, fireplaceGun, moonLasso, penguinGun, snowGlobe, starWand } from "./arsenal";
import { TRAIN, ball, cone as spike, join, painted, part, ring, soft, softDisc, tube, woolly } from "./world";

const RED = "#c4281f", STEEL = "#cfd6e4", DARK = "#2d2833";
export { DARK };
export const solid = (g: THREE.BufferGeometry, rough = 0.6) => new THREE.Mesh(g, painted(rough));
/** A thick roll of white fur, made of many small tufts that hang a little to the hand. */
const fur = () => {
  const roll = part(new THREE.TorusGeometry(0.047, 0.021, 10, 36), "#e2d8d6", [0, 0, 0], 1, [0, 0, 0], 0.1), tuft = new THREE.ConeGeometry(0.0085, 0.021, 5, 1, true).translate(0, 0.006, 0), up = new THREE.Vector3(0, 1, 0), out = new THREE.Vector3(), at = new THREE.Object3D(), hair: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 1100; i++) {
    const a = i * 2.39996, b = ((i * 0.7548777) % 1) * Math.PI * 2, wild = Math.sin(i * 12.9898) * 0.35, c = Math.cos(b);
    out.set(Math.cos(a) * c, Math.sin(a) * c, Math.sin(b));
    if (c < -0.55) continue;
    at.position.set(Math.cos(a) * (0.047 + c * 0.019), Math.sin(a) * (0.047 + c * 0.019), Math.sin(b) * 0.019);
    at.quaternion.setFromUnitVectors(up, out.add(new THREE.Vector3(wild * 0.8, Math.cos(i * 7.7) * 0.4, -1.25)).normalize());
    at.scale.setScalar(0.85 + Math.abs(wild));
    at.updateMatrix();
    // Every hair takes the light like the roll under it, so the fur looks soft and not like needles.
    const h = part(tuft, i % 5 ? "#fffaf6" : "#efe4e2", [0, 0, 0], 1, [0, 0, 0], 0.22).applyMatrix4(at.matrix), n = h.getAttribute("normal");
    for (let k = 0; k < n.count; k++) n.setXYZ(k, Math.cos(a) * c + n.getX(k) * 0.35, Math.sin(a) * c + n.getY(k) * 0.35, Math.sin(b) + n.getZ(k) * 0.35);
    h.normalizeNormals();
    hair.push(h);
  }
  return join(roll, ...hair);
};
/** A picture that is drawn once and used on every arm. */
const cloth = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"), t = new THREE.CanvasTexture(c);
  c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
};
/** Rows of small V stitches. */
const knit = (g: CanvasRenderingContext2D, w: number, h: number, n: number, dark: string, mid: string, light: string) => {
  const s = w / n;
  g.fillStyle = dark; g.fillRect(0, 0, w, h);
  g.lineCap = "round";
  for (let j = -1; j < h / s + 1; j++) for (let i = 0; i < n; i++) for (const [color, wide, d] of [[mid, 0.4, 0], [light, 0.13, -0.08]] as const) {
    g.strokeStyle = color; g.lineWidth = s * wide;
    g.beginPath(); g.moveTo((i + 0.14) * s, (j + d) * s); g.lineTo((i + 0.5) * s, (j + 0.72 + d) * s); g.lineTo((i + 0.86) * s, (j + d) * s); g.stroke();
  }
};
let sewn: { wool: THREE.Material; band: THREE.Material; trim: THREE.BufferGeometry; sleeve: THREE.BufferGeometry; ring: THREE.BufferGeometry; strap: THREE.BufferGeometry } | undefined;
/** Everything around the hand: the strap with its buckle, the fur, the band with gold snowflakes, a bell and the knitted sleeve. */
function clothes() {
  if (sewn) return sewn;
  const wool = cloth(256, 256, (g) => knit(g, 256, 256, 16, "#5d0a0c", "#b3171a", "#d8332f"));
  wool.repeat.set(5, 22);
  const band = cloth(1024, 160, (g) => {
    knit(g, 1024, 160, 64, "#4a070a", "#8f1115", "#a81c1e");
    g.fillStyle = "#e2a83a"; g.strokeStyle = "#8a5a14"; g.lineWidth = 3;
    for (const y of [4, 138]) for (let x = 0; x < 1024; x += 16) { g.beginPath(); g.ellipse(x + 8, y + 9, 10, 7, 0.7, 0, 7); g.fill(); g.stroke(); }
    for (let k = 0; k < 4; k++) {
      const x = 90 + k * 256;
      g.save(); g.translate(x, 80); g.strokeStyle = "#f0bf55"; g.lineWidth = 7; g.lineCap = "round";
      for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -44); g.moveTo(-13, -38); g.lineTo(0, -25); g.lineTo(13, -38); g.stroke(); }
      g.restore();
      g.save(); g.translate(x + 128, 82);
      for (const [a, long] of [[-1.9, 1], [-0.5, 1], [1.9, 0.8]]) {
        g.save(); g.rotate(a); g.scale(long, long); g.fillStyle = "#2f7d3a"; g.strokeStyle = "#174d22"; g.lineWidth = 3;
        g.beginPath(); g.moveTo(0, 0); for (const [px, py] of [[14, 8], [18, 20], [30, 11], [38, 18], [54, 0], [38, -18], [30, -11], [18, -20], [14, -8]]) g.lineTo(px, py); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(4, 0); g.lineTo(44, 0); g.stroke(); g.restore();
      }
      g.fillStyle = "#e23a30"; for (const [bx, by] of [[-6, -5], [7, -3], [0, 8]]) { g.beginPath(); g.arc(bx, by, 7, 0, 7); g.fill(); }
      g.fillStyle = "#f0bf55"; for (const [sx, sy, r] of [[-58, -30, 11], [56, 34, 9]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 5) * Math.PI, d = i % 2 ? r * 0.45 : r; g.lineTo(sx + Math.sin(a) * d, sy - Math.cos(a) * d); } g.fill(); }
      g.restore();
    }
  });
  // The sleeve gets wider to the elbow and hangs in big soft folds.
  const sleeve = new THREE.CylinderGeometry(0.052, 0.084, 1.42, 48, 90).rotateX(Math.PI / 2).translate(0, 0, 0.8), p = sleeve.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), deep = Math.min(1, Math.max(0, (z - 0.09) / 0.05)), wave = Math.sin(z * 82 + Math.sin(a * 2 + z * 9) * 1.5 + a) * 0.5 + 0.5, k = 1 + deep * (wave ** 1.6 * 0.26 + Math.sin(a * 3 + z * 31) * 0.03);
    p.setXYZ(i, x * k, y * k, z);
  }
  sleeve.computeVertexNormals();
  const ring = new THREE.CylinderGeometry(0.0515, 0.0535, 0.052, 48, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.066);
  const GOLD = "#f0ae35", bell = part(ball, GOLD, [0.034, 0.05, 0.088], 0.0145, [0, 0, 0], 0.35);
  const trim = join(fur().translate(0, 0, 0.012));
  // The strap sits on the hand itself, so it stays straight when the arm bends.
  const loop = new THREE.LatheGeometry([[0.022, -0.0085], [0.0268, -0.0085], [0.0278, -0.007], [0.0278, 0.007], [0.0268, 0.0085], [0.022, 0.0085]].map(([r, y]) => new THREE.Vector2(r, y)), 40), bar = (x: number, z: number, w: number, d: number) => part(soft(w, 0.0052, d, 0.0024), GOLD, [x, 0.0288, z], 1, [0, 0, 0], 0.15);
  const strap = join(
    part(loop, "#6b321b", [0, 0, 0], [1.14, 1, 1], [0, 0, 0], 0.1).rotateX(Math.PI / 2), ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.0279, 0.0007, 4, 60), "#b9793f", [0, 0, s * 0.0055], [1.14, 1, 1], [0, 0, 0], 0)),
    bar(-0.0125, 0, 0.0042, 0.026), bar(0.0125, 0, 0.0042, 0.026), bar(0, -0.0115, 0.0285, 0.0042), bar(0, 0.0115, 0.0285, 0.0042), bar(-0.004, 0, 0.016, 0.003),
  ).translate(0, 0, 0.098);
  const jingle = join(bell, part(new THREE.TorusGeometry(0.0145, 0.0016, 6, 24), "#c98419", [0.034, 0.05, 0.088], 1, [0.9, 0.5, 0], 0), part(ball, "#3a2208", [0.0385, 0.0612, 0.0935], [0.0045, 0.0022, 0.0022], [0, 0, -0.5], 0));
  return (sewn = { wool: new THREE.MeshStandardMaterial({ map: wool, bumpMap: wool, bumpScale: 1.6, roughness: 0.95 }), band: new THREE.MeshStandardMaterial({ map: band, bumpMap: band, bumpScale: 1.2, roughness: 0.8 }), trim: join(trim, jingle), sleeve, ring, strap });
}
/** One right hand in a cream leather glove and a knitted sleeve. `userData.pose` moves its fingers. */
function hand(x: number, y: number, z: number, pose: Pose) {
  const g = new THREE.Group(), arm = new THREE.Group();
  const glove = riggedHand(pose, painted(0.85));
  g.userData = { base: pose, pose: glove.userData.pose };
  g.add(glove);
  arm.name = "arm";
  const c = clothes();
  arm.add(solid(c.trim, 0.8), new THREE.Mesh(c.sleeve, c.wool), new THREE.Mesh(c.ring, c.band));
  g.add(solid(c.strap, 0.38));
  arm.position.set(0, 0, 0.128);
  arm.rotation.set(0.42, 0.22, 0);
  g.add(arm);
  g.position.set(x, y, z);
  g.scale.setScalar(1.75);
  return g;
}
// ---------------------------------------------------------------- the weapons
// They are built on their sheet: side view, pointing left. Places are sheet pixels, 100 pixels are one unit, and the finished tool is scaled.
export type At = [number, number, number];
/** Turns a sheet pixel into a place, seen from the point where the hand holds the tool. */
export const sheet = (ox: number, oy: number) => (px: number, py: number, x = 0): At => [x, (oy - py) / 100, (px - ox) / 100];
type Sheet = ReturnType<typeof sheet>;
export const WOOD = "#9a5a30", BARK = "#5b3524", GREEN = "#2c8540", BRIGHT = "#f4b52f", SNOW = "#fff6ea", LEAF = "#3f9b41";
/** A round barrel along the tool: [pixel, radius] from front to back. */
export const barrel = (on: Sheet, y: number, color: string, ...line: [number, number][]) => part(new THREE.LatheGeometry(line.map(([px, r]) => new THREE.Vector2(r, on(px, y)[2])), 28).rotateX(Math.PI / 2), color, [0, on(0, y)[1], 0], 1, [0, 0, 0], 0.25);
/** A round band with soft edges. */
export const band = (on: Sheet, y: number, color: string, from: number, to: number, r: number, soft = 2.5) => { const s = soft / 100; return barrel(on, y, color, [from, 0], [from, r - s], [from + soft * 0.3, r - s * 0.3], [from + soft, r], [to - soft, r], [to - soft * 0.3, r - s * 0.3], [to, r - s], [to, 0]); };
/** A flat piece cut out of the side view, with round corners and soft edges. */
export const plate = (on: Sheet, color: string, thick: number, line: [number, number][], corner = 5, x = 0, edge = 0.03) => {
  const p = line.map(([px, py]) => { const q = on(px, py); return new THREE.Vector2(q[2], q[1]); }), s = new THREE.Shape(), n = p.length;
  p.forEach((q, i) => {
    const before = p[(i + n - 1) % n], after = p[(i + 1) % n], cut = (o: THREE.Vector2) => q.clone().lerp(o, Math.min(0.48, corner / 100 / q.distanceTo(o)));
    const from = cut(before), to = cut(after);
    if (i) s.lineTo(from.x, from.y); else s.moveTo(from.x, from.y);
    s.quadraticCurveTo(q.x, q.y, to.x, to.y);
  });
  return part(new THREE.ExtrudeGeometry(s, { depth: thick - edge * 2, bevelSize: edge, bevelOffset: -edge, bevelThickness: edge, bevelSegments: 3, curveSegments: 5 }).translate(0, 0, edge - thick / 2).rotateY(-Math.PI / 2), color, [x, 0, 0], 1, [0, 0, 0], 0.25);
};
export const pipe = (color: string, r: number, ...line: At[]) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), line.length * 6, r, 10), color, [0, 0, 0], 1, [0, 0, 0], 0.2);
export const screw = (on: Sheet, px: number, py: number, x: number, r = 0.035) => [-1, 1].map((s) => part(ball, BRIGHT, on(px, py, s * x), [r * 0.6, r, r]));
/** A grip with a trigger, shared by the two guns. */
const trigger = (on: Sheet, px: number, py: number) => [part(new THREE.TorusGeometry(0.105, 0.025, 8, 24), BRIGHT, on(px, py), 1, [0, Math.PI / 2, 0]), pipe(DARK, 0.026, on(px + 4, py - 11), on(px + 5, py - 3), on(px - 1, py + 4))];
/** The rocket in the launcher, which is also the one that flies. */
const rocket = (on: Sheet) => join(
  barrel(on, 256, "#e02a22", [876, 0], [877, 0.02], [898, 0.145], [917, 0.262], [920, 0.272], [922, 0.255], [922, 0]), band(on, 256, SNOW, 918, 960, 0.2),
  // A red stripe winds around the white body.
  pipe("#e02a22", 0.055, ...Array.from({ length: 13 }, (_, i): At => { const a = i * 0.56, p = on(926 + i * 2.2, 256); return [Math.sin(a) * 0.165, p[1] + Math.cos(a) * 0.165, p[2]]; })),
);
export const firework = () => {
  const g = new THREE.Group(), on = sheet(925, 256);
  g.add(solid(join(rocket(on), part(tube, "#c89a5c", [0.16, 0, 0.7], [0.022, 1.1, 0.022], [Math.PI / 2, 0, 0])).rotateY(Math.PI).scale(0.8, 0.8, 0.8), 0.4));
  return g;
};
export const holly = (x: number, y: number, z: number, turn: number, size = 1) => {
  const s = new THREE.Shape(), n = 40;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, spike = 1 + 0.32 * Math.abs(Math.cos(a * 3.5)) ** 3; s[i ? "lineTo" : "moveTo"](Math.sin(a) * 0.075 * spike, (1 - Math.cos(a)) * 0.15 * (0.9 + spike * 0.1)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
  return join(part(g, "#2f8a3c", [x, y, z], size, [-0.25, 0, turn]), part(soft(0.012, 0.24 * size, 0.012, 0.004), "#1f6a2d", [x - Math.sin(turn) * 0.14 * size, y + Math.cos(turn) * 0.14 * size, z + 0.035], 1, [-0.25, 0, turn]));
};
/** A big soft bow with two loops and two tails. */
const bow = () => {
  const field = (p: P) => {
    const x = Math.abs(p[0]), q: P = [x, p[1], p[2] * 1.5];
    const loop = melt(cone(q, { a: [0.05, 0, 0], b: [0.37, 0.12, 0], ra: 0.05, rb: 0.12 }), cone(q, { a: [0.05, 0, 0], b: [0.37, -0.06, 0], ra: 0.05, rb: 0.1 }), 0.08);
    const hole = cone(q, { a: [0.17, 0.02, 0.17], b: [0.36, 0.04, 0.17], ra: 0.03, rb: 0.085 }), tail = cone([x, p[1], p[2] * 2.6], { a: [0.05, -0.04, 0], b: [0.38, -0.4, 0.05], ra: 0.05, rb: 0.085 });
    return melt(Math.min(Math.max(loop, -hole), tail), Math.hypot(x, p[1], p[2]) - 0.1, 0.03);
  };
  return skin(field, [-0.62, -0.6, -0.16], [0.62, 0.36, 0.16], 0.024, (p) => { const k = 0.72 + 0.28 * Math.min(1, Math.max(0, (p[1] + 0.45) / 0.6)) - (Math.abs(p[0]) < 0.17 && p[2] < 0.06 ? 0.18 : 0); return [0.72 * k, 0.018 * k, 0.018 * k]; }).toNonIndexed();
};
/** Four small antlers. Both sides are the same shape. */
const horns = (on: Sheet) => {
  const bone = (a: At, b: At, ra: number, rb: number) => ({ a, b, ra, rb });
  const all = [bone(on(760, 234, 0.12), on(752, 209, 0.24), 0.062, 0.052), bone(on(752, 209, 0.24), on(746, 186, 0.42), 0.052, 0.046), bone(on(752, 209, 0.24), on(733, 198, 0.3), 0.048, 0.042), bone(on(749, 200, 0.32), on(761, 194, 0.42), 0.044, 0.04), bone(on(775, 234, 0.12), on(786, 210, 0.24), 0.062, 0.052), bone(on(786, 210, 0.24), on(806, 186, 0.42), 0.052, 0.046), bone(on(786, 210, 0.24), on(778, 195, 0.3), 0.048, 0.042), bone(on(793, 202, 0.3), on(810, 205, 0.4), 0.044, 0.04)];
  const [lo, hi] = [on(725, 242, -0.5), on(818, 176, 0.5)];
  return skin((p) => all.reduce((d, b) => melt(d, cone([Math.abs(p[0]), p[1], p[2]], b), 0.03), 9), lo, hi, 0.024, (p) => { const k = 0.65 + 0.35 * Math.min(1, Math.max(0, (p[1] - lo[1]) / 0.6)); return [0.31 * k, 0.12 * k, 0.05 * k]; }).toNonIndexed();
};
const mix = (a: At, b: At, k: number): At => { const q = Math.max(0, Math.min(1, k)); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; };
const linear = (hex: string): At => new THREE.Color(hex).toArray() as At;
/** An egg shape for smooth bodies. */
const egg = (p: P, c: At, r: At) => { const q = Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]); return (q - 1) * Math.min(...r); };
const bone = (a: At, b: At, ra: number, rb: number) => ({ a, b, ra, rb });
const FURRY = linear("#a95522"), PALE = linear("#efc79c"), HORN = linear("#6b3f2a"), HOOF = linear("#3a2620");
const kept = new Map<string, THREE.BufferGeometry>();
export const once = (name: string, build: () => THREE.BufferGeometry) => { if (!kept.has(name)) kept.set(name, build()); return kept.get(name)!; };
/** Side view of the running reindeer and of Santa. They look toward +z. */
const animal = (ox: number, oy: number) => (px: number, py: number, x = 0): At => [x, (oy - py) / 100, (ox - px) / 100];
const DEER = 0.77;
/** A reindeer built after its sheet. Head, tail, hips and knees are joints, `gallop` moves them. */
export function reindeer() {
  const g = new THREE.Group(), at = animal(770, 339), root = new THREE.Group();
  g.add(root);
  root.name = "root";
  root.scale.setScalar(DEER);
  const joint = (name: string, p: At, ...parts: THREE.Object3D[]) => { const j = new THREE.Group(); j.name = name; j.position.set(...p); j.add(...parts); return j; };
  const trunk = once("deer trunk", () => {
    const back = bone(at(742, 262), at(812, 252), 0.4, 0.385), neck = bone(at(734, 245), at(724, 195), 0.27, 0.23);
    const body = skin((p) => melt(melt(cone([p[0] * 0.95, p[1], p[2]], back), cone(p, neck), 0.22), egg(p, at(736, 268), [0.4, 0.38, 0.36]), 0.1), [-0.62, 0.2, -1.0], [0.62, 1.75, 0.85], 0.062, (p) => {
      // The chest and the belly are pale.
      const chest = (p[2] - 0.38 - Math.abs(p[0]) * 0.6) * 5, belly = (0.52 - p[1] - Math.abs(p[0]) * 0.35) * 7;
      return mix(FURRY, PALE, p[1] > 1.12 ? 0 : Math.max(chest, belly));
    }).toNonIndexed();
    const bells = [-1.25, -0.62, 0, 0.62, 1.25].map((a) => [Math.sin(a) * 0.43, 1.12 - Math.cos(a) * 0.21 - 0.1, 0.38 + Math.cos(a) * 0.42] as At);
    return join(body, part(new THREE.TorusGeometry(1, 0.27, 14, 36), "#c9211c", at(733, 225), [0.335, 0.335, 0.36], [Math.PI / 2 + 0.44, 0, 0]), part(new THREE.TorusGeometry(1, 0.13, 8, 36), "#c9211c", at(774, 255), [0.44, 0.415, 0.75], [0.08, 0, 0]),
      ...[...bells, at(783, 238, 0.44), at(783, 238, -0.44)].flatMap((p) => [part(ball, "#f2b42c", p, 0.082), part(ring, "#b87a14", p, [0.08, 0.08, 0.05], [Math.PI / 2, 0, 0], 0)]));
  });
  const face = once("deer head", () => {
    const c = (px: number, py: number, x = 0): At => { const p = at(px, py, x), o = at(726, 195); return [p[0], p[1] - o[1], p[2] - o[2]]; };
    const skull = skin((p) => melt(melt(melt(egg(p, c(722, 150), [0.47, 0.45, 0.43]), egg(p, c(697, 178), [0.45, 0.26, 0.3]), 0.16), egg(p, c(678, 180), [0.25, 0.17, 0.2]), 0.14), cone(p, bone(c(724, 185), c(728, 205), 0.26, 0.25)), 0.12), [-0.62, -0.3, -0.55], [0.62, 1.05, 0.85], 0.052, (p) => {
      const muzzle = (c(0, 163)[1] + Math.abs(p[0]) * 0.12 - p[1]) * 12, front = (p[2] - 0.12) * 9;
      return mix(FURRY, PALE, Math.min(muzzle, front));
    }).toNonIndexed();
    const horn = [bone(c(738, 112, 0.24), c(740, 98, 0.44), 0.075, 0.085), bone(c(740, 98, 0.44), c(746, 90, 0.68), 0.085, 0.09), bone(c(746, 90, 0.68), c(748, 74, 0.79), 0.09, 0.085), bone(c(740, 98, 0.44), c(728, 76, 0.42), 0.08, 0.075)];
    const horns = skin((p) => horn.reduce((d, b) => melt(d, cone([Math.abs(p[0]), p[1], p[2]], b), 0.06), 9), [-0.95, 0.72, -0.4], [0.95, 1.36, 0.12], 0.045, (p) => mix(HORN, linear("#a0694a"), (p[1] - 0.95) * 1.6)).toNonIndexed();
    const ears = skin((p) => { const x = Math.abs(p[0]), q: At = [x - 0.63, p[1] - c(0, 145)[1] - (x - 0.63) * 0.12, p[2] + 0.08]; return Math.max(egg(q, [0, 0, 0], [0.27, 0.15, 0.09]), -egg(q, [0.02, -0.01, 0.09], [0.19, 0.09, 0.07])); }, [-1, 0.25, -0.25], [1, 0.8, 0.15], 0.036, (p) => { const x = Math.abs(p[0]) - 0.65; return mix(FURRY, linear("#eab596"), p[2] > -0.05 ? (1 - Math.hypot(x / 0.17, (p[1] - c(0, 145)[1] - x * 0.12) / 0.085)) * 6 : 0); }).toNonIndexed();
    return join(skull, horns, ears, ...[-0.12, 0, 0.12].map((x, i) => part(ball, "#b9602a", c(722 + Math.abs(i - 1) * 4, 104 + Math.abs(i - 1) * 3, x * 0.8), [0.075, 0.15, 0.09], [0.5, 0, -x * 5])),
      // The open mouth with a tongue, and big happy eyes.
      part(ball, "#5a1512", c(679, 195), [0.17, 0.085, 0.13], [0.35, 0, 0], 0), part(ball, "#e0564a", c(675, 200), [0.1, 0.04, 0.09], [0.35, 0, 0], 0),
      ...[-1, 1].flatMap((s) => [part(ball, "#fffdf8", c(692, 151, s * 0.225), [0.15, 0.185, 0.1], [-0.12, s * 0.42, 0], 0), part(ball, "#4a2413", c(686.5, 152, s * 0.215), [0.105, 0.14, 0.075], [-0.12, s * 0.42, 0], 0), part(ball, "#120805", c(684, 152, s * 0.21), [0.075, 0.105, 0.065], [-0.12, s * 0.42, 0], 0), part(ball, "#ffffff", c(678.6, 147, s * 0.17), [0.035, 0.042, 0.02], [0, s * 0.42, 0], 0), pipe("#4a2413", 0.028, c(684, 128, s * 0.14), c(685, 124, s * 0.23), c(692, 130, s * 0.33))]));
  });
  const nose = solid(once("deer nose", () => part(ball, "#ff1d14", [0, 0, 0], [0.165, 0.155, 0.155], [0, 0, 0], 0.1)), 0.15), glow = nose.material as THREE.MeshStandardMaterial;
  glow.emissive.set("#ff1408");
  glow.emissiveIntensity = 0.7;
  nose.position.set(0, 0.24, 0.66);
  const halo = new THREE.Sprite(haze ??= new THREE.SpriteMaterial({ map: softDisc([[0, "#ff5040"], [0.25, "#ff302080"], [1, "#ff200000"]]), transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.position.set(0, 0.24, 0.72);
  halo.scale.setScalar(0.85);
  const tail = solid(once("deer tail", () => skin((p) => melt(cone(p, bone([0, 0, 0], [0, 0.2, -0.13], 0.09, 0.15)), cone(p, bone([0, 0.2, -0.13], [0, 0.42, -0.15], 0.14, 0.02)), 0.05), [-0.25, -0.15, -0.4], [0.25, 0.5, 0.15], 0.045, (p) => mix(FURRY, linear("#fff0dc"), (p[1] - 0.17) * 9))), 0.85);
  root.add(solid(trunk, 0.8), joint("head", at(726, 195), solid(face, 0.75), nose, halo), joint("tail", at(842, 222), tail));
  const upper = once("deer thigh", () => skin((p) => melt(egg(p, [0, -0.03, 0], [0.19, 0.25, 0.23]), cone(p, bone([0, -0.1, 0], [0, -0.4, 0], 0.15, 0.115)), 0.1), [-0.25, -0.58, -0.3], [0.25, 0.28, 0.3], 0.05, () => FURRY)), lower = once("deer shin", () => skin((p) => Math.min(melt(cone(p, bone([0, 0, 0], [0, -0.26, 0], 0.118, 0.105)), 9, 0.01), Math.max(cone(p, bone([0, -0.27, 0], [0, -0.38, 0.05], 0.115, 0.15)), -0.46 - p[1])), [-0.22, -0.55, -0.22], [0.22, 0.18, 0.28], 0.042, (p) => (p[1] < -0.235 ? HOOF : FURRY)));
  for (const [x, px, py] of [[-0.25, 735, 268], [0.25, 735, 268], [-0.25, 818, 264], [0.25, 818, 264]]) root.add(joint("leg", at(px, py, x), solid(upper, 0.85), joint("knee", [0, -0.38, 0], solid(lower, 0.8))));
  gallop(g, 0);
  return g;
}
let haze: THREE.SpriteMaterial | undefined;
/** One moment of the run, t in seconds. */
export function gallop(deer: THREE.Object3D, t: number) {
  const root = deer.children[0], w = t * 19;
  let leg = 0;
  root.position.y = Math.abs(Math.sin(w / 2)) * 0.22;
  root.rotation.x = Math.sin(w) * 0.13;
  for (const j of root.children) {
    if (j.name === "head") j.rotation.set(-Math.sin(w - 0.6) * 0.2, 0, Math.sin(w / 2) * 0.05);
    if (j.name === "tail") j.rotation.set(Math.sin(w * 1.5) * 0.3, 0, Math.sin(w) * 0.35);
    if (j.name !== "leg") continue;
    // Front legs together, back legs together, each pair a little apart, like a real gallop.
    const phase = w + (leg > 1 ? Math.PI * 0.85 : 0) + (leg % 2) * 0.55, front = leg++ < 2;
    j.rotation.x = Math.sin(phase) * 0.95 - (front ? 0.15 : -0.15);
    j.children[1].rotation.x = front ? 0.25 + Math.max(0, Math.cos(phase + Math.PI)) * 1.5 : 0.15 + Math.max(0, Math.cos(phase + Math.PI)) * 1.15;
  }
}
const santa = () => {
  const at = animal(756, 637), RUBY = linear("#c81c1c"), WHITE = linear("#fbf7f2"), SKIN = linear("#f1b28c");
  const coat = skin((p) => { const x = Math.abs(p[0]), q: P = [x, p[1], p[2]]; return melt(melt(egg(p, at(758, 510), [0.54, 0.62, 0.44]), cone(q, bone(at(764, 466, 0.38), at(736, 494, 0.6), 0.19, 0.17)), 0.1), cone(q, bone(at(736, 494, 0.6), at(712, 498, 0.46), 0.17, 0.14)), 0.05); }, [-0.95, 0.6, -0.6], [0.95, 2.05, 0.75], 0.06, (p) => { const k = 0.72 + 0.28 * Math.min(1, (p[1] - 0.7) / 1.1); return [RUBY[0] * k, RUBY[1], RUBY[2]]; }).toNonIndexed();
  const beard = skin((p) => { const x = Math.abs(p[0]), q: P = [x, p[1], p[2]], curls = Math.sin(p[0] * 19) * Math.sin(p[1] * 17) * 0.014; return melt(melt(egg(p, at(717, 452), [0.33, 0.3, 0.2]), cone(p, bone(at(714, 460), at(710, 480), 0.2, 0.1)), 0.1), melt(cone(q, bone(at(722, 440, 0.24), at(738, 412, 0.29), 0.11, 0.07)), cone(q, bone(at(702, 431, 0.05), at(706, 436, 0.2), 0.065, 0.03)), 0.03), 0.05) + curls; }, [-0.5, 1.3, 0], [0.5, 2.4, 0.75], 0.042, () => WHITE).toNonIndexed();
  const hat = skin((p) => melt(melt(egg(p, at(746, 393), [0.33, 0.26, 0.32]), cone(p, bone(at(760, 380), at(784, 392), 0.2, 0.13)), 0.12), cone(p, bone(at(784, 392), at(796, 414), 0.12, 0.07)), 0.05), [-0.42, 2.1, -0.6], [0.42, 2.85, 0.5], 0.05, () => RUBY).toNonIndexed();
  const head = skin((p) => melt(egg(p, at(734, 422), [0.29, 0.3, 0.27]), egg([Math.abs(p[0]), p[1], p[2]], at(746, 424, 0.3), [0.06, 0.09, 0.06]), 0.02), [-0.42, 1.7, -0.2], [0.42, 2.5, 0.55], 0.05, () => SKIN).toNonIndexed();
  return [coat, beard, hat, head, part(woolly(new THREE.TorusGeometry(0.3, 0.085, 12, 36), 0.018, 30), "#fbf7f2", at(741, 403), 1, [Math.PI / 2 - 0.12, 0, 0], 0.1), part(woolly(new THREE.SphereGeometry(0.14, 18, 14), 0.016, 30), "#fbf7f2", at(797, 424), 1, [0, 0, 0], 0.15), part(woolly(new THREE.TorusGeometry(0.3, 0.11, 12, 32), 0.02, 26), "#fbf7f2", at(752, 455), 1, [Math.PI / 2 + 0.25, 0, 0], 0.15),
    part(ball, "#f0705a", at(703, 424), 0.075), part(ball, "#7a1d18", at(698, 441), [0.09, 0.05, 0.05], [0, 0, 0], 0), part(new THREE.TorusGeometry(1, 0.13, 8, 36), "#3a251c", at(758, 517), [0.545, 0.445, 0.6], [Math.PI / 2, 0, 0]),
    ...[-1, 1].flatMap((s) => [part(ball, "#fffdf8", at(710, 415, s * 0.115), [0.06, 0.075, 0.035], [0, s * 0.3, 0], 0), part(ball, "#22120c", at(707.3, 415, s * 0.112), [0.036, 0.05, 0.028], [0, s * 0.3, 0], 0), part(ball, "#fbf7f2", at(708, 402, s * 0.12), [0.085, 0.032, 0.035], [0, s * 0.3, -s * 0.18], 0), part(woolly(new THREE.SphereGeometry(0.17, 16, 12), 0.016, 26), "#fbf7f2", at(714, 498, s * 0.475), [1, 1, 0.7], [0, -s * 0.5, 0], 0.15), part(ball, "#3a251c", at(698, 498, s * 0.42), [0.14, 0.13, 0.16])])];
};
export function sleigh() {
  const g = new THREE.Group(), at = animal(756, 637);
  const body = once("sleigh", () => {
    // `plate` looks toward -z, so it is turned around.
    const hull = plate(sheet(756, 637), "#c41a1f", 1.9, [[640, 545], [652, 519], [690, 516], [704, 545], [735, 562], [775, 548], [812, 508], [842, 486], [866, 490], [872, 516], [860, 570], [842, 600], [698, 600], [660, 588], [644, 566]], 13, 0, 0.13).rotateY(Math.PI);
    const gold = (rr: number, ...l: At[]) => pipe("#efa928", rr, ...l), box = (px: number, py: number, x: number, s: number, c: string, b: string, a: number) => [part(soft(s, s * 0.85, s, 0.03), c, at(px, py, x), 1, [0.1, a, 0.12]), part(soft(s * 1.03, s * 0.87, s * 0.2, 0.01), b, at(px, py, x), 1, [0.1, a, 0.12]), part(soft(s * 0.2, s * 0.87, s * 1.03, 0.01), b, at(px, py, x), 1, [0.1, a, 0.12]), ...[-1, 1].map((e) => part(ring, b, at(px, py - s * 52, x + e * s * 0.17), [s * 0.17, s * 0.12, s * 0.14], [0, a, e * 0.5]))];
    const sack = skin((p) => melt(egg(p, at(832, 512), [0.92, 0.72, 0.5]), cone(p, bone(at(830, 470), at(830, 440), 0.5, 0.4)), 0.2) + Math.sin(Math.atan2(p[0], p[2] + 0.75) * 9) * 0.02, [-1.1, 0.4, -1.45], [1.1, 2.45, 0], 0.075, (p) => { const k = 0.7 + 0.3 * Math.min(1, p[1] / 2); return [0.29 * k, 0.13 * k, 0.062 * k]; }).toNonIndexed();
    return join(hull, sack, part(new THREE.TorusGeometry(0.4, 0.075, 10, 30), "#8f5a38", at(832, 447), [1.15, 1, 1], [Math.PI / 2, 0, 0]), ...box(815, 425, 0.24, 0.42, "#cf2a24", "#f5c542", 0.3), ...box(845, 428, -0.26, 0.42, "#2c8f46", "#e0332c", -0.4), ...box(826, 404, -0.02, 0.36, "#2f62b5", "#f5c542", 0.8),
      ...[-1, 1].flatMap((s) => [
        // The gold edge of the side, the panel line and the runner with its curls.
        gold(0.072, at(655, 541, s * 0.97), at(643, 533, s * 0.97), at(645, 517, s * 0.97), at(662, 511, s * 0.97), at(690, 510, s * 0.97), at(702, 527, s * 0.97), at(714, 553, s * 0.97), at(738, 563, s * 0.97), at(770, 553, s * 0.97), at(805, 514, s * 0.97), at(840, 485, s * 0.97), at(866, 486, s * 0.97), at(874, 510, s * 0.97), at(864, 548, s * 0.97), at(856, 580, s * 0.97), at(838, 598, s * 0.97), at(770, 600, s * 0.97), at(708, 598, s * 0.97), at(682, 582, s * 0.97), at(670, 548, s * 0.97), at(674, 522, s * 0.97)),
        gold(0.085, at(664, 606, s), at(668, 594, s), at(656, 584, s), at(640, 588, s), at(631, 604, s), at(640, 624, s), at(668, 633, s), at(756, 634, s), at(842, 633, s), at(872, 624, s), at(882, 608, s), at(874, 594, s), at(860, 598, s), at(860, 610, s)),
        ...[712, 808].map((px) => part(soft(0.13, 0.36, 0.16, 0.05), "#efa928", at(px, 616, s * 0.98), 1, [0, 0, 0])), part(ball, "#f7c65a", at(818, 555, s * 0.965), [0.03, 0.17, 0.045]), part(ball, "#f7c65a", at(818, 555, s * 0.965), [0.03, 0.045, 0.17]),
        gold(0.06, at(650, 512, s * 0.62), at(638, 545, s * 0.62), at(650, 578, s * 0.62), at(676, 599, s * 0.6)),
      ]), gold(0.075, at(652, 511, -0.95), at(648, 506, 0), at(652, 511, 0.95)), gold(0.075, at(870, 498, -0.95), at(873, 494, 0), at(870, 498, 0.95)), gold(0.055, at(690, 604, -0.98), at(690, 604, 0), at(690, 604, 0.98)), ...santa());
  });
  g.add(solid(body, 0.45));
  g.children[0].scale.setScalar(1.12);
  const reins = solid(once("reins", () => join(...[-1, 1].map((s) => pipe("#5a3524", 0.022, [s * 0.45, 1.58, 0.72], [s * 0.6, 1.3, 1.8], [s * 0.62, 1.15, 3.0])))), 0.7);
  g.add(reins);
  for (const s of [-0.62, 0.62]) { const d = reindeer(); d.name = "deer"; d.position.set(s, 0.1, 3.1); d.scale.setScalar(0.85); g.add(d); }
  return g;
}
/** A tool made of shiny and dull pieces, moved so the sheet's hold point sits in the hand. */
export const scaled = (k: number, g: THREE.BufferGeometry, rough: number) => solid(g.scale(k, k, k), rough);
/**
 * A hand closed around something. `at` is the middle of the thing and `fat` its radius, `wrist` points from the thing to
 * the wrist, `back` is where the back of the hand looks, and `arm` is the way to the elbow.
 */
export function holding(pose: Pose, at: At, fat: number, wrist: At, back: At, arm: At, left = false) {
  const h = hand(0, 0, 0, pose), w = new THREE.Vector3(...wrist).normalize(), b = new THREE.Vector3(...back), v = new THREE.Vector3(...arm).normalize();
  b.addScaledVector(w, -b.dot(w)).normalize();
  // A left hand is the right hand in a mirror.
  const x = b.clone().cross(w).multiplyScalar(left ? -1 : 1);
  new THREE.Matrix4().makeBasis(x, b, w).scale(new THREE.Vector3(1.75, 1.75, 1.75)).setPosition(new THREE.Vector3(...at).addScaledVector(b, fat + 0.027).addScaledVector(w, -0.035)).decompose(h.position, h.quaternion, h.scale);
  h.name = "hand";
  h.children.find((c) => c.name === "arm")!.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(v.dot(x), v.dot(b), v.dot(w)));
  return h;
}
/** The right hand on an upright grip, thumb on top. */
export const gripped = (pose: Pose, at: At, fat = 0.045, lean = 0) => holding(pose, at, fat, [0.12, -0.1 - lean, 1], [1, 0.12, 0], [0.42, -0.5, 1]);
/** The left hand under a barrel. */
export const under = (at: At, fat: number) => holding(CUP, at, fat, [-1, -0.35, 0.5], [-0.35, -1, 0.1], [-0.62, -0.6, 0.75], true);
/** Points the front of a tool a little to the middle of the screen, so you see its side. */
export const aimed = (g: THREE.Group, turn: number, up = 0) => (g.rotation.set(up, turn, 0), g);
export const make = (x: number, y: number, z: number, ...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.userData.at = [x, y, z]; m.forEach((o) => { o.position.add(new THREE.Vector3(x, y, z)); g.add(o); }); return g; };
/** Many small pieces that fly out of one spot, forever. The game moves them. */
export function bits(name: string, count: number, geo: THREE.BufferGeometry, material: THREE.Material, at: At) {
  const m = new THREE.InstancedMesh(geo, material, count);
  m.name = name;
  m.position.set(...at);
  m.frustumCulled = false;
  for (let i = 0; i < count; i++) m.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0));
  return m;
}

/** Puffs of smoke or fire. `userData.fly` moves them: `spot` gets the number, the age from 0 to 1, a seed and the piece to place. */
export function firePuffs(name: string, count: number, color: string, opacity: number) {
  const m = bits(name, count, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), [0, 0, 0]), piece = new THREE.Object3D();
  m.userData.fly = (clock: number, rate: number, spot: (i: number, k: number, seed: number, piece: THREE.Object3D) => void) => {
    for (let i = 0; i < count; i++) {
      const age = clock * rate + i / count;
      spot(i, age % 1, Math.floor(age) * 7.31 + i * 2.4, piece);
      piece.updateMatrix();
      m.setMatrixAt(i, piece.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  return m;
}

function scissors() {
  const on = sheet(0, 0), half = (s: number) => {
    const g = join(
      plate(on, "#d3d8e2", 0.05, [[14, 11], [-52, 12], [-97, -3], [-60, -7], [4, -11], [14, -8]], 3, 0, 0.018), plate(on, "#f3f6fb", 0.056, [[-4, 8.5], [-52, 9.5], [-88, -0.5], [-52, 4]], 2, 0, 0.012),
      // The golden arm, the ring and the red grip inside it.
      plate(on, BRIGHT, 0.13, [[4, -11], [14, -10], [34, -24], [48, -28], [44, -8], [28, -1], [14, 11], [4, 8]], 6), part(new THREE.TorusGeometry(1, 0.2, 12, 36), BRIGHT, on(68, -19), [0.35, 0.225, 0.4], [0, Math.PI / 2, 0.12]), part(new THREE.TorusGeometry(1, 0.22, 12, 36), "#d8241f", on(68, -19), [0.275, 0.155, 0.38], [0, Math.PI / 2, 0.12]),
    ).rotateZ(-s * Math.PI / 2).translate(0, s * 0.028, 0);
    const m = scaled(0.39, g, 0.26);
    m.name = "blade";
    m.add(holding(WRAP, [s * 0.095, s * 0.011, 0.385], 0.026, [s * 0.28, -0.12, 1], [0, 1, 0.1], [s * 0.45, -0.42, 1], s < 0));
    return m;
  };
  const bolt = scaled(0.39, join(part(new THREE.CylinderGeometry(0.085, 0.095, 0.17, 24), BRIGHT), part(ball, "#ffd05e", [0, 0.085, 0], [0.065, 0.03, 0.065])), 0.22);
  return aimed(make(-0.2, 0.13, -0.36, half(1), half(-1), bolt), 0.14, 0.12);
}
function chainsaw() {
  const on = sheet(638, 262), k = 0.44, y = 264.5, from = 462, to = 545;
  const nose = (r1: number): [number, number][] => [[to, y - r1], ...Array.from({ length: 11 }, (_, i): [number, number] => { const a = (i / 10) * Math.PI; return [from - Math.sin(a) * r1, y - Math.cos(a) * r1]; }), [to, y + r1]];
  const bar = scaled(k, join(plate(on, "#c3cad8", 0.055, nose(21), 1, 0, 0.012), plate(on, "#dfe4ee", 0.066, [[545, 254], [470, 254], [464, 264], [470, 274], [545, 274]], 5, 0, 0.01), ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 20), "#9aa2b2", on(461, y, s * 0.034), 1, [0, 0, Math.PI / 2]))), 0.3);
  bar.name = "bar";
  // The chain goes around the bar: straight, around the nose, and back. `run` moves it along.
  const r = 23.5, flat = to - from, loop = flat * 2 + Math.PI * r, count = 28, tooth = join(part(soft(0.13, 0.055, 0.085, 0.016, 1), "#33313a"), part(soft(0.06, 0.07, 0.05, 0.012, 1), "#9aa1b1", [0, 0.045, 0.01], 1, [0.3, 0, 0])).scale(k, k, k);
  const chain = new THREE.InstancedMesh(tooth, painted(0.3), count), spot = new THREE.Matrix4();
  chain.name = "chain";
  chain.frustumCulled = false;
  chain.userData.run = (way: number) => {
    for (let i = 0; i < count; i++) {
      const d = (((i / count) * loop + way) % loop + loop) % loop, a = d < flat ? 0 : d < flat + Math.PI * r ? (d - flat) / r : Math.PI;
      const px = d < flat ? to - d : a < Math.PI ? from - Math.sin(a) * r : from + (d - flat - Math.PI * r), p = on(px, y - Math.cos(a) * r);
      chain.setMatrixAt(i, spot.makeRotationX(-a).setPosition(0, p[1] * k, p[2] * k));
    }
    chain.instanceMatrix.needsUpdate = true;
  };
  chain.userData.run(0);
  const flake = [-1, 1].flatMap((s) => [part(new THREE.CylinderGeometry(0.17, 0.18, 0.05, 28), BRIGHT, on(577, 274, s * 0.315), 1, [0, 0, Math.PI / 2]), part(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 28), "#c98a1c", on(577, 274, s * 0.336), 1, [0, 0, Math.PI / 2]), ...[0, 1, 2].map((i) => part(soft(0.02, 0.23, 0.028, 0.008, 1), SNOW, on(577, 274, s * 0.35), 1, [i * 1.047, 0, 0])), ...Array.from({ length: 6 }, (_, i) => part(soft(0.02, 0.022, 0.085, 0.006, 1), SNOW, on(577 + Math.sin(i * 1.047) * 7.5, 274 - Math.cos(i * 1.047) * 7.5, s * 0.35), 1, [-i * 1.047, 0, 0]))]);
  // The candy cane handle, in short red and white pieces.
  const line = new THREE.CatmullRomCurve3([on(600, 238), on(616, 233), on(633, 236), on(642, 248), on(642, 268), on(635, 283), on(620, 289), on(604, 288)].map((p) => new THREE.Vector3(...p))), stripes = 15;
  const candy = Array.from({ length: stripes }, (_, i) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 4 }, (_, j) => line.getPointAt((i + j / 3) / stripes))), 4, 0.083, 14), i % 2 ? SNOW : "#dd2a24", [0, 0, 0], 1, [0, 0, 0], 0.15));
  const body = join(
    plate(on, "#d3221c", 0.56, [[548, 247], [592, 247], [612, 268], [612, 300], [548, 300]], 6), plate(on, "#e02a22", 0.42, [[553, 229], [590, 229], [597, 250], [548, 250]], 6),
    plate(on, BRIGHT, 0.62, [[540, 240], [550, 240], [550, 304], [540, 304]], 3), plate(on, BRIGHT, 0.62, [[540, 297], [613, 297], [613, 304], [540, 304]], 3), plate(on, BRIGHT, 0.3, [[590, 229], [600, 229], [604, 246], [594, 246]], 3), part(soft(0.24, 0.24, 0.12, 0.04), BRIGHT, on(610, 288)),
    ...flake, ...[[556, 254], [592, 258], [556, 292], [604, 292]].flatMap(([x, z]) => screw(on, x, z, 0.285)),
    // Air slots on top, the starter on the far side, and two exhaust pipes.
    ...[-0.12, -0.04, 0.04, 0.12].map((x) => part(soft(0.04, 0.02, 0.24, 0.008, 1), "#7d1512", on(571, 228.6, x))), part(soft(0.12, 0.26, 0.4, 0.05), "#37343d", on(572, 262, 0.33)),
    pipe("#4a4752", 0.048, on(547, 246, 0.05), on(546, 224, 0.05), on(552, 213, 0.05), on(575, 211, 0.05)), pipe("#37343d", 0.048, on(560, 240, -0.09), on(560, 222, -0.09), on(565, 213, -0.09), on(577, 211, -0.09)), ...[[576, 0.05], [578, -0.09]].map(([z, x]) => part(new THREE.TorusGeometry(0.045, 0.018, 8, 18), "#5d5966", on(z, 211, x))),
  );
  // A second handle over the front, for the left hand.
  const hoop = pipe("#4a4752", 0.05, on(556, 290, -0.33), on(556, 250, -0.4), on(556, 208, -0.36), on(556, 196, -0.2), on(556, 196, 0.1), on(556, 205, 0.27), on(556, 235, 0.3));
  const smoke = bits("smoke", 14, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#b9b3cf", transparent: true, opacity: 0.2, depthWrite: false }), on(578, 208, -0.02).map((v) => v * k) as At);
  const side = on(556, 238, -0.4).map((v) => v * k) as At;
  return aimed(make(-0.1, 0.02, -0.14, bar, chain, scaled(k, join(body, hoop, ...candy), 0.28), smoke, gripped(WRAP, on(641, 262).map((v) => v * k) as At, 0.037), holding(WRAP, side, 0.024, [-0.25, -0.25, 1], [-1, 0.15, 0], [-0.45, -0.75, 1], true)), 0.2, 0.05);
}
function carrotGun() {
  const on = sheet(816, 303), k = 0.37;
  // The carrot has shallow lines around it.
  const line = Array.from({ length: 40 }, (_, i): [number, number] => { const u = i / 39, px = 683 + u * 60; return [px, Math.sqrt(Math.min(1, u * 9)) * (0.085 + 0.13 * Math.sqrt(u)) * (1 - 0.045 * Math.max(0, Math.sin(u * 30 + Math.sin(u * 9))) ** 6)]; });
  const carrot = scaled(k, join(barrel(on, 254, "#f27a14", ...line), ...[[-0.05, 0], [0.09, -0.35], [0.09, 0.4], [-0.02, 0.1]].map(([x, a], i) => part(ball, i % 2 ? LEAF : "#2f8736", on(672 + (i === 3 ? -4 : 0), 254 - Math.sin(a) * 13, x), [0.05, 0.055, 0.15], [a, 0, 0]))), 0.38), antlers = scaled(k, horns(on), 0.6);
  carrot.name = "carrot";
  antlers.name = "horns";
  const shiny = join(
    plate(on, "#d3221c", 0.565, [[754, 227], [770, 227], [770, 270], [754, 270]], 3), plate(on, "#2c8540", 0.55, [[750.5, 228], [773.5, 228], [773.5, 269], [750.5, 269]], 3), ...screw(on, 762, 238, 0.285, 0.042), ...screw(on, 762, 260, 0.285, 0.042),
    ...trigger(on, 788, 290),
  );
  const wood = join(
    band(on, 254, BARK, 740, 750, 0.285), plate(on, WOOD, 0.5, [[748, 231], [815, 231], [815, 278], [748, 278]], 6), plate(on, "#84492a", 0.53, [[806, 230], [817, 230], [817, 279], [806, 279]], 4), plate(on, "#84492a", 0.53, [[748, 272], [815, 272], [815, 280], [748, 280]], 3),
    // Gaps between the planks.
    ...[243, 256, 266].flatMap((y) => [-1, 1].map((s) => part(soft(0.012, 0.018, 0.34, 0.005, 1), "#5f3420", on(790, y, s * 0.25)))), ...[-0.12, 0.02, 0.14].map((x) => part(soft(0.018, 0.012, 0.42, 0.005, 1), "#5f3420", on(794, 231, x))), ...[-1, 1].map((s) => part(new THREE.CylinderGeometry(0.08, 0.09, 0.05, 20), "#6d3c22", on(797, 253, s * 0.26), 1, [0, 0, Math.PI / 2])),
    barrel(on, 252, BARK, [815, 0], [815, 0.24], [820, 0.245], [832, 0.17], [834, 0]),
    plate(on, "#4a2a1c", 0.27, [[796, 277], [828, 277], [839, 325], [809, 333]], 6, 0, 0.05), plate(on, "#8b5130", 0.3, [[804, 284], [822, 284], [830, 320], [813, 324]], 4),
  );
  const nose = scaled(k, part(ball, "#ff2a20", on(845, 252), 0.17, [0, 0, 0], 0.05), 0.12), glow = nose.material as THREE.MeshStandardMaterial;
  glow.emissive.set("#ff1a10");
  glow.emissiveIntensity = 0.55;
  nose.name = "nose";
  // A red halo that flares up with every shot.
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc([[0, "#ffffff"], [0.3, "#ffffff80"], [1, "#ffffff00"]]), color: "#ff3a20", transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.name = "halo";
  halo.position.set(...on(850, 252)).multiplyScalar(k);
  return aimed(make(-0.1, 0.05, -0.18, carrot, antlers, scaled(k, shiny, 0.32), scaled(k, wood, 0.72), nose, halo, gripped(TRIGGER, on(818, 305).map((v) => v * k) as At, 0.05, 0.2), under(on(752, 254).map((v) => v * k) as At, 0.105)), 0.2, 0.04);
}
function launcher() {
  const on = sheet(1044, 308), k = 0.375, tip = scaled(k, rocket(on), 0.35);
  tip.name = "tip";
  const shiny = join(
    band(on, 256, GREEN, 972, 1070, 0.262), ...[0.9, 2.2, 4.1, 5.4].map((a) => { const p = on(1020, 256); return part(soft(0.03, 0.012, 0.8, 0.005, 1), "#1f6630", [Math.cos(a) * 0.262, p[1] + Math.sin(a) * 0.262, p[2]], 1, [0, 0, a - Math.PI / 2]); }),
    barrel(on, 256, "#4a413c", [941, 0.21], [941, 0.27], [943, 0.29], [956, 0.29], [958, 0.27]), band(on, 256, BRIGHT, 957, 977, 0.31, 3.5), band(on, 256, BRIGHT, 1063, 1080, 0.305, 3.5), band(on, 256, "#4a413c", 1078, 1092, 0.265),
    barrel(on, 256, BRIGHT, [1088, 0.24], [1089, 0.29], [1094, 0.315], [1108, 0.325], [1114, 0.315], [1116, 0.29], [1114, 0.24], [1098, 0.22]), barrel(on, 256, "#1c1512", [1099, 0.225], [1100, 0]),
    part(soft(0.17, 0.08, 0.26, 0.03), BRIGHT, on(1046, 229)), ...trigger(on, 1017, 297),
  );
  const wood = join(plate(on, BARK, 0.24, [[997, 277], [1058, 277], [1055, 286], [1001, 286]], 3), plate(on, WOOD, 0.25, [[1030, 283], [1056, 283], [1062, 329], [1031, 333]], 6, 0, 0.05), ...[-1, 1].flatMap((s) => [1040, 1050].map((px) => part(soft(0.012, 0.36, 0.014, 0.005, 1), "#6d3c22", on(px, 307, s * 0.125), 1, [-0.1, 0, 0]))), pipe("#b98a55", 0.026, on(1046, 226), on(1048, 211), on(1057, 201), on(1072, 197)));
  // The fuse is always lit and throws real sparks.
  const at = on(1073, 196).map((v) => v * k) as At, spark = bits("spark", 26, new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: "#ffffff" }), at), hot = new THREE.Mesh(new THREE.SphereGeometry(0.017, 12, 8), new THREE.MeshBasicMaterial({ color: "#fff3b0" })), smoke = bits("smoke", 12, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#cfc6de", transparent: true, opacity: 0.22, depthWrite: false }), on(1118, 256).map((v) => v * k) as At);
  hot.name = "hot";
  hot.position.set(...at);
  return aimed(make(-0.1, 0.03, -0.26, tip, scaled(k, shiny, 0.3), scaled(k, wood, 0.7), spark, hot, smoke, gripped(TRIGGER, on(1045, 309).map((v) => v * k) as At, 0.045, 0.1), under(on(990, 256).map((v) => v * k) as At, 0.11)), 0.2, 0.03);
}
function santaBell() {
  const on = sheet(0, 188), k = 0.31, y = (py: number) => on(0, py)[1], lathe = (color: string, ...l: [number, number][]) => part(new THREE.LatheGeometry(l.map(([r, py]) => new THREE.Vector2(r, y(py))), 40), color, [0, 0, 0], 1, [0, 0, 0], 0.2);
  const shiny = join(
    lathe(BRIGHT, [0.4, 327], [0.45, 334], [0.485, 332], [0.495, 326], [0.45, 317], [0.405, 312], [0.4, 308], [0.375, 305], [0.33, 296], [0.29, 284], [0.262, 270], [0.235, 260], [0.19, 253], [0.12, 249.5], [0.1, 246], [0.11, 243], [0.1, 240], [0, 240]), lathe("#8a5a14", [0, 262], [0.2, 266], [0.25, 284], [0.33, 308], [0.4, 327]),
    part(ball, BRIGHT, [0, y(157), 0], [0.115, 0.09, 0.115]), lathe(BRIGHT, [0.09, 167], [0.105, 165], [0.09, 162]),
  );
  // Leaves, berries and the bow face the player.
  const front = 0.13, dressed = join(bow().translate(0, y(232), front), holly(0, y(231), front + 0.09, 0), holly(0.03, y(233), front + 0.08, -1.25, 0.8), holly(-0.03, y(233), front + 0.08, 1.35, 0.8), ...[[0, 238], [-0.065, 231], [0.065, 231]].map(([x, py]) => part(ball, "#e02a22", [x, y(py), front + 0.15], 0.052)));
  const wood = lathe("#8b4d2b", [0.07, 241], [0.085, 226], [0.1, 212], [0.135, 198], [0.158, 184], [0.15, 173], [0.115, 167], [0, 166]);
  const clapper = scaled(k, join(part(ball, BRIGHT, [0, y(330) - y(262), 0], 0.1), part(tube, "#c98a1c", [0, (y(330) - y(262)) / 2, 0], [0.025, 0.66, 0.025])), 0.3);
  clapper.name = "clapper";
  clapper.position.y = y(262) * k;
  return make(-0.08, 0.24, -0.14, scaled(k, shiny, 0.24), scaled(k, dressed, 0.5), scaled(k, wood, 0.45), clapper, gripped(WRAP, [0, 0, 0], 0.045));
}
/** A candy cane as a string of short red and white pieces. It stands upright, and is about 1.5 high. */
const candyCane = () => {
  const line = new THREE.CatmullRomCurve3([[0, -0.75, 0], [0, -0.3, 0], [0, 0.15, 0], [0, 0.45, 0], [0.07, 0.66, 0], [0.26, 0.76, 0], [0.45, 0.66, 0], [0.51, 0.44, 0]].map((p) => new THREE.Vector3(...p))), n = 17;
  return join(...Array.from({ length: n }, (_, i) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 4 }, (_, j) => line.getPointAt((i + j / 3) / n))), 4, 0.105, 16), i % 2 ? SNOW : "#dd2a24", [0, 0, 0], 1, [0, 0, 0], 0.12)), part(ball, "#dd2a24", [0, -0.75, 0], [0.105, 0.05, 0.105]), part(ball, "#dd2a24", [0.51, 0.44, 0], [0.105, 0.05, 0.105]));
};
const dressed = () => join(once("cane", candyCane), bow().scale(0.5, 0.5, 0.5).translate(0, 0.2, 0.14));
function caneInHand() {
  const k = 0.5, cane = scaled(k, dressed().translate(0, 0.42, 0), 0.22);
  cane.name = "cane";
  cane.rotation.set(-0.35, 0.5, -0.1);
  return make(-0.06, 0.1, -0.16, cane, gripped(WRAP, [0, 0, 0], 0.052));
}
function snowCannon() {
  const on = sheet(816, 303), k = 0.37, BLUE = "#3a78c9", up = (px: number, py: number) => on(px, py);
  const shiny = join(
    // The barrel with a wide mouth, golden bands and a cold blue body.
    barrel(on, 254, BLUE, [690, 0.2], [688, 0.27], [694, 0.29], [704, 0.25], [722, 0.18], [760, 0.18], [762, 0]), barrel(on, 254, "#12203a", [692, 0.2], [712, 0]), band(on, 254, BRIGHT, 718, 727, 0.21), band(on, 254, BRIGHT, 750, 760, 0.25), band(on, 254, BLUE, 758, 816, 0.27, 5), band(on, 254, BRIGHT, 808, 818, 0.285),
    // The funnel on top.
    ...[["#3a78c9", 0]].map(([c]) => part(new THREE.LatheGeometry([[0.1, -0.02], [0.13, 0.08], [0.3, 0.3], [0.33, 0.34], [0.3, 0.35], [0.26, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 30), c as string, up(786, 230), 1, [0, 0, 0], 0.2)), part(new THREE.TorusGeometry(0.325, 0.028, 10, 34), BRIGHT, up(786, 196), 1, [Math.PI / 2, 0, 0]),
    // A small gauge on the side.
    part(new THREE.CylinderGeometry(0.1, 0.1, 0.06, 22), BRIGHT, up(784, 254).map((v, i) => (i ? v : -0.27)) as At, 1, [0, 0, Math.PI / 2]), part(new THREE.CylinderGeometry(0.075, 0.075, 0.07, 22), "#fffdf8", up(784, 254).map((v, i) => (i ? v : -0.275)) as At, 1, [0, 0, Math.PI / 2]), part(soft(0.02, 0.07, 0.016, 0.004, 1), "#d8241f", up(784, 251).map((v, i) => (i ? v : -0.312)) as At, 1, [0.6, 0, 0]),
    ...trigger(on, 788, 290),
  );
  const wood = join(plate(on, "#4a2a1c", 0.27, [[796, 277], [828, 277], [839, 325], [809, 333]], 6, 0, 0.05), plate(on, "#8b5130", 0.3, [[804, 284], [822, 284], [830, 320], [813, 324]], 4), plate(on, WOOD, 0.24, [[735, 270], [815, 278], [815, 284], [738, 280]], 3));
  const snow = scaled(k, join(...[[0, 0.34, 0, 0.21], [0.13, 0.33, 0.09, 0.14], [-0.14, 0.32, 0.05, 0.15], [0.03, 0.32, -0.16, 0.14], [0, 0.48, 0.02, 0.15]].map(([x, y, z, r]) => { const p = up(786, 230); return part(woolly(new THREE.SphereGeometry(1, 16, 12), 0.05, 6), "#f7f9ff", [x, p[1] + y, p[2] + z], r, [0, 0, 0], 0.12); })), 0.95);
  snow.name = "snow";
  return aimed(make(-0.1, 0.05, -0.18, scaled(k, shiny, 0.28), scaled(k, wood, 0.7), snow, gripped(TRIGGER, on(818, 305).map((v) => v * k) as At, 0.05, 0.2), under(on(740, 254).map((v) => v * k) as At, 0.09)), 0.2, 0.04);
}
/** You hold the engine of the toy train like a toy car. The real one comes when you throw it. */
function trainInHand() {
  const toy = new THREE.Mesh(TRAIN[0].clone().rotateY(Math.PI / 2 + 0.55).scale(0.17, 0.17, 0.17), painted(0.4));
  toy.name = "toy";
  toy.position.set(-0.02, 0.02, -0.12);
  return make(-0.1, 0.02, -0.12, toy, holding(CUP, [0, 0.05, -0.02], 0.07, [0.3, -0.25, 1], [0.5, -1, 0], [0.42, -0.5, 1]));
}
export const flyingCane = () => { const g = new THREE.Group(), m = solid(dressed(), 0.22); m.rotation.x = Math.PI / 2; g.add(m); return g; };
export const snowball = () => { const g = new THREE.Group(); g.add(solid(once("snowball", () => part(woolly(new THREE.SphereGeometry(0.34, 16, 12), 0.03, 8), "#f7f9ff", [0, 0, 0], 1, [0, 0, 0], 0.15)), 0.95)); return g; };
/** The engine and two wagons, one behind the other, nose toward +z. */
export const toyTrain = () => { const g = new THREE.Group(); [0, 1, 3].forEach((n, i) => { const m = new THREE.Mesh(TRAIN[n], painted(0.55)); m.rotation.y = -Math.PI / 2; m.position.z = -i * 2.5; g.add(m); }); return g; };
/** Santa on a tree stump, with his legs in front of him. */
export function sittingSanta() {
  const g = new THREE.Group(), legs = [-1, 1].flatMap((s) => [part(new THREE.CapsuleGeometry(0.2, 0.42, 6, 16), "#c81c1c", [s * 0.25, 0.72, 0.42], 1, [Math.PI / 2, 0, s * -0.1]), part(new THREE.CapsuleGeometry(0.17, 0.32, 6, 16), "#c81c1c", [s * 0.28, 0.45, 0.78]), part(woolly(new THREE.TorusGeometry(0.17, 0.06, 10, 24), 0.014, 26), "#fbf7f2", [s * 0.28, 0.28, 0.78], 1, [Math.PI / 2, 0, 0], 0.1), part(soft(0.3, 0.24, 0.5, 0.1), "#2b2026", [s * 0.28, 0.12, 0.86])]);
  g.add(solid(join(...santa(), ...legs, part(new THREE.CylinderGeometry(0.52, 0.6, 0.6, 22), "#6b4028", [0, 0.3, -0.05]), part(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 22), "#d9a066", [0, 0.61, -0.05])), 0.7));
  g.traverse((o) => { o.castShadow = true; });
  return g;
}
/** A small present under a striped parachute. The parachute is the second child. */
export function dropBox() {
  const g = new THREE.Group(), box = solid(join(part(soft(0.95, 0.75, 0.95, 0.07), "#2f8a57", [0, 0.375, 0]), part(soft(1.05, 0.2, 1.05, 0.06), "#37a068", [0, 0.8, 0]), part(soft(0.2, 0.93, 1.08, 0.03), BRIGHT, [0, 0.45, 0]), part(soft(1.08, 0.93, 0.2, 0.03), BRIGHT, [0, 0.45, 0]), bow().scale(0.95, 0.95, 0.95).translate(0, 1.12, 0)), 0.45);
  const cloth = Array.from({ length: 10 }, (_, i) => part(new THREE.SphereGeometry(1.5, 5, 8, (i / 10) * 6.2832, 0.6284, 0, 1.25), i % 2 ? SNOW : "#d9261f", [0, 2.5, 0], [1, 0.8, 1], [0, 0, 0], 0.1));
  const lines = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * 6.2832; return pipe("#fff3df", 0.013, [Math.sin(a) * 0.3, 0.95, Math.cos(a) * 0.3], [Math.sin(a) * 0.9, 1.95, Math.cos(a) * 0.9], [Math.sin(a) * 1.41, 2.88, Math.cos(a) * 1.41]); });
  const chute = solid(join(...cloth, ...lines), 0.85);
  (chute.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  box.castShadow = chute.castShadow = true;
  g.add(box, chute);
  return g;
}
/** What you hold. Moving parts are named so the game can animate them. */
export const heldTools = () => [make(0, 0, 0, hand(0, 0, 0, RELAXED)), scissors(), chainsaw(), caneInHand(), baubleGun(), carrotGun(), snowCannon(), fireplaceGun(), launcher(), penguinGun(), trainInHand(), starWand(), santaBell(), moonLasso(), snowGlobe()];
/** A round golden cookie with icing and sweets on both sides. The red one is for the angry time. */
export function goldenCookie(red = false) {
  const g = new THREE.Group(), cookie = solid(join(
    part(woolly(new THREE.SphereGeometry(0.5, 40, 26), 0.02, 14), "#f0ad2c", [0, 0, 0], [1, 1, 0.26], [0, 0, 0], 0.2),
    ...[-1, 1].flatMap((s) => [part(woolly(new THREE.SphereGeometry(0.38, 36, 20), 0.035, 9), SNOW, [0, 0, s * 0.055], [1, 1, 0.26], [0, 0, 0], 0.08), ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, q = 0.075 * Math.sqrt(i + 0.6); return part(ball, ["#d92b27", "#2f9a48", "#f2b92e", "#3f86d8"][i % 4], [Math.cos(a) * q, Math.sin(a) * q, s * (0.155 - q * q * 0.28)], [0.045, 0.02, 0.02], [0, 0, i * 1.7]); })]),
  ), 0.35), shine = cookie.material as THREE.MeshStandardMaterial;
  shine.emissive.set(red ? "#b00a08" : "#a85c00");
  if (red) shine.color.set("#ff4a3c");
  shine.emissiveIntensity = 0.45;
  g.add(cookie);
  return g;
}
/** Draws each tool once for its button. */
export function thumbnails(tools: THREE.Group[]) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 10);
  r.setSize(128, 128, false);
  const key = new THREE.DirectionalLight("#fff0d8", 3.2);
  key.position.set(-1, 3, 2);
  scene.add(key, new THREE.HemisphereLight("#fff", "#c98", 2));
  const box = new THREE.Box3(), mid = new THREE.Vector3(), size = new THREE.Vector3();
  const out = tools.map((t) => {
    const hidden: THREE.Object3D[] = [];
    t.traverse((o) => { if (o.name === "arm" || o.name === "hand" || o.name === "halo") hidden.push(o); });
    const homes = hidden.map((o) => o.parent!);
    hidden.forEach((o) => o.removeFromParent());
    scene.add(t);
    box.setFromObject(t).getCenter(mid);
    const far = box.getSize(size).length() * 1.55;
    cam.position.copy(mid).add(new THREE.Vector3(-0.62, 0.5, 0.45).normalize().multiplyScalar(far));
    cam.lookAt(mid);
    r.render(scene, cam);
    scene.remove(t);
    hidden.forEach((o, i) => homes[i].add(o));
    return r.domElement.toDataURL();
  });
  r.dispose();
  r.forceContextLoss();
  return out;
}
