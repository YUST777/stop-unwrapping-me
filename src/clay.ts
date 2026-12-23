import * as THREE from "three";
import { type Bone, type P, cone as capsule, melt, skin } from "./hand";
import { ball, join, painted, part } from "./world";

/** Simple shapes that the bosses and the magic helpers are made of. Everything looks toward +z. */
export type At = [number, number, number];
export type Geo = THREE.BufferGeometry;
export const GOLD = "#f4b02c", QUARTER = Math.PI / 2;
export const both = <T,>(f: (s: number) => T[]) => [-1, 1].flatMap(f);
export const many = <T,>(n: number, f: (i: number, k: number) => T) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0));
const plain = (g: Geo[]) => join(...g.map((x) => (x.index ? x.toNonIndexed() : x)));
export const solid = (rough: number, ...g: Geo[]) => { const m = new THREE.Mesh(plain(g), painted(rough)); m.castShadow = true; return m; };
export const bright = (...g: Geo[]) => new THREE.Mesh(plain(g), new THREE.MeshBasicMaterial({ vertexColors: true }));
export const glassy = (opacity: number, glow: string, ...g: Geo[]) => new THREE.Mesh(plain(g), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, transparent: true, opacity, emissive: glow, emissiveIntensity: 0.45, side: THREE.DoubleSide, depthWrite: opacity > 0.7 }));
/** A joint: its children turn around this point. */
export const at = (x: number, y: number, z: number, ...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(...o); return g; };
/** Small things need fewer corners. */
const bead = new THREE.SphereGeometry(1, 12, 8);
export const egg = (color: string, where: At, r: At | number, rot: At = [0, 0, 0], shade = 0.25) => part(Math.max(...[r].flat()) < 0.13 ? bead : ball, color, where, r, rot, shade);
export const cable = (color: string, r: number, closed: boolean, ...line: At[]) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p)), closed), line.length * 5, r, 7, closed), color, [0, 0, 0], 1, [0, 0, 0], 0.2);
/** A thick line from joint to joint, round at every joint. The fourth number is how thick it is there. */
export const bone = (color: string, ...line: [number, number, number, number][]) => line.flatMap(([x, y, z, r], i) => {
  const to = line[i + 1], all = [egg(color, [x, y, z], r, [0, 0, 0], 0.12)];
  if (!to) return all;
  const a = new THREE.Vector3(x, y, z), way = new THREE.Vector3(to[0], to[1], to[2]).sub(a), long = way.length();
  const g = part(new THREE.CylinderGeometry(to[3], r, long, r < 0.08 ? 8 : 14, 1, true), color, [0, 0, 0], 1, [0, 0, 0], 0);
  return [...all, g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize())).translate((x + to[0]) / 2, (y + to[1]) / 2, (z + to[2]) / 2)];
});
/** A leaf that hangs down from its thick end. A row of them makes branches, fur or feathers. */
const LEAF = new THREE.LatheGeometry([[0.001, -1], [0.34, -0.8], [0.72, -0.52], [0.9, -0.25], [0.75, 0], [0.001, 0.1]].map(([r, y]) => new THREE.Vector2(r, y)), 9);
export const leaf = (color: string, long: number, wide: number, lean: number, r: number, turn: number, y: number, light = 0.55, squash = 1) => part(LEAF, color, [0, 0, 0], [wide, long, wide * 0.42], [-lean, 0, 0], -light).translate(0, 0, r).rotateY(turn).scale(1, 1, squash).translate(0, y, 0);
/** Rows of leaves around a body: height, radius, how many, length, width, how far they stand off. */
export const shingles = (colors: string[], rows: [number, number, number, number, number, number][], squash = 1) => rows.flatMap(([y, r, n, long, wide, lean], k) => many(n, (i) => leaf(colors[(i * 7 + k * 3) % colors.length], long * (0.88 + ((i * 37 + k * 11) % 10) * 0.025), wide, lean, r, ((i + (k % 2) * 0.5) / n) * Math.PI * 2, y + ((i * 5 + k) % 3) * 0.025, 0.5, squash)));
/** A flat shape laid over a round face. `deep` tells how far forward the face is at each place. */
export function sticker(line: [number, number][], deep: (x: number, y: number) => number, lift: number, color: (x: number, y: number) => THREE.Color) {
  const v = line.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.area(v) < 0) v.reverse();
  let tris = THREE.ShapeUtils.triangulateShape(v, []).map((t) => t.map((i) => v[i]));
  const mid = (a: THREE.Vector2, b: THREE.Vector2) => a.clone().add(b).multiplyScalar(0.5);
  for (let n = 0; n < 3; n++) tris = tris.flatMap(([a, b, c]) => { const d = mid(a, b), e = mid(b, c), f = mid(c, a); return [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; });
  const flat = tris.flat(), g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(flat.flatMap((p) => [p.x, p.y, deep(p.x, p.y) + lift]), 3));
  g.computeVertexNormals();
  g.setAttribute("color", new THREE.Float32BufferAttribute(flat.flatMap((p) => color(p.x, p.y).toArray()), 3));
  return g;
}
/** The raised edge around a sticker. */
export const edge = (color: string, r: number, line: [number, number][], deep: (x: number, y: number) => number) => { const path = new THREE.CurvePath<THREE.Vector3>(), p = line.map(([x, y]) => new THREE.Vector3(x, y, deep(x, y))); p.forEach((a, i) => path.add(new THREE.LineCurve3(a, p[(i + 1) % p.length]))); return part(new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, p.length * 6, r, 6, true), color, [0, 0, 0], 1, [0, 0, 0], 0.1); };
/** Yellow in the middle and orange at the rim, like a candle inside. */
export const candle = (x0: number, y0: number, r: number, inner = "#fff27a", outer = "#ff8a12") => { const a = new THREE.Color(inner), b = new THREE.Color(outer); return (x: number, y: number) => a.clone().lerp(b, Math.min(1, Math.hypot(x - x0, y - y0) / r)); };
/** A wide grin with teeth above and below. The corners sit at `corner`. */
export const grin = (wide: number, corner: number, top: number, low: number, teeth: number, bite: number): [number, number][] => {
  const n = teeth * 2, row = (mid: number, up: number) => many(n + 1, (i): [number, number] => { const x = -wide + (2 * wide * i) / n, k = (x / wide) ** 2; return [x, mid + (corner - mid) * k + (i % 2 ? up : 0) * bite * (1 - k * 0.6)]; });
  return [...row(top, -1), ...row(low, 1).reverse().slice(1, -1)];
};
/** How far forward an egg reaches at a place on its face. */
export const front = (c: At, r: At) => (x: number, y: number) => c[2] + r[2] * Math.sqrt(Math.max(0.02, 1 - ((x - c[0]) / r[0]) ** 2 - ((y - c[1]) / r[1]) ** 2));
const DROP = new THREE.LatheGeometry([[0.001, 0], [0.62, 0.08], [0.95, 0.32], [0.98, 0.55], [0.72, 0.95], [0.36, 1.4], [0.12, 1.75], [0.001, 1.95]].map(([r, y]) => new THREE.Vector2(r, y)), 14);
/** A cartoon flame with a bright heart. */
export const flame = (x: number, y: number, z: number, r: number, tall = 1) => bright(...[["#ff5a10", 1, 0, 0, 0.1], ["#ff5a10", 0.55, 0.62, 0.25, -0.3], ["#ff5a10", 0.5, -0.6, 0.15, 0.35], ["#ffa41c", 0.72, 0.05, 0.05, -0.06], ["#ffe35a", 0.42, 0, 0.1, 0.05]].map(([c, k, dx, dy, lean], i) => part(DROP, c as string, [x + (dx as number) * r, y + (dy as number) * r, z + i * r * 0.14], [(k as number) * r, (k as number) * r * tall, (k as number) * r * 0.7], [0, 0, lean as number], -0.15)));
const BULB = new THREE.LatheGeometry([[0.001, 0], [0.6, 0.06], [0.95, 0.42], [1, 0.8], [0.85, 1.25], [0.5, 1.65], [0.2, 1.82], [0.001, 1.86]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
export const bulb = (color: string, where: At, r: number, rot: At = [0, 0, 0]) => join(part(BULB, color, where, [r, r, r], rot, -0.45), part(ball, "#ffffff", [where[0] - r * 0.35, where[1] + r * (Math.abs(rot[0]) > 2 ? -0.7 : 0.9), where[2] + r * 0.85], [r * 0.16, r * 0.26, r * 0.1], [0, 0, 0.3], 0));
/** A black eye with two lights in it. */
export const cute = (x: number, y: number, z: number, r: number) => [egg("#1c1014", [x, y, z], [r * 0.82, r, r * 0.5], [0, 0, 0], 0), egg("#ffffff", [x - r * 0.25, y + r * 0.36, z + r * 0.42], r * 0.27, [0, 0, 0], 0), egg("#ffffff", [x + r * 0.25, y - r * 0.32, z + r * 0.42], r * 0.12, [0, 0, 0], 0)];
/** A stone with flat sides and uneven corners. */
export const rock = (color: string, where: At, size: At, rot: At = [0, 0, 0], seed = 1) => {
  const g = new THREE.DodecahedronGeometry(0.62, 0), p = g.getAttribute("position");
  // Pulled toward a box, so it is a block and not a ball.
  for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], m = Math.max(...v.map(Math.abs)), n = v.map((x) => Math.round(x * 50)), j = Math.sin((n[0] * 12.9 + n[1] * 78.2 + n[2] * 37.7) * 0.013 + seed * 5.3) * 0.05; const q = v.map((x) => x * (0.45 + (0.5 / m) * 0.55) + Math.sign(x) * j); p.setXYZ(i, q[0], q[1], q[2]); }
  g.computeVertexNormals();
  return part(g, color, where, size, rot, 0.4);
};
export const fiveStar = (r: number, thick: number) => new THREE.ExtrudeGeometry(new THREE.Shape(many(10, (i) => { const a = (i / 10) * Math.PI * 2 + QUARTER, q = i % 2 ? r * 0.5 : r; return new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q); })), { depth: thick, bevelSize: r * 0.12, bevelThickness: thick * 0.6, bevelSegments: 3 }).translate(0, 0, -thick / 2);

// ---------------------------------------------------------------- sculpting
export type Joint = [x: number, y: number, z: number, r: number];
const rgb = (c: string): P => new THREE.Color(c).toArray() as P;
export const blendTo = (a: P, b: P, t: number): P => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
/** Distance to an egg, close enough for modelling. */
export const eggAt = (p: P, x: number, y: number, z: number, a: number, b: number, c: number) => { const u = (p[0] - x) / a, v = (p[1] - y) / b, w = (p[2] - z) / c; return (Math.sqrt(u * u + v * v + w * w) - 1) * Math.min(a, b, c); };
/** Bones through these joints, as shapes that melt together. */
export const chain = (...line: Joint[]): Bone[] => line.slice(1).map((b, i) => ({ a: line[i].slice(0, 3) as P, b: b.slice(0, 3) as P, ra: line[i][3], rb: b[3] }));
export const fuse = (p: P, list: Bone[], soft: number, start = 9) => { let d = start; for (const b of list) d = melt(d, capsule(p, b), soft); return d; };
/** One piece of clay. Its folds are dark and its top sides are lighter, so it looks like a painted figure. */
export function sculpt(field: (p: P) => number, lo: P, hi: P, step: number, color: (p: P) => string | P, fold = 0.55) {
  const cache = new Map<string, P>();
  return skin(field, lo, hi, step, (p, [x, y, z]) => {
    const c0 = color(p), c = typeof c0 === "string" ? cache.get(c0) ?? (cache.set(c0, rgb(c0)), cache.get(c0)!) : c0;
    const open = (d: number) => Math.max(0, Math.min(1, field([p[0] + x * d, p[1] + y * d, p[2] + z * d]) / d));
    const k = (1 - fold + fold * open(0.09)) * (0.62 + 0.38 * open(0.35)) * (0.86 + 0.22 * y);
    // Shade is a little warmer than grey, so the colours stay rich.
    return [c[0] * k, c[1] * k ** 1.12, c[2] * k ** 1.16];
  }, true).toNonIndexed();
}
/** The same piece for the other side of the body. */
export function mirror(g: Geo) {
  const m = g.clone().scale(-1, 1, 1);
  for (const key of ["position", "normal", "color"]) { const a = m.getAttribute(key); for (let i = 0; i < a.count; i += 3) { const v = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, v[0], v[1], v[2]); } }
  return m;
}
/** Distance to a flat outline, below zero inside. */
export const outline = (line: [number, number][]) => (x: number, y: number) => {
  let d = 1e9, inside = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [ax, ay] = line[i], [bx, by] = line[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey))), u = wx - ex * t, v = wy - ey * t;
    d = Math.min(d, u * u + v * v);
    if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(d);
};
/** A pipe that changes its thickness, for horns, claws and fur edges. `ribs` gives it rings, `lumps` makes it fluffy. */
export function taper(color: string, line: Joint[], ribs = 0, deep = 0.12, lumps = 0, round = 14) {
  const curve = new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), n = Math.max(line.length * 5, ribs * 6), g = new THREE.TubeGeometry(curve, n, 1, round), p = g.getAttribute("position"), c = new Float32Array(p.count * 3), base = new THREE.Color(color), mid = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) {
    const t = i / n, f = curve.getUtoTmapping(t, 0) * (line.length - 1), a = Math.min(line.length - 2, Math.floor(f)), r = line[a][3] + (line[a + 1][3] - line[a][3]) * (f - a), wave = ribs ? Math.abs(Math.sin(t * ribs * Math.PI)) ** 0.6 : 1;
    curve.getPointAt(t, mid);
    for (let j = 0; j <= round; j++) {
      const q = i * (round + 1) + j, bump = lumps ? Math.sin(i * 1.9 + Math.sin((j / round) * 6.283 * 2) * 2) * lumps : 0, k = 0.72 + 0.28 * wave + bump;
      v.fromBufferAttribute(p, q).sub(mid).multiplyScalar(r * (1 - deep + deep * wave + bump)).add(mid);
      p.setXYZ(q, v.x, v.y, v.z);
      c.set([base.r * k, base.g * k, base.b * k], q * 3);
    }
  }
  g.computeVertexNormals();
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  g.deleteAttribute("uv");
  return g.toNonIndexed();
}
/** Points in a circle on a gold band. */
export function crown(r0: number, r1: number, tall: number, points: number, color = GOLD) {
  const n = points * 8, g = new THREE.CylinderGeometry(r1, r0, tall, n, 3, true), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const k = p.getY(i) / tall + 0.5, a = (((i % (n + 1)) / 8) % 1) * 2 - 1; p.setY(i, p.getY(i) + (k > 0.6 ? (Math.abs(a) ** 1.3 - 0.45) * tall * 0.75 : 0)); }
  g.computeVertexNormals();
  const out = part(g, color, [0, 0, 0], 1, [0, 0, 0], 0.35), back = out.clone(), q = back.getAttribute("position"), m = back.getAttribute("normal"), c = back.getAttribute("color");
  for (let i = 0; i < q.count; i += 3) { const v = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, v[0], v[1], v[2]); }
  for (let i = 0; i < q.count; i++) { q.setXYZ(i, q.getX(i) * 0.93, q.getY(i), q.getZ(i) * 0.93); m.setXYZ(i, -m.getX(i), -m.getY(i), -m.getZ(i)); c.setXYZ(i, c.getX(i) * 0.6, c.getY(i) * 0.5, c.getZ(i) * 0.4); }
  const tips = many(points, (i) => { const a = (i / points) * Math.PI * 2; return egg("#ffd768", [Math.sin(a) * r1 * 0.98, tall * 0.98, Math.cos(a) * r1 * 0.98], r1 * 0.16); });
  return [out, back, ...tips, part(new THREE.TorusGeometry(r0 * 1.01, r0 * 0.09, 8, 36), "#d98f16", [0, -tall * 0.5, 0], 1, [QUARTER, 0, 0], 0.1), part(new THREE.TorusGeometry(r0 * 1.03, r0 * 0.05, 8, 36), "#ffd768", [0, -tall * 0.12, 0], 1, [QUARTER, 0, 0], 0.1)];
}
