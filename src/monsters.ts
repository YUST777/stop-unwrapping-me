import * as THREE from "three";
import { type Parts, Rig } from "./rig";
import { type At, GOLD, type Joint, QUARTER, at, blendTo, bone, both, bright, bulb, cable, candle, chain, crown, edge, egg, eggAt, fiveStar, flame, front, fuse, grin, leaf, many, mirror, outline, rock, sculpt, solid, sticker, taper } from "./clay";
import { type P, melt } from "./hand";
import { BOSSES } from "./rules";
import { cone, join, part, seeded, soft, turned, woolly } from "./world";

// The six bosses, built after their ChatGPT sheets. All look toward +z, stand on the ground and are 5 to 6 metres tall.
export type Mood = "walk" | "steal" | "hurt";
/** `life` goes from 1 to 0, so you can see how badly he is hurt. `swing` goes from 1 to 0 after he threw or hit something. */
export type Boss = { name: string; mesh: THREE.Group; tall: number; /** His bones: hits run through them. */ rig: Rig; /** `down` goes from 0 to 1 when he falls over. */ move: (clock: number, mood: Mood, life: number, swing?: number, down?: number) => void };
type Raw = Omit<Boss, "rig"> & { parts: Parts };
/** Gives a finished figure its bones. They move after his own moves. */
const rigged = ({ parts, ...b }: Raw): Boss => {
  const rig = new Rig(b.mesh, parts, b.tall);
  let last = 0;
  // He turns first and falls afterwards, so he always falls on his back.
  b.mesh.rotation.order = "YXZ";
  return { ...b, rig, move: (clock, mood, life, swing = 0, down = 0) => { const dt = Math.min(0.05, Math.max(0, clock - last)); last = clock; b.move(clock, mood, life, swing); rig.pose(clock, dt, swing, down); } };
};
const name = (id: string) => BOSSES.find((b) => b.id === id)!.name;
const LAMPS = ["#ff3b30", "#ffd23c", "#38a3ff", "#3ddc6a", "#ff8a1c"];
const WOOD = "#8a5430", BARK = "#6e4022";

/** Every boss walks, waves and shakes in the same way, only heavier or lighter. Arms swing back and then down at you when they throw. */
function act(parts: { body: THREE.Object3D; high: number; legs: THREE.Object3D[]; arms: THREE.Object3D[]; head?: THREE.Object3D; wide: number; pace: number }, clock: number, mood: Mood, swing: number) {
  const { body, legs, arms, head, wide, pace, high } = parts, w = clock * (mood === "walk" ? pace : pace * 0.45), s = Math.sin(w), hurt = mood === "hurt", walk = mood === "walk", hit = Math.sin(Math.min(1, swing) * Math.PI);
  legs.forEach((l, i) => (l.rotation.x = walk ? s * (i ? -0.65 : 0.65) : 0));
  body.position.y = high + (walk ? Math.abs(s) * 0.16 : Math.sin(w * 2) * 0.04);
  body.rotation.set(hurt ? -0.05 : (walk ? 0.12 : 0.04) + hit * 0.3, walk ? s * 0.12 : 0, hurt ? Math.sin(clock * 40) * 0.03 : s * (walk ? 0.07 : 0.03));
  if (head) head.rotation.set(hurt ? -0.2 : Math.sin(w * 2) * 0.04, Math.sin(w * 0.5) * 0.1, hurt ? Math.sin(clock * 34) * 0.12 : 0);
  arms.forEach((a, i) => { const e = i ? 1 : -1; a.rotation.set(hurt ? -0.35 : walk ? s * 0.55 * e : -0.18 + Math.sin(w + i) * 0.1 - (i ? hit * 2.3 : 0), 0, e * (wide + (hurt ? 0.2 : Math.sin(w * 2) * 0.05))); });
}

/** Long grooves, like in old bark. */
const bark = (p: P) => 0.022 * (Math.abs(Math.sin(p[0] * 12 + Math.sin(p[1] * 4.5) * 1.4 + p[2] * 5)) + Math.abs(Math.sin(p[2] * 14 - p[0] * 4 + Math.sin(p[1] * 3.7 + 1) * 1.3))) - 0.022;
const barkColor = (p: P) => (Math.sin(p[1] * 7 + p[0] * 9) > 0.55 ? "#a8693c" : "#94582f");
let limbs: THREE.BufferGeometry | undefined;
/** A gnarled arm with a big claw hand. The shoulder is at zero, and it reaches out to +x. */
const armOf = () => (limbs ??= (() => {
  const wood = [...chain([-0.25, 0.1, 0, 0.2], [0.35, 0.02, 0.02, 0.19], [0.78, -0.12, 0.08, 0.24], [0.95, -0.62, 0.2, 0.2], [0.98, -0.88, 0.3, 0.26]),
    // Knots and a broken twig.
    ...chain([0.72, 0, 0, 0.12], [0.94, 0.32, -0.1, 0.075], [0.92, 0.5, -0.12, 0.035]), ...chain([0.94, 0.28, -0.1, 0.05], [1.12, 0.36, -0.12, 0.02]), ...chain([0.88, -0.5, 0.08, 0.1], [1.2, -0.42, 0, 0.03]),
    ...([[0.76, 0.5, 0.6, -0.1], [0.94, 0.62, 0.98, 0.02], [1.13, 0.6, 1.3, 0.06], [1.26, 0.42, 1.46, 0.0]] as const).flatMap(([x, z, x2, dy]) => chain([x, -1.0, 0.34, 0.14], [x2 * 0.6 + x * 0.4 + (x - 0.95) * 0.3, -1.32 + dy, z, 0.125], [x2 * 0.8 + x * 0.2, -1.62 + dy, z + 0.02, 0.1], [x2 * 0.55 + 0.42, -1.92 + dy, z - 0.04, 0.02])),
    ...chain([0.8, -0.9, 0.42, 0.13], [0.5, -1.02, 0.66, 0.11], [0.4, -1.28, 0.8, 0.085], [0.5, -1.5, 0.84, 0.018])];
  return sculpt((p) => fuse(p, wood, 0.07) + bark(p), [-0.5, -2.1, -0.3], [1.75, 0.65, 1.1], 0.055, barkColor);
})());
const arm = (s: number, k: number) => solid(0.85, (s < 0 ? mirror(armOf()) : armOf().clone()).scale(k, k, k));
/** Snow that lies in a thick heap on a branch and hangs over its edge. */
const heap = (y: number, r: number, turn: number, wide: number, size: number, seed: number) => {
  const roll = seeded(seed + 3), eggs = many(7, (i, k) => { const a = (k - 0.5) * wide, w = size * (0.62 + Math.sin(k * Math.PI) * 0.5) * (0.85 + roll() * 0.3); return [Math.sin(a) * r, y - Math.abs(k - 0.5) * 0.12 + roll() * 0.05, Math.cos(a) * r, w, w * 0.5, w * 0.72] as const; });
  const drips = eggs.filter((_, i) => i % 2).flatMap(([x, h, z, w]) => chain([x, h, z + w * 0.3, w * 0.42], [x * 1.12, h - w * (0.75 + roll() * 0.5), z * 1.12 + w * 0.2, w * 0.2]));
  return sculpt((p) => { let d = fuse(p, drips, 0.08); for (const e of eggs) d = melt(d, eggAt(p, ...e), 0.09); return d; }, [-r - size, y - size * 1.7, -0.1], [r + size, y + size, r + size * 1.2], 0.06, () => "#f4f8ff", 0.35).rotateY(turn);
};
/** A tuft of needles: thick in the middle, pointed, and its tip bends up again. */
const NEEDLES = (() => { const g = new THREE.SphereGeometry(1, 9, 9), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const t = Math.min(1, Math.max(0, (1 - p.getY(i)) / 2)), w = Math.sin(Math.min(1, t * 1.9) * QUARTER) * (1 - t) ** 0.62 * 1.55, a = Math.atan2(p.getZ(i), p.getX(i)); p.setXYZ(i, Math.cos(a) * w, -t, Math.sin(a) * w * 0.42 + (a > 0 ? 0.1 * w * (1 - Math.abs(Math.cos(a))) : 0) + t * t * 0.24); } g.computeVertexNormals(); return g; })();
const GREENS = ["#237a3b", "#2b8a45", "#1c6832", "#34994e"];
/** One storey of branches. Three rows of tufts lie over each other, and the lowest one stands out most. */
const storey = (y: number, r: number, n: number, long: number, wide: number) => [[0.3, 0.46, 0.4, 0.8], [0.13, 0.66, 0.55, 0.92], [0, 0.8, 0.72, 1]].flatMap(([up, near, lean, k], j) => many(Math.round(n * (0.72 + j * 0.14)), (i) => { const q = Math.sin(i * 12.9 + y * 7 + j * 3.1), a = ((i + j * 0.5) / Math.round(n * (0.72 + j * 0.14))) * 6.283 + q * 0.06; if (y > 2.2 && y < 4 && Math.cos(a) > (y < 3 ? 0.62 : 0.72)) return []; return [part(NEEDLES, GREENS[(i * 3 + j) % 4], [0, 0, 0], [wide, long * k * (1 + q * 0.13), wide], [-lean - q * 0.07, 0, q * 0.12], -0.55).translate(0, 0, r * near).rotateY(a).translate(0, y + up * long + q * 0.03, 0)]; }).flat());

function madTree(): Raw {
  const g = new THREE.Group();
  // The face is carved into one block of wood and leaves: a thick brow, cheeks, lips, and holes with a fire behind them.
  const deep = (x: number, y: number) => 0.62 + 0.9 * Math.sqrt(Math.max(0.03, 1 - (x / 1.08) ** 2 - ((y - 3.02) / 1.2) ** 2)) + (3.02 - y) * 0.3;
  const mouth = grin(0.86, 3.2, 2.98, 2.24, 5, 0.29), eye = ([[0.13, 3.42], [0.36, 3.27], [0.7, 3.32], [0.88, 3.66], [0.8, 3.86]] as [number, number][]), inMouth = outline(mouth), inEye = outline(eye);
  const brow = chain([0.03, 3.42, 1.55, 0.13], [0.42, 3.72, 1.5, 0.17], [0.8, 4.0, 1.22, 0.14], [1.12, 4.26, 0.86, 0.03]), nose = chain([0, 3.42, 1.55, 0.09], [0, 3.27, 1.68, 0.15]), cheek = chain([0.5, 3.12, 1.42, 0.13], [0.88, 3.24, 1.1, 0.13]);
  const face = sculpt((p) => {
    const x = Math.abs(p[0]), q: P = [x, p[1], p[2]], z = p[2] - (3.02 - p[1]) * 0.3;
    let d = eggAt([p[0], p[1], z], 0, 3.02, 0.62, 1.08, 1.2, 0.9);
    d = fuse(q, cheek, 0.16, d);
    d = fuse(p, nose, 0.06, d);
    // Grooves run down the skin like needles.
    d += 0.013 * Math.sin(p[0] * 26 + Math.sin(p[1] * 6) * 1.6) * (p[2] > 0.5 ? 1 : 0);
    if (p[2] > 0.6) {
      const m = inMouth(p[0], p[1]), e = inEye(x, p[1]), hole = Math.min(m, e);
      d -= 0.075 * Math.exp(-((Math.max(0, hole) / 0.075) ** 2));
      d = Math.max(d, -Math.max(hole, -(d + 0.34)));
    }
    return fuse(q, brow, 0.05, d);
  }, [-1.25, 1.75, -0.1], [1.25, 4.35, 2.05], 0.036, (p) => (p[1] > 3.42 + Math.abs(p[0]) * 0.68 && p[2] > 1 ? "#1d6e35" : Math.min(inMouth(p[0], p[1]), inEye(Math.abs(p[0]), p[1])) < -0.012 && p[2] > 0.9 ? "#ff9a1e" : "#2a8443"), 0.7);
  const body = solid(0.72, part(new THREE.CylinderGeometry(0.08, 1.3, 3.7, 20), "#0f3a1d", [0, 3.1, 0], 1, [0, 0, 0], 0.4), face,
    ...storey(4.62, 0.42, 9, 0.62, 0.21), ...storey(4.15, 0.78, 12, 0.72, 0.25), ...storey(3.6, 1.1, 15, 0.8, 0.28), ...storey(3.0, 1.3, 17, 0.86, 0.3), ...storey(2.4, 1.5, 19, 0.9, 0.32), ...storey(1.72, 1.74, 21, 0.98, 0.34),
    // Tufts hang over his forehead and grow out next to his cheeks.
    ...many(9, (i) => { const a = (i - 4) * 0.19; return part(NEEDLES, GREENS[i % 4], [0, 0, 0], [0.25, 0.62 - Math.abs(i - 4) * 0.02, 0.25], [-0.42, 0, -a * 0.5], -0.55).translate(0, 0, 0.98).rotateY(a).translate(0, 4.42 - (i % 2) * 0.1, 0.14); }), ...both((s) => many(5, (i) => part(NEEDLES, GREENS[(i + 1) % 4], [0, 0, 0], [0.24, 0.66, 0.24], [-0.35, 0, s * 0.5], -0.55).translate(0, 0, 1.05).rotateY(s * (0.98 + (i % 2) * 0.1)).translate(0, 3.9 - i * 0.36, 0.12))),
    heap(4.95, 0.2, 0.3, 2.6, 0.28, 1), heap(4.38, 0.62, -0.75, 1.5, 0.3, 2), heap(3.72, 1.0, 1.35, 0.8, 0.3, 3), heap(3.2, 1.25, -1.5, 0.75, 0.34, 4), heap(1.62, 1.72, -0.62, 0.62, 0.36, 5), heap(1.55, 1.78, 0.72, 0.42, 0.32, 6), heap(3.4, 1.15, 3.0, 0.9, 0.36, 7), heap(2.0, 1.65, 2.5, 0.6, 0.4, 8), heap(2.1, 1.6, -2.3, 0.55, 0.38, 9));
  const sash = many(13, (i, k): At => { const a = -1.75 + k * 3.5; return [Math.sin(a) * 1.76, 2.3 - Math.cos(a * 0.9) * 0.5 + Math.sin(k * 25) * 0.04, Math.cos(a) * 1.96]; }), more: At[] = [[0.62, 4.62, 0.42], [0.98, 4.2, 0.5], [-1.2, 3.65, 0.62], [1.42, 3.05, 0.6], [-0.5, 4.75, 0.3], [0.2, 4.3, -0.85], [-0.8, 3.4, -1.05], [0.9, 2.6, -1.3], [-0.6, 1.9, -1.65]];
  const caps = solid(0.6, cable("#1b2a1f", 0.04, false, ...sash), ...sash.map(([x, y, z]) => part(new THREE.CylinderGeometry(0.075, 0.095, 0.13, 10), "#1b2a1f", [x * 1.02, y - 0.08, z * 1.02])));
  const lamps = LAMPS.map((c, j) => bright(...[...sash.map(([x, y, z]): At => [x * 1.02, y - 0.12, z * 1.02]), ...more].filter((_, i) => i % 5 === j).map((p, i) => bulb(c, p, 0.145, [Math.PI, 0, 0]))));
  const glow = bright(sticker(mouth, deep, -0.2, candle(0, 2.72, 0.95, "#fff57a", "#ff9a14")), ...both((s) => [sticker(eye.map(([x, y]) => [x * s, y]), deep, -0.12, candle(s * 0.5, 3.5, 0.42, "#fff57a", "#ffa61c")), egg("#e8590c", [s * 0.48, 3.5, deep(s * 0.48, 3.5) - 0.1], [0.12, 0.15, 0.06], [0, 0, 0], 0), egg("#5a1404", [s * 0.47, 3.5, deep(s * 0.47, 3.5) - 0.05], [0.055, 0.085, 0.04], [0, 0, 0], 0)]));
  const star = at(0, 5.12, 0, solid(0.35, part(fiveStar(0.5, 0.16), GOLD, [0, 0.36, 0], 1, [0, 0, -0.14], 0.2)));
  const roots = sculpt((p) => Math.max(-0.02 - p[1], fuse(p, FOOT, 0.1) + bark(p)), [-0.95, -0.05, -0.75], [1.05, 1.5, 1.15], 0.055, barkColor), arms = both((s) => [at(s * 1.05, 2.75, 0.15, arm(s, 0.98))]), legs = both((s) => [at(s * 0.6, 1.25, 0, solid(0.85, (s < 0 ? mirror(roots) : roots).clone().translate(0, -1.25, 0)))]);
  const top = at(0, 1, 0, at(0, -1, 0, body, caps, glow, ...lamps, star, ...arms));
  g.add(top, ...legs);
  return { name: name("tree"), parts: { body: top, trunk: top.children[0], arms, legs }, mesh: g, tall: 6, move: (clock, mood, life, swing = 0) => {
    act({ body: top, high: 1, legs, arms, wide: 0, pace: 9 }, clock, mood, swing);
    star.rotation.z = (1 - life) * 0.9 + Math.sin(clock * 9) * 0.05;
    lamps.forEach((l, i) => (l.visible = Math.sin(clock * 3 + i * 1.3) > -0.75));
    // Every cut takes some of his height. The fire in his head flickers.
    top.scale.set(1, 0.84 + life * 0.16, 1);
    (glow.material as THREE.MeshBasicMaterial).color.setScalar(mood === "hurt" ? 0.5 + Math.random() * 0.5 : 0.92 + Math.sin(clock * 11) * 0.08);
  } };
}
const FOOT = [...chain([-0.05, 1.45, 0, 0.36], [0, 0.95, 0, 0.27], [0.02, 0.5, 0.02, 0.3]), ...([[-0.6, 0.55, 0.62], [-0.02, 0.85, 0.72], [0.52, 0.6, 0.66], [0.72, -0.08, 0.6], [0.1, -0.5, 0.5], [-0.5, -0.15, 0.5]] as const).flatMap(([x, z, k]) => chain([0.02, 0.5, 0.02, 0.24], [x * 0.55, 0.28, z * 0.55, 0.19], [x * 0.95, 0.12, z * 0.95, 0.13 * k + 0.05], [x * 1.25, 0.02, z * 1.25, 0.03]))];

/** A big ball of cables with one eye. */
function tangle(): Raw {
  const g = new THREE.Group(), roll = seeded(11), GREENS = ["#1d5a34", "#24683c", "#184a2b", "#2b7545"], R = 1.62;
  const wind = (n: number, r: number, thick: number) => many(n, (i) => {
    const tilt = (roll() - 0.5) * 1.5, turn = roll() * 6.28, wave = 0.1 + roll() * 0.12, k = 2 + Math.floor(roll() * 3), shift = (roll() - 0.5) * 1.1;
    return cable(GREENS[i % 4], thick * (0.85 + roll() * 0.4), true, ...many(15, (j) => {
      const a = (j / 15) * 6.283, v = new THREE.Vector3(Math.cos(a), shift + Math.sin(a * k + i) * wave, Math.sin(a)).applyEuler(new THREE.Euler(tilt, turn, tilt * 0.6)).normalize().multiplyScalar(r * (1 + Math.sin(a * 5 + i) * 0.03));
      const p: At = [v.x, 2.15 + v.y * 0.98, v.z * 0.92];
      // Behind the eye and the mouth the cables stay low.
      if (p[2] > 0 && Math.hypot(p[0] / 1.15, (p[1] - 2.2) / 1.05) < 1) p[2] *= 0.8;
      return p;
    }));
  });
  const face: At = [0, 2.15, 0.35], FR: At = [1.32, 1.35, 1.2], deep = front(face, FR), lips = many(18, (i): [number, number] => { const a = (i / 18) * 6.283, x = Math.cos(a) * 1.0; return [x, 1.78 + Math.sin(a) * (Math.sin(a) < 0 ? 0.62 : 0.12) + 0.32 * x * x]; });
  const body = solid(0.55, egg("#123a22", [0, 2.15, 0], [1.5, 1.5, 1.4]), ...wind(34, R, 0.105), ...many(3, (i) => cable(GREENS[i], 0.1, true, ...lips.map(([x, y]): At => [x * (1.05 + i * 0.07), 1.76 + (y - 1.76) * (1.05 + i * 0.13), deep(x, y) + 0.1 - i * 0.1]))),
    egg("#1a5230", [0, 2.92, 1.0], [0.72, 0.68, 0.5]), egg("#fff2cf", [0, 2.86, 1.16], [0.56, 0.56, 0.46], [0, 0, 0], 0.12), egg("#7a4a22", [0, 2.8, 1.52], [0.24, 0.26, 0.12], [0, 0, 0], 0), egg("#160c08", [0, 2.79, 1.6], [0.14, 0.17, 0.07], [0, 0, 0], 0), egg("#ffffff", [-0.09, 2.9, 1.66], 0.05, [0, 0, 0], 0),
    ...both((s) => [part(soft(0.78, 0.26, 0.34, 0.09), "#23262b", [s * 0.33, 3.22, 1.5], 1, [0.1, s * 0.25, s * 0.34], 0.3)]),
    cable("#1d5a34", 0.1, false, [0.2, 3.5, 0], [0.1, 4.2, -0.1], [-0.35, 4.55, 0], [-0.85, 4.3, 0.1]), part(soft(0.34, 0.42, 0.34, 0.08), "#23262b", [-0.98, 4.14, 0.12], 1, [0, 0, -0.6]), ...both((s) => [part(new THREE.CylinderGeometry(0.035, 0.035, 0.26, 8), GOLD, [-1.12 + s * 0.08, 3.86, 0.12], 1, [0, 0, -0.6])]));
  const spots: [At, number][] = [[[0.75, 3.7, 0.5], 0.27], [[-1.15, 3.3, 0.6], 0.26], [[1.35, 3.05, 0.5], 0.25], [[-1.65, 2.4, 0.3], 0.19], [[1.68, 2.2, 0.35], 0.19], [[0.1, 1.05, 1.5], 0.24], [[0.95, 1.2, 1.25], 0.21], [[-0.95, 1.1, 1.2], 0.19], [[0, 3.6, -0.9], 0.24], [[-1, 2.6, -1.35], 0.24], [[1.1, 1.8, -1.3], 0.24], [[0, 1.4, -1.55], 0.22]];
  const out = ([x, y, z]: At): At => { const v = new THREE.Vector3(x, y - 2.15, z).normalize(), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); return [e.x, e.y, e.z]; };
  body.add(solid(0.5, ...spots.map(([p, r]) => part(new THREE.CylinderGeometry(r * 0.62, r * 0.7, r * 0.9, 12), "#1a4a2c", p, 1, out(p)))));
  const teeth = bright(sticker(lips, deep, 0.0, candle(0, 1.6, 1.2, "#7a1405", "#2a0604")), ...many(13, (i) => { const low = i > 6, k = low ? (i - 9.5) / 3 : (i - 3) / 3.6, x = k * 0.84, y = low ? 1.36 + x * x * 0.55 : 1.86 + x * x * 0.4; return bulb(LAMPS[(i * 2 + 1) % 5], [x, y, deep(x, y) + 0.02], 0.115, low ? [0, 0, 0] : [Math.PI, 0, 0]); }));
  const lamps = LAMPS.map((c, i) => bright(...spots.filter((_, k) => k % 5 === i).map(([p, r]) => { const v = new THREE.Vector3(p[0], p[1] - 2.15, p[2]).normalize().multiplyScalar(r * 0.3); return bulb(c, [p[0] + v.x, p[1] + v.y, p[2] + v.z], r, out(p)); })));
  const arms = both((s) => [at(s * 1.45, 2.45, 0.15, solid(0.55, ...many(4, (i) => cable(GREENS[i], 0.13, false, ...many(7, (j, k): At => { const a = i * 1.57 + k * 7; return [s * (0.1 + Math.sin(k * 3) * 0.42) + Math.cos(a) * 0.14, -k * 1.15, 0.1 + k * 0.2 + Math.sin(a) * 0.14]; }))),
    part(new THREE.CylinderGeometry(0.24, 0.42, 0.24, 16), "#1b1d21", [s * 0.18, -1.12, 0.3]), part(soft(0.78, 0.66, 0.6, 0.12), "#2b2e34", [s * 0.18, -1.48, 0.32], 1, [0, 0, 0], 0.35), ...[-0.18, 0.18].flatMap((x) => [part(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 12), "#e3a13a", [s * 0.18 + x, -1.95, 0.32]), egg("#e3a13a", [s * 0.18 + x, -2.2, 0.32], 0.075)])))]);
  const legs = both((s) => [at(s * 0.72, 0.95, 0, solid(0.55, ...many(5, (i) => part(new THREE.TorusGeometry(0.33 + (i % 2) * 0.05, 0.12, 7, 18), GREENS[i % 4], [0, -i * 0.15, 0], 1, [QUARTER + (i % 2 ? 0.12 : -0.1), 0, 0])), egg("#1d2024", [0, -0.75, 0.08], [0.46, 0.22, 0.5]), ...[-0.24, 0, 0.24].map((x) => egg("#2b2e34", [x, -0.76, 0.42], [0.16, 0.18, 0.2]))))]);
  const top = at(0, 0, 0, body, teeth, ...lamps, ...arms);
  g.add(top, ...legs);
  return { name: name("tangle"), parts: { body: top, trunk: top, arms, legs }, mesh: g, tall: 4.6, move: (clock, mood, life, swing = 0) => {
    act({ body: top, high: 0, legs, arms, wide: 0.1, pace: 10 }, clock, mood, swing);
    // The lights go out one colour after the other.
    lamps.forEach((l, i) => (l.visible = i / 5 < life && (mood !== "hurt" || Math.sin(clock * 40 + i) > 0)));
  } };
}

/** Fireplace stones with a fire inside. */
function golem(): Raw {
  const g = new THREE.Group(), COAL = ["#54434a", "#483a42", "#5f4d53", "#3f333b"], HOT = "#ff6a14", BRICK = ["#a5482c", "#8f3b25", "#b8573a"], roll = seeded(5);
  let n = 0;
  const r = (where: At, size: At, rot: At = [0, 0, 0]) => rock(COAL[n % 4], where, size, [rot[0] + (roll() - 0.5) * 0.16, rot[1] + (roll() - 0.5) * 0.2, rot[2] + (roll() - 0.5) * 0.16], n++);
  const stone = solid(0.9,
    // Shoulders, sides, back and hips around the fireplace.
    ...both((s) => [r([s * 0.62, 3.5, 0.02], [0.95, 0.75, 1.2], [0, 0, -s * 0.2]), r([s * 1.08, 2.72, 0.2], [0.55, 0.95, 1.15]), r([s * 1.0, 1.88, 0.2], [0.55, 0.8, 1.05]), r([s * 0.5, 1.28, 0.05], [0.9, 0.55, 1.0], [0, 0, s * 0.2]), r([s * 0.55, 2.7, -0.55], [1.05, 0.95, 0.7]), r([s * 0.5, 1.85, -0.5], [0.95, 0.85, 0.7])]),
    r([0, 1.1, 0.1], [0.75, 0.5, 0.95]),
    // The head sits low between the shoulders.
    r([0, 3.72, 0.4], [1.15, 0.85, 0.95]), r([0, 3.36, 0.78], [0.62, 0.4, 0.4]), ...both((s) => [rock("#3a2e36", [s * 0.28, 3.96, 0.85], [0.62, 0.24, 0.36], [0.1, 0, s * 0.42], 3 + s), r([s * 0.6, 3.6, 0.55], [0.34, 0.55, 0.5]), rock("#483a42", [s * 0.5, 4.2, 0.2], [0.32, 0.5, 0.36], [0, 0, -s * 0.4], 7 + s)]),
    // The arch, the shelf and the chimney are bricks.
    ...many(9, (i, k) => { const a = -QUARTER * 1.08 + k * Math.PI * 1.08; return part(soft(0.42, 0.34, 0.42, 0.05), BRICK[i % 3], [Math.sin(a) * 0.76, 2.32 + Math.cos(a) * 0.62, 0.84], 1, [0, 0, -a], 0.3); }), ...both((s) => many(2, (i) => part(soft(0.36, 0.3, 0.42, 0.05), BRICK[(i + 1) % 3], [s * 0.8, 1.98 - i * 0.32, 0.84], 1, [0, 0, 0], 0.3))),
    ...many(5, (i) => part(soft(0.47, 0.27, 0.62, 0.06), BRICK[i % 3], [(i - 2) * 0.48, 1.42, 0.92], 1, [0, 0, 0], 0.3)), part(soft(1.3, 1.1, 0.1, 0.02), "#2a0d08", [0, 2.05, 0.62]),
    ...many(4, (j) => many(4, (i) => part(soft(0.4, 0.24, 0.24, 0.05), BRICK[(i + j) % 3], [0.72 + (i % 2 ? (i - 2) * 0.23 : 0), 3.95 + j * 0.26, -0.5 + (i % 2 ? 0 : (i - 1) * 0.23)], 1, [0, i % 2 ? QUARTER : 0, 0], 0.3))).flat(), part(soft(0.86, 0.2, 0.86, 0.06), "#8f3b25", [0.72, 5.0, -0.5]));
  // What glows between the stones.
  const inside = bright(part(soft(2.2, 2.3, 1.15, 0.3), HOT, [0, 2.45, -0.02], 1, [0, 0, 0], -0.2), part(soft(1.0, 0.5, 0.7, 0.2), HOT, [0, 3.65, 0.25]), ...both((s) => [sticker([[s * 0.1, 3.66], [s * 0.2, 3.58], [s * 0.42, 3.62], [s * 0.48, 3.84]], () => 0.92, 0, candle(s * 0.3, 3.68, 0.22, "#fff27a", "#ff9a1a"))]));
  const fire = flame(0, 1.52, 0.9, 0.42, 1.05), hair = at(0, 3.95, 0.15, flame(0, 0, 0, 0.78, 1.1)), smoke = solid(1, egg("#77727c", [0.72, 5.45, -0.5], 0.26), egg("#8a8590", [0.98, 5.68, -0.5], 0.3), egg("#77727c", [0.66, 5.86, -0.5], 0.2));
  const arms = both((s) => [at(s * 1.45, 3.35, 0.1, solid(0.9, r([s * 0.15, 0.05, 0], [0.95, 0.95, 1.05], [0, 0, -s * 0.2]), rock("#54434a", [s * 0.1, 0.55, -0.05], [0.5, 0.42, 0.55], [0, 0, s * 0.5], 9), r([s * 0.32, -0.75, 0.05], [0.68, 0.72, 0.72]), r([s * 0.38, -1.42, 0.15], [0.85, 0.72, 0.85]), r([s * 0.34, -2.02, 0.28], [0.95, 0.62, 0.8]), ...many(4, (i) => r([s * 0.34 + (i - 1.5) * 0.24, -2.34, 0.48], [0.23, 0.4, 0.42])), r([s * -0.1, -2.05, 0.6], [0.26, 0.42, 0.3])),
    bright(...bone(HOT, [s * 0.15, 0, 0, 0.36], [s * 0.34, -0.8, 0.05, 0.31], [s * 0.38, -1.5, 0.15, 0.36], [s * 0.34, -2.05, 0.28, 0.32])))]);
  const legs = both((s) => [at(s * 0.52, 1.05, 0, solid(0.9, r([0, -0.12, 0], [0.62, 0.5, 0.65]), r([s * 0.05, -0.52, 0.06], [0.58, 0.36, 0.62]), r([s * 0.05, -0.86, 0.14], [0.78, 0.36, 0.95])), bright(...bone(HOT, [0, 0, 0, 0.25], [s * 0.05, -0.8, 0.08, 0.27])))]);
  const top = at(0, 0, 0, stone, inside, fire, hair, smoke, ...arms);
  g.add(top, ...legs);
  return { name: name("golem"), parts: { body: top, trunk: top, arms, legs, loose: [fire, smoke] }, mesh: g, tall: 5, move: (clock, mood, life, swing = 0) => {
    act({ body: top, high: 0, legs, arms, wide: 0.06, pace: 7 }, clock, mood, swing);
    // Snow puts him out: his fire gets small and his stones go dark.
    const big = 0.3 + life * 0.7;
    hair.scale.set(big, big * (1 + Math.sin(clock * 13) * 0.12), big);
    hair.rotation.z = Math.sin(clock * 6) * 0.08;
    fire.scale.set(1, 1, 1);
    fire.position.y = Math.sin(clock * 15) * 0.03;
    fire.visible = life > 0.25 || Math.sin(clock * 20) > 0;
    (inside.material as THREE.MeshBasicMaterial).color.setScalar((0.25 + life * 0.75) * (0.88 + Math.sin(clock * 5) * 0.12));
    smoke.position.set(Math.sin(clock * 1.5) * 0.08, Math.sin(clock * 2) * 0.12, 0);
  } };
}

/** A wooden king with a jaw that can crack anything. */
function nutcracker(): Raw {
  const g = new THREE.Group(), RED = "#cf2a22", SKIN = "#eab784", SNOW = "#f7efdf", BLACK = "#26222a";
  const coat = solid(0.6, part(new THREE.CylinderGeometry(0.82, 0.74, 1.35, 28), RED, [0, 2.1, 0], [1.12, 1, 0.82], [0, 0, 0], 0.3), part(new THREE.CylinderGeometry(0.76, 1.08, 0.72, 28), RED, [0, 1.12, 0], [1.1, 1, 0.86], [0, 0, 0], 0.35), part(new THREE.CylinderGeometry(1.09, 1.11, 0.1, 28), "#a51f19", [0, 0.79, 0], [1.1, 1, 0.86]), part(new THREE.CylinderGeometry(0.8, 0.82, 0.26, 28), BLACK, [0, 1.5, 0], [1.13, 1, 0.86]),
    part(soft(0.56, 0.42, 0.14, 0.05), GOLD, [0, 1.5, 0.7]), part(soft(0.34, 0.22, 0.16, 0.03), BLACK, [0, 1.5, 0.71]), ...both((s) => [part(soft(0.05, 0.6, 0.05, 0.02), GOLD, [s * 0.12, 1.08, 0.86], 1, [-0.3, 0, 0]), ...[2.55, 2.2, 1.85].map((y) => egg(GOLD, [s * 0.52, y, 0.6], [0.11, 0.11, 0.08]))]),
    // Gold shoulder pads with fringe.
    ...both((s) => [egg(GOLD, [s * 1.12, 2.88, 0], [0.56, 0.2, 0.52]), part(new THREE.TorusGeometry(0.46, 0.07, 8, 26), "#ffd05a", [s * 1.12, 2.84, 0], [1.15, 1.05, 1], [QUARTER, 0, 0]), ...many(14, (i) => { const a = (i / 14) * 6.283; return part(new THREE.CapsuleGeometry(0.075, 0.28, 3, 8), "#e79e1e", [s * 1.12 + Math.cos(a) * 0.5, 2.66, Math.sin(a) * 0.46]); })]));
  const face = soft(1.42, 1.62, 1.18, 0.2, 4), brow = (s: number) => bone("#1d1719", [s * 0.12, 0.98, 0.68, 0.09], [s * 0.42, 1.12, 0.67, 0.13], [s * 0.74, 1.32, 0.56, 0.06]);
  const head = at(0, 2.95, 0.05, solid(0.6, part(face, SKIN, [0, 0.82, 0], 1, [0, 0, 0], 0.22), part(soft(1.06, 0.78, 0.2, 0.08), "#4a1510", [0, 0.24, 0.53]), ...many(5, (i) => part(soft(0.21, 0.27, 0.16, 0.05), "#fffdf4", [(i - 2) * 0.205, 0.42, 0.62], 1, [0, 0, 0], 0.12)),
    ...both((s) => [egg("#ffffff", [s * 0.36, 0.98, 0.56], [0.21, 0.2, 0.1], [0, 0, 0], 0.05), egg("#1a1013", [s * 0.31, 0.95, 0.645], [0.085, 0.1, 0.04], [0, 0, 0], 0), egg("#ffffff", [s * 0.33, 1.0, 0.68], 0.026, [0, 0, 0], 0), ...brow(s), egg("#e08a66", [s * 0.56, 0.68, 0.53], [0.14, 0.1, 0.08], [0, 0, 0], 0),
      // The moustache curls up at its ends.
      ...bone(SNOW, [s * 0.08, 0.62, 0.72, 0.13], [s * 0.36, 0.6, 0.74, 0.17], [s * 0.7, 0.54, 0.62, 0.14], [s * 0.96, 0.66, 0.46, 0.08], [s * 1.0, 0.84, 0.42, 0.03]),
      ...many(4, (i) => egg(SNOW, [s * 0.76, 1.12 - i * 0.24, -0.1], [0.2, 0.24, 0.42 - i * 0.03], [0, 0, 0], 0.15))]), ...many(5, (i) => egg(SNOW, [(i - 2) * 0.3, 0.7, -0.56], [0.24, 0.72, 0.2])), egg("#e0784a", [0, 0.8, 0.74], [0.17, 0.21, 0.2]),
    // The crown.
    part(new THREE.CylinderGeometry(0.98, 0.8, 0.92, 30), RED, [0, 2.06, 0], [1, 1, 0.92], [0, 0, 0], 0.3), part(new THREE.CylinderGeometry(0.84, 0.82, 0.24, 30), GOLD, [0, 1.66, 0], [1.02, 1, 0.94]), ...many(8, (i) => { const a = (i / 8) * 6.283; return [part(new THREE.ConeGeometry(0.36, 0.34, 4), RED, [Math.sin(a) * 0.84, 2.62, Math.cos(a) * 0.78], [1, 1, 0.35], [0, a, 0], 0.1), egg(GOLD, [Math.sin(a) * 0.86, 2.84, Math.cos(a) * 0.8], 0.1)]; }).flat(), part(new THREE.OctahedronGeometry(0.3), GOLD, [0, 2.18, 0.86], [0.8, 1.25, 0.3], [0.2, 0, 0], 0.3), ...both((s) => [part(new THREE.OctahedronGeometry(0.22), GOLD, [s * 0.9, 2.18, 0.05], [0.3, 1.25, 0.8], [0, 0, -s * 0.2], 0.3)])));
  // His jaw is a part of its own, with the lower teeth and the beard on it.
  const jaw = at(0, 3.12, 0.1, solid(0.6, part(soft(1.16, 0.22, 0.75, 0.08), SKIN, [0, -0.16, 0.22]), ...many(5, (i) => part(soft(0.21, 0.23, 0.16, 0.05), "#fffdf4", [(i - 2) * 0.205, 0.04, 0.56], 1, [0, 0, 0], 0.12)), ...many(7, (i) => { const x = (i - 3) * 0.17, k = Math.abs(i - 3); return leaf(i % 2 ? SNOW : "#fffaf0", 1.35 - k * 0.24, 0.26, -0.02, 0.62 - k * 0.05, 0, -0.1, -0.2).translate(x, 0, 0); })));
  const arms = both((s) => [at(s * 1.1, 2.68, 0, solid(0.6, ...bone(RED, [0, 0, 0, 0.34], [s * 0.22, -0.55, 0.02, 0.36], [s * 0.26, -0.95, 0.1, 0.33]), part(new THREE.CylinderGeometry(0.42, 0.4, 0.28, 22), GOLD, [s * 0.27, -1.08, 0.12]), part(soft(0.6, 0.56, 0.6, 0.2, 3), SKIN, [s * 0.27, -1.46, 0.16], 1, [0, 0, 0], 0.25), ...many(4, (i) => part(new THREE.CapsuleGeometry(0.1, 0.2, 4, 10), SKIN, [s * 0.27 - 0.21 + i * 0.14, -1.56, 0.46], 1, [0.2, 0, 0], 0.3)), ...bone(SKIN, [s * 0.0, -1.4, 0.36, 0.11], [s * 0.14, -1.36, 0.52, 0.1])))]);
  const legs = both((s) => [at(s * 0.46, 0.95, 0, solid(0.5, ...bone("#2f3340", [0, 0, 0, 0.3], [0, -0.35, 0, 0.27]), part(new THREE.CylinderGeometry(0.35, 0.35, 0.14, 20), GOLD, [0, -0.36, 0]), part(new THREE.CylinderGeometry(0.32, 0.34, 0.42, 20), BLACK, [0, -0.62, 0]), egg(BLACK, [0, -0.78, 0.18], [0.37, 0.2, 0.5]), part(soft(0.74, 0.1, 1.0, 0.04), "#17141a", [0, -0.9, 0.14])))]);
  const top = at(0, 0, 0, coat, head, jaw, ...arms);
  g.add(top, ...legs);
  return { name: name("nut"), parts: { body: top, trunk: top, arms, legs }, mesh: g, tall: 5.8, move: (clock, mood, life, swing = 0) => {
    act({ body: top, high: 0, legs, arms, wide: 0.05, pace: 8 }, clock, mood, swing);
    // He snaps his teeth at you all the time.
    const open = mood === "hurt" ? 0.34 : Math.max(0, Math.sin(clock * 7)) ** 3 * 0.24;
    jaw.position.y = 3.12 - open;
    head.rotation.set(-open * 0.4, 0, (1 - life) * 0.12 * Math.sin(clock * 3));
  } };
}

/** Strands of fur that run down the body. */
const fur = (p: P) => { const a = Math.atan2(p[0], p[2]); return 0.02 * Math.sin(a * 17 + Math.sin(p[1] * 5.5) * 1.5) * Math.sin(p[1] * 6.5 + a * 3) + 0.009 * Math.sin(p[0] * 34 + p[1] * 9) * Math.sin(p[2] * 31 + p[1] * 7); };
/** Pointed locks, standing off the body. */
const locks = (...all: [from: At, to: At, r: number][]) => all.flatMap(([a, b, r]) => chain([...a, r], [(a[0] + b[0]) / 2 + (b[0] - a[0]) * 0.08, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + 0.02, r * 0.72], [...b, 0.015]));

/** Big, furry and rich. */
function krampusKing(): Raw {
  const g = new THREE.Group(), BROWN = "#7a4a30", DARK = "#5c3522", LIGHT = "#96603e", CLAW = "#322a3a", CREAM = "#fff1df", RED = "#c3231f", HORN = "#b98a50";
  const chest = locks([[0, 2.95, 0.75], [0, 2.3, 0.98], 0.2], [[-0.25, 3.0, 0.68], [-0.3, 2.42, 0.92], 0.18], [[0.25, 3.0, 0.68], [0.3, 2.42, 0.92], 0.18], [[-0.5, 2.9, 0.55], [-0.62, 2.35, 0.8], 0.17], [[0.5, 2.9, 0.55], [0.62, 2.35, 0.8], 0.17], [[-0.14, 2.5, 0.8], [-0.16, 1.95, 0.88], 0.15], [[0.14, 2.5, 0.8], [0.16, 1.95, 0.88], 0.15], ...both((s) => [[[s * 0.8, 2.3, 0.2], [s * 1.12, 1.85, 0.2], 0.17], [[s * 0.75, 1.9, 0.3], [s * 0.98, 1.4, 0.42], 0.17], [[s * 0.35, 1.75, 0.6], [s * 0.4, 1.2, 0.74], 0.17]] as [At, At, number][]), [[0, 1.75, 0.62], [0, 1.1, 0.72], 0.18]);
  const torso = sculpt((p) => {
    let d = melt(eggAt(p, 0, 3.0, -0.08, 1.22, 0.78, 0.82), eggAt(p, 0, 2.25, 0, 0.92, 0.85, 0.74), 0.35);
    d = melt(d, eggAt(p, 0, 1.6, 0, 0.88, 0.55, 0.68), 0.3);
    for (const s of [-1, 1]) d = melt(d, eggAt(p, s * 0.42, 2.8, 0.42, 0.5, 0.42, 0.36), 0.14);
    return fuse(p, chest, 0.07, d) + fur(p);
  }, [-1.4, 0.95, -1.05], [1.4, 3.95, 1.15], 0.065, (p) => (p[2] > 0.55 && Math.abs(p[0]) < 0.5 ? LIGHT : p[1] < 1.7 ? DARK : BROWN), 0.65);
  // ---- the head: skull, a long snout, an open mouth and heavy brows
  const mouth = (x: number, y: number) => Math.max(y - (3.86 + 0.34 * x * x), 3.42 + 0.62 * x * x - y, Math.abs(x) - 0.66), brow = chain([0.02, 4.34, 1.22, 0.11], [0.34, 4.5, 1.16, 0.17], [0.66, 4.74, 0.86, 0.12], [0.86, 4.98, 0.6, 0.025]), lid = chain([0.16, 4.1, 1.12, 0.07], [0.42, 4.1, 1.06, 0.09], [0.66, 4.26, 0.86, 0.06]);
  const mane = locks(...both((s) => [[[s * 0.6, 4.0, 0.6], [s * 1.02, 3.55, 0.72], 0.2], [[s * 0.55, 3.75, 0.7], [s * 0.86, 3.2, 0.86], 0.2], [[s * 0.42, 3.45, 0.8], [s * 0.56, 2.88, 0.98], 0.18], [[s * 0.62, 4.3, 0.4], [s * 1.0, 3.95, 0.35], 0.18], [[s * 0.2, 3.3, 0.98], [s * 0.28, 2.72, 1.12], 0.16], [[s * 0.22, 4.8, 0.6], [s * 0.34, 5.18, 0.3], 0.15], [[s * 0.42, 4.7, 0.4], [s * 0.62, 5.02, 0.05], 0.15]] as [At, At, number][]), [[0, 3.32, 1.0], [0, 2.6, 1.2], 0.17], [[0, 4.8, 0.68], [0, 5.25, 0.42], 0.16]);
  const skull = sculpt((p) => {
    const q: P = [Math.abs(p[0]), p[1], p[2]];
    let d = melt(eggAt(p, 0, 4.3, 0.42, 0.74, 0.64, 0.68), eggAt(p, 0, 3.72, 0.7, 0.66, 0.46, 0.5), 0.25);
    d = melt(d, eggAt(p, 0, 4.0, 1.12, 0.42, 0.24, 0.42), 0.16);
    d = melt(d, eggAt(q, 0.27, 3.93, 1.32, 0.23, 0.17, 0.2), 0.08);
    d = melt(d, eggAt(q, 0.52, 3.98, 0.92, 0.24, 0.22, 0.24), 0.14);
    d = fuse(p, mane, 0.08, d) + fur(p) * 0.7;
    if (p[2] > 0.5) { const m = mouth(p[0], p[1]); d -= 0.05 * Math.exp(-((Math.max(0, m) / 0.07) ** 2)); d = Math.max(d, -Math.max(m, 0.62 + Math.abs(p[0]) * 0.1 - p[2])); }
    d = melt(d, eggAt(p, 0, 4.13, 1.52, 0.17, 0.12, 0.13), 0.05);
    d = Math.max(d, -eggAt(q, 0.085, 4.12, 1.65, 0.045, 0.035, 0.05));
    d = fuse(q, lid, 0.05, fuse(q, brow, 0.06, d));
    // Ears, hollow in front.
    const e: P = [q[0], q[1], 0.34 + (q[2] - 0.34) * 1.9];
    return melt(d, Math.max(fuse(e, EAR, 0.05), -fuse([e[0], e[1], e[2] - 0.18], EAR, 0.05)) * 0.7, 0.05);
  }, [-1.45, 2.5, -0.35], [1.45, 5.35, 1.75], 0.05, (p) => { const x = Math.abs(p[0]); return p[2] > 0.55 && mouth(p[0], p[1]) < 0.015 && p[2] < 1.42 - x * 0.7 ? "#6d1410" : p[1] > 4.03 && p[1] < 4.26 && x < 0.19 && p[2] > 1.4 ? "#d98a66" : x > 0.82 && p[2] > 0.33 && p[1] > 4.1 && p[1] < 4.75 ? "#c97a62" : p[2] > 1.08 && p[1] < 4.12 && p[1] > 3.8 ? LIGHT : p[1] > 4.4 + x * 0.3 && p[2] > 0.95 ? DARK : p[1] < 3.3 ? DARK : BROWN; }, 0.7);
  const horn = (s: number) => taper(HORN, [[s * 0.3, 4.62, 0.3, 0.34] as Joint, ...many(15, (_, k): Joint => { const a = -0.62 + k * 5.0, r = 0.7 - k * 0.34; return [s * (0.98 + Math.sin(a) * r * 0.95), 4.92 + Math.cos(a) * r * 0.95 - k * 0.12, 0.28 - Math.sin(k * 3.1) * 0.25 + k * 0.42, 0.33 * (1 - k) ** 0.7 + 0.03]; })], 16, 0.16), fang = (x: number, y: number, z: number, h: number, r: number) => taper("#fff6e0", [[x, y, z, r], [x * 1.03, y + h * 0.5, z + 0.05, r * 0.75], [x * 0.98, y + h, z + 0.04, 0.008]], 0, 0, 0, 9);
  const head = at(0, 3.4, 0.35, at(0, -3.4, -0.35, solid(0.8, skull), solid(0.5, ...both((s) => [horn(s), fang(s * 0.36, 3.95, 1.2, -0.36, 0.085), fang(s * 0.2, 3.9, 1.33, -0.17, 0.05), fang(s * 0.07, 3.89, 1.36, -0.13, 0.045), fang(s * 0.52, 3.97, 1.02, -0.2, 0.05), fang(s * 0.44, 3.52, 1.02, 0.32, 0.075), fang(s * 0.26, 3.44, 1.12, 0.17, 0.048), fang(s * 0.12, 3.42, 1.14, 0.12, 0.04)])),
    solid(0.3, ...[...crown(0.44, 0.54, 0.42, 7), egg("#d8202a", [0, -0.02, 0.5], [0.1, 0.13, 0.07]), ...both((s) => [egg("#2f7fd8", [s * 0.36, -0.02, 0.34], [0.07, 0.09, 0.06])])].map((x) => x.rotateX(-0.08).translate(0, 5.18, 0.38))),
    bright(...both((s) => [egg("#ffe23a", [s * 0.36, 4.27, 0.99], [0.24, 0.19, 0.19], [0, s * 0.4, 0], -0.3), egg("#ff9d0a", [s * 0.33, 4.26, 1.13], [0.1, 0.12, 0.07], [0, s * 0.35, 0], 0), egg("#160804", [s * 0.32, 4.26, 1.175], [0.036, 0.1, 0.04], [0, s * 0.3, 0], 0), egg("#ffffff", [s * 0.32 - 0.05, 4.32, 1.2], 0.025, [0, 0, 0], 0)]))));
  const lick = chain([0, 3.55, 0.75, 0.16], [0, 3.56, 1.2, 0.17], [0, 3.36, 1.46, 0.18], [0, 3.02, 1.52, 0.17], [0, 2.72, 1.46, 0.13], [0, 2.56, 1.5, 0.05]), tongue = at(0, 3.55, 1.0, solid(0.35, sculpt((p) => fuse([p[0] * 0.72, p[1], p[2]], lick, 0.06) + 0.035 * Math.exp(-((p[0] / 0.045) ** 2)), [-0.35, 2.4, 0.5], [0.35, 3.85, 1.8], 0.045, () => "#e2404c", 0.5).translate(0, -3.55, -1.0)));
  // ---- the cape: it hangs wide behind him, with thick white fur on every edge
  const FROM = 1.12, bend = (u: number, v: number): At => { const a = FROM + u * (Math.PI * 2 - FROM * 2), fold = Math.sin(u * Math.PI * 9) * 0.09 * v, r = 1.12 + v * 0.98 + fold; return [Math.sin(a) * r * 1.04, 3.45 - v * 3.0 + Math.sin(u * Math.PI) * 0.14, Math.cos(a) * (0.72 + v * 0.42 + fold) - 0.22 - v * 0.12]; };
  const cloth = new THREE.PlaneGeometry(1, 1, 60, 14), cp = cloth.getAttribute("position"), uv = cloth.getAttribute("uv");
  for (let i = 0; i < cp.count; i++) cp.setXYZ(i, ...bend(uv.getX(i), 1 - uv.getY(i)));
  cloth.computeVertexNormals();
  const cape = new THREE.Mesh(part(cloth, RED, [0, 0, 0], 1, [0, 0, 0], 0.5), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide }));
  cape.castShadow = true;
  const ruff = many(15, (i) => { const a = (i / 15) * 6.283 + 0.2, k = 0.92 + (i % 3) * 0.08; return [Math.sin(a) * 1.18, 3.42 - Math.max(0, Math.cos(a)) * 0.3 + (i % 2) * 0.09, Math.cos(a) * 0.86 - 0.05, 0.42 * k, 0.34 * k, 0.38 * k] as const; });
  const collar = sculpt((p) => { let d = 9; for (const e of ruff) d = melt(d, eggAt(p, ...e), 0.07); return d + 0.02 * Math.sin(p[0] * 15 + p[1] * 8) * Math.sin(p[2] * 16 - p[1] * 9); }, [-1.75, 2.65, -1.45], [1.75, 4.05, 1.4], 0.07, () => CREAM, 0.5), hem = (u0: number, v0: number, u1: number, v1: number, n: number) => taper(CREAM, many(n, (_, k): Joint => [...bend(u0 + (u1 - u0) * k, v0 + (v1 - v0) * k), 0.19]), 0, 0, 0.13, 12);
  const trim = solid(0.95, collar, hem(0, 0.05, 0, 1, 9), hem(1, 0.05, 1, 1, 9), hem(0, 1, 1, 1, 34));
  const links = many(15, (i, k) => part(new THREE.TorusGeometry(0.115, 0.042, 8, 16), i % 2 ? GOLD : "#ffcf52", [-0.95 + k * 1.9, 3.12 - Math.sin(k * Math.PI) * 0.62, 0.86 + Math.sin(k * Math.PI) * 0.36], [1.3, 0.95, 1], [i % 2 ? 1.25 : 0.15, 0, (k - 0.5) * 1.1], 0.15)), chainOn = solid(0.3, ...links, ...both((s) => [egg(GOLD, [s * 1.0, 3.16, 0.9], [0.23, 0.23, 0.13]), egg("#d8202a", [s * 1.0, 3.16, 1.01], [0.13, 0.13, 0.08])]));
  const bell = at(0, 2.42, 1.3, solid(0.28, part(turned([0, 0.04], [0.12, 0.02], [0.2, -0.1], [0.24, -0.32], [0.29, -0.46], [0.42, -0.58], [0.41, -0.63], [0.3, -0.6], [0, -0.55]), GOLD, [0, 0, 0], 1, [0, 0, 0], 0.4), part(new THREE.TorusGeometry(0.265, 0.03, 8, 26), "#ffd768", [0, -0.38, 0], 1, [QUARTER, 0, 0], 0), egg("#9a5f12", [0, -0.68, 0], 0.11), part(new THREE.TorusGeometry(0.1, 0.035, 8, 16), GOLD, [0, 0.1, 0])));
  // ---- arms and legs, made once and mirrored
  const FINGERS = [[0.45, 0.62], [0.72, 0.78], [0.98, 0.76], [1.2, 0.58]] as const, armBones = [...chain([-0.1, 0.05, 0, 0.5], [0.3, -0.5, 0, 0.4], [0.62, -0.95, 0.22, 0.34], [0.78, -1.2, 0.42, 0.36]), ...FINGERS.flatMap(([x, z]) => chain([0.8 + (x - 0.82) * 0.6, -1.3, 0.5, 0.18], [x, -1.5, z, 0.165], [x + 0.02, -1.74, z + 0.1, 0.13])), ...chain([0.58, -1.12, 0.6, 0.17], [0.34, -1.3, 0.82, 0.15], [0.3, -1.5, 0.94, 0.11])];
  const shag = locks([[0.1, 0.1, 0.35], [0.12, -0.5, 0.55], 0.2], [[0.35, 0.05, 0.1], [0.72, -0.4, 0.12], 0.2], [[0.4, -0.2, -0.2], [0.75, -0.72, -0.28], 0.18], [[0.3, -0.4, 0.3], [0.36, -0.88, 0.52], 0.18], [[0.55, -0.6, 0], [1.02, -0.95, -0.08], 0.18], [[0.72, -0.85, 0.1], [1.14, -1.2, 0.05], 0.17], [[0.45, -0.85, 0.32], [0.4, -1.22, 0.42], 0.16]);
  const oneArm = sculpt((p) => fuse(p, shag, 0.07, fuse(p, armBones, 0.09)) + fur(p) * (p[1] > -1.2 ? 0.9 : 0.25), [-0.7, -1.95, -0.6], [1.5, 0.65, 1.15], 0.06, (p) => (p[1] < -1.3 ? DARK : p[1] < -0.9 ? BROWN : BROWN), 0.65), claws = join(...FINGERS.map(([x, z]) => taper(CLAW, [[x + 0.02, -1.72, z + 0.12, 0.105], [x + 0.02, -1.95, z + 0.24, 0.075], [x - 0.02, -2.18, z + 0.2, 0.008]], 0, 0, 0, 10)), taper(CLAW, [[0.3, -1.48, 0.95, 0.09], [0.32, -1.68, 1.05, 0.06], [0.38, -1.86, 1.02, 0.008]], 0, 0, 0, 10));
  const arms = both((s) => [at(s * 1.12, 3.0, 0.08, solid(0.82, s < 0 ? mirror(oneArm) : oneArm), solid(0.35, s < 0 ? mirror(claws) : claws))]);
  const thigh = locks([[0.1, -0.1, 0.45], [0.1, -0.75, 0.66], 0.22], [[0.42, -0.1, 0.25], [0.66, -0.72, 0.35], 0.22], [[0.5, -0.15, -0.1], [0.8, -0.72, -0.12], 0.2], [[-0.15, -0.2, 0.4], [-0.16, -0.8, 0.5], 0.2], [[0.2, -0.75, 0.25], [0.12, -1.24, 0.42], 0.18], [[0.4, -0.75, 0.2], [0.52, -1.24, 0.34], 0.18], [[0.45, -0.75, -0.05], [0.66, -1.22, -0.08], 0.17], [[0.25, -0.8, -0.2], [0.26, -1.22, -0.36], 0.17], [[0.1, -0.8, 0], [-0.08, -1.22, 0.02], 0.17]);
  const oneLeg = sculpt((p) => { let d = melt(eggAt(p, 0.12, -0.2, 0.08, 0.58, 0.68, 0.6), fuse(p, chain([0.2, -0.6, 0.12, 0.36], [0.28, -1.0, 0, 0.29], [0.28, -1.2, 0.04, 0.27]), 0.1), 0.2); return fuse(p, thigh, 0.07, d) + fur(p) * 0.9; }, [-0.65, -1.35, -0.7], [1.0, 0.6, 0.85], 0.06, (p) => (p[1] < -0.85 ? DARK : BROWN), 0.65), hoof = join(...both((e) => [sculpt((p) => Math.max(-0.0 - p[1], eggAt([p[0] - e * 0.15 - e * p[1] * -0.06, p[1], p[2] + p[1] * 0.35], 0, 0.02, 0.1, 0.17, 0.42, 0.42)), [-0.42, -0.04, -0.45], [0.42, 0.48, 0.65], 0.05, () => CLAW, 0.4)]));
  const legs = both((s) => [at(s * 0.62, 1.5, 0.02, solid(0.82, s < 0 ? mirror(oneLeg) : oneLeg), solid(0.4, hoof.clone().rotateY(s * 0.22).translate(s * 0.28, -1.5, 0.05)))]);
  const top = at(0, 0, 0, solid(0.82, torso), cape, trim, chainOn, bell, head, tongue, ...arms);
  g.add(top, ...legs);
  return { name: name("king"), parts: { body: top, trunk: top, arms, legs, loose: [tongue] }, mesh: g, tall: 5.6, move: (clock, mood, _life, swing = 0) => {
    act({ body: top, high: 0, legs, arms, wide: 0.04, pace: 9 }, clock, mood, swing);
    tongue.rotation.set(Math.sin(clock * 5) * 0.1, 0, Math.sin(clock * 3.4) * 0.16);
    bell.rotation.z = Math.sin(clock * (mood === "walk" ? 9 : 4)) * 0.22;
    cape.rotation.x = trim.rotation.x = 0;
  } };
}
const EAR = chain([0.62, 4.3, 0.34, 0.2], [0.95, 4.44, 0.34, 0.16], [1.34, 4.66, 0.34, 0.02]);

function frosty(): Raw {
  const g = new THREE.Group(), SNOW = "#eef2ff", ICE = "#8fd6ff", HAT = "#2a262e", H: At = [0, 4.12, 0], HR: At = [0.88, 0.84, 0.84], deep = front(H, HR);
  const lump = (y: number, r: number, k: number) => part(woolly(new THREE.SphereGeometry(r, 26, 18), 0.035, 3), SNOW, [0, y, 0], [1, k, 1], [0, y, 0], 0.4), mouth = grin(0.62, 4.02, 3.86, 3.58, 5, 0.15);
  const eye = (s: number) => ([[0.14, 4.22], [0.3, 4.1], [0.56, 4.16], [0.66, 4.46]] as [number, number][]).map(([x, y]): [number, number] => [x * s, y]);
  const body = solid(0.85, lump(1.32, 1.55, 0.88), lump(2.86, 1.14, 0.86), part(woolly(new THREE.SphereGeometry(1, 26, 18), 0.03, 3), SNOW, H, HR, [0, 0, 0], 0.3), ...[[2.9, 1.14], [2.45, 1.1], [1.75, 1.52], [1.15, 1.55]].map(([y, z], i) => rock("#2b262e", [0, y, z], [0.26, 0.26, 0.18], [0, 0, i], i)),
    edge("#4b9fd8", 0.04, mouth, deep), ...both((s) => [edge("#3b3a52", 0.05, eye(s), deep), ...bone("#c9d4f2", [s * 0.08, 4.3, 0.84, 0.08], [s * 0.4, 4.5, 0.8, 0.1], [s * 0.74, 4.7, 0.52, 0.04]),
      // Ice grows on his shoulders.
      ...many(5, (i) => part(new THREE.ConeGeometry(0.17, 0.95 - Math.abs(i - 2) * 0.17, 5), ICE, [s * (0.88 + i * 0.09), 3.5 + (i % 2) * 0.05, -0.28 + i * 0.15], 1, [(i - 2) * 0.22, 0, -s * (0.35 + i * 0.1)], -0.25))]),
    // A dented hat with a burnt top.
    part(new THREE.CylinderGeometry(0.94, 0.98, 0.12, 28), HAT, [0, 4.72, -0.04], 1, [-0.06, 0, 0.05]), part(new THREE.CylinderGeometry(0.66, 0.58, 0.86, 24), HAT, [0.02, 5.16, -0.06], 1, [-0.06, 0, 0.05], 0.3), part(new THREE.CylinderGeometry(0.6, 0.59, 0.2, 24), "#c0272d", [0, 4.88, -0.05], 1.02, [-0.06, 0, 0.05]), ...many(8, (i) => part(cone, "#1a171d", [Math.sin(i * 0.785) * 0.58, 5.62 + (i % 3) * 0.03, -0.08 + Math.cos(i * 0.785) * 0.58], [0.2, 0.2 + (i % 3) * 0.07, 0.07], [0, i * 0.785, 0])),
    // The scarf with one torn end.
    part(woolly(new THREE.TorusGeometry(0.8, 0.22, 12, 36), 0.02, 8), "#c9252b", [0, 3.42, 0.03], [1, 1, 1.05], [QUARTER + 0.1, 0, 0]), part(woolly(new THREE.TorusGeometry(0.86, 0.16, 10, 36), 0.02, 8), "#a81c22", [0, 3.26, 0.04], 1, [QUARTER + 0.05, 0.05, 0]), part(soft(0.52, 1.15, 0.12, 0.05), "#c9252b", [-0.52, 2.72, 1.08], 1, [0.1, -0.35, 0.1], 0.35), ...many(4, (i) => part(cone, "#a81c22", [-0.72 + i * 0.13, 2.08 - (i % 2) * 0.05, 1.05 + i * 0.05], [0.075, 0.22 + (i % 2) * 0.1, 0.05], [Math.PI, 0, 0])));
  const nose = solid(0.6, part(new THREE.ConeGeometry(0.17, 1.15, 14, 5), "#ef7a22", [0, 4.1, 1.32], 1, [QUARTER + 0.08, 0, 0], 0.2)), glow = bright(sticker(mouth, deep, 0.015, candle(0, 3.75, 0.7, "#123a66", "#0c2344")), ...both((s) => [sticker(eye(s), deep, 0.02, candle(s * 0.38, 4.24, 0.3, "#ff5a3a", "#9c0a12"))]), ...many(9, (i) => { const x = (i - 4) * 0.135; return part(cone, i % 2 ? "#dff4ff" : ICE, [x, 3.8 + x * x * 0.35 + (i % 2 ? -0.08 : 0.06), deep(x, 3.8) + 0.05], [0.055, 0.2, 0.05], [i % 2 ? 0 : Math.PI, 0, 0], 0); }));
  const arms = both((s) => [at(s * 0.95, 3.15, 0.1, arm(s, 1.08))]), top = at(0, 0, 0, body, nose, glow, ...arms);
  g.add(top);
  return { name: name("frosty"), parts: { body: top, trunk: top, arms, legs: [] }, mesh: g, tall: 5.8, move: (clock, mood, life, swing = 0) => {
    act({ body: top, high: 0, legs: [], arms, wide: 0.2, pace: 7 }, clock, mood, swing);
    // He has no legs, so he hops. Fire melts him: he gets short and wide.
    const up = Math.abs(Math.sin(clock * (mood === "walk" ? 7 : 3)));
    top.position.y = mood === "walk" ? up * 0.5 : 0;
    top.scale.set(1.25 - life * 0.25 + (1 - up) * 0.04, 0.5 + life * 0.46 + up * 0.04, 1.25 - life * 0.25 + (1 - up) * 0.04);
  } };
}

const raw = { king: krampusKing, tree: madTree, tangle, golem, frosty, nut: nutcracker };
export const monsters = Object.fromEntries(Object.entries(raw).map(([id, make]) => [id, () => rigged(make())])) as Record<keyof typeof raw, () => Boss>;
/** The bosses in the order of BOSSES. */
export const bosses = (): Boss[] => BOSSES.map((b) => monsters[b.id as keyof typeof monsters]());
