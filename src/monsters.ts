import * as THREE from "three";
import { BOSSES } from "./rules";
import { ball, cone, join, painted, part, seeded, soft, tube, turned } from "./world";

// The four newer bosses. All look toward +z, stand on the ground and are 5 to 6 metres tall.
type At = [number, number, number];
type Geo = THREE.BufferGeometry;
export type Mood = "walk" | "steal" | "hurt";
/** `life` goes from 1 to 0, so you can see how badly he is hurt. */
export type Boss = { name: string; mesh: THREE.Group; tall: number; move: (clock: number, mood: Mood, life: number) => void };
const QUARTER = Math.PI / 2, GOLD = "#f4b52f", both = <T,>(f: (s: number) => T[]) => [-1, 1].flatMap(f);
const solid = (rough: number, ...g: Geo[]) => { const m = new THREE.Mesh(join(...g.map((x) => (x.index ? x.toNonIndexed() : x))), painted(rough)); m.castShadow = true; return m; };
const bright = (...g: Geo[]) => new THREE.Mesh(join(...g.map((x) => (x.index ? x.toNonIndexed() : x))), new THREE.MeshBasicMaterial({ vertexColors: true }));
const at = (x: number, y: number, z: number, ...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(...o); return g; };
const cable = (color: string, r: number, ...line: At[]) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), line.length * 8, r, 9), color, [0, 0, 0], 1, [0, 0, 0], 0.15);
const name = (id: string) => BOSSES.find((b) => b.id === id)!.name;
/** An eye that glares: a ball, a pupil and a heavy lid. */
const eye = (x: number, y: number, z: number, r: number, white: string, dark: string, lid: string, lean: number) => { const s = Math.sign(x); return [part(ball, white, [x, y, z], [r, r * 1.05, r * 0.6], [0, 0, 0], 0.1), part(ball, dark, [x - s * r * 0.2, y - r * 0.1, z + r * 0.5], [r * 0.42, r * 0.5, r * 0.2], [0, 0, 0], 0), part(ball, "#ffffff", [x - s * r * 0.35, y + r * 0.12, z + r * 0.68], r * 0.12, [0, 0, 0], 0), part(soft(r * 2.3, r * 0.62, r * 0.7, r * 0.28), lid, [x, y + r * 0.78, z + r * 0.25], 1, [0.25, 0, s * lean], 0.1)]; };

/** One layer of branches with a soft wavy edge and snow on top. */
const layer = (r: number, h: number, green: string) => {
  const skirt = (line: [number, number][], wave: number) => {
    const g = new THREE.LatheGeometry(line.map(([q, y]) => new THREE.Vector2(q, y)), 72), p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), out = Math.hypot(x, z) / r, w = Math.abs(Math.sin(a * 5.5));
      p.setXYZ(i, x * (1 + (w - 0.5) * wave * out), y - (1 - w) * wave * 0.1 + (w - 0.6) * -0.35 * out * out * wave * 3, z * (1 + (w - 0.5) * wave * out));
    }
    g.computeVertexNormals();
    return g;
  };
  return [part(skirt([[0, 0.12], [r * 0.6, 0], [r * 0.95, -0.06], [r, 0.06], [r * 0.84, h * 0.24], [r * 0.52, h * 0.6], [r * 0.2, h * 0.92], [0, h]], 0.2), green, [0, 0, 0], 1, [0, 0, 0], 0.55), part(skirt([[r * 0.5, h * 0.62], [r * 0.56, h * 0.6], [r * 0.5, h * 0.7], [r * 0.22, h * 0.97], [0, h * 1.05]], 0.26), "#f4f6ff", [0, 0, 0], 1, [0, 0, 0], 0.12)];
};
function madTree(): Boss {
  const g = new THREE.Group(), body = new THREE.Group(), rand = seeded(9), WOOD = "#7a4a2b";
  const sizes = [[2.15, 1.9, 0.85], [1.75, 1.7, 2.0], [1.32, 1.5, 3.05], [0.88, 1.3, 3.95]], greens = ["#1f6a3f", "#267a48", "#2d8a51", "#359a5b"];
  const layers = sizes.map(([r, h, y], i) => {
    const toys = Array.from({ length: 9 - i * 2 }, (_, k) => { const a = (k / (9 - i * 2)) * 6.283 + i * 0.7, q = r * 0.97; return Math.cos(a) > 0.72 && i < 2 ? [] : [part(ball, ["#e02a22", "#f2b92e", "#3f86d8", "#c9408f"][k % 4], [Math.sin(a) * q, -0.12 - rand() * 0.1, Math.cos(a) * q], 0.17, [0, 0, 0], 0.4)]; }).flat();
    return at(0, y, 0, solid(0.7, ...layer(r, h, greens[i]), ...toys));
  });
  const teeth = Array.from({ length: 7 }, (_, i) => { const x = (i - 3) * 0.27; return [part(cone, "#fff6dc", [x, 0.27 - Math.abs(x) * 0.1, 0.2], [0.12, 0.32, 0.08], [Math.PI, 0, 0], 0.1), ...(i % 2 ? [part(cone, "#fff6dc", [x, -0.3 + Math.abs(x) * 0.2, 0.2], [0.11, 0.26, 0.08], [0, 0, 0], 0.1)] : [])]; }).flat();
  const mouth = at(0, 1.5, 1.62, solid(0.8, part(ball, "#2a0d14", [0, 0, 0], [1.0, 0.44, 0.24], [0, 0, 0], 0), part(ball, "#b8323c", [0, -0.2, 0.1], [0.5, 0.16, 0.16], [0, 0, 0], 0.1), ...teeth));
  mouth.rotation.x = -0.35;
  const eyes = both((s) => [part(ball, "#ffe14a", [s * 0.56, 2.62, 1.26], [0.32, 0.37, 0.18], [-0.35, s * 0.25, 0], 0), part(ball, "#c2180e", [s * 0.5, 2.6, 1.42], [0.1, 0.16, 0.08], [-0.35, 0, 0], 0)]);
  body.add(...layers, mouth, bright(...eyes), solid(0.8, ...both((s) => [part(soft(0.86, 0.26, 0.3, 0.12), "#154a2b", [s * 0.56, 2.98, 1.26], 1, [-0.3, 0, s * 0.42])])));
  const shape = new THREE.Shape();
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * 6.283, q = i % 2 ? 0.26 : 0.55; shape[i ? "lineTo" : "moveTo"](Math.sin(a) * q, Math.cos(a) * q); }
  const star = at(0, 5.4, 0, bright(part(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2 }), "#ffd64a", [0, 0, -0.06], 1, [0, 0, 0], 0.35)));
  const arms = [-1, 1].map((s) => at(s * 1.5, 2.3, 0.2, solid(0.85, cable(WOOD, 0.15, [0, 0, 0], [s * 0.6, -0.1, 0.35], [s * 0.95, 0.15, 0.85]), ...[[0.28, 0.35], [0, 0.5], [-0.28, 0.35]].map(([a, up]) => cable(WOOD, 0.08, [s * 0.95, 0.15, 0.85], [s * 0.95 + a, 0.35, 1.1], [s * 0.95 + a * 1.7, up, 1.35])), part(ball, "#2d8a51", [s * 0.55, 0.05, 0.3], [0.3, 0.16, 0.2]))));
  body.add(star, ...arms);
  const legs = [-1, 1].map((s) => at(s * 0.55, 0.95, 0, solid(0.85, part(new THREE.CylinderGeometry(0.34, 0.42, 0.9, 14), WOOD, [0, -0.45, 0]), ...[-0.35, 0, 0.35].map((a) => part(ball, "#6a3f24", [a * 0.7, -0.82, 0.38], [0.17, 0.13, 0.32], [0, a, 0])))));
  g.add(body, ...legs);
  return { name: name("tree"), mesh: g, tall: 5.6, move: (clock, mood, life) => {
    const w = clock * (mood === "walk" ? 7 : 4), s = Math.sin(w);
    legs.forEach((l, i) => (l.rotation.x = mood === "walk" ? s * (i ? -0.6 : 0.6) : 0));
    body.position.y = Math.abs(s) * 0.12;
    body.rotation.set(mood === "hurt" ? -0.12 : 0.05, 0, mood === "hurt" ? Math.sin(clock * 40) * 0.09 : s * 0.07);
    arms.forEach((a, i) => { const e = i ? 1 : -1; a.rotation.set(mood === "hurt" ? -1.2 : -0.35 + Math.sin(w + i * 2) * 0.5, 0, e * (mood === "hurt" ? 0.8 : 0.15)); });
    mouth.scale.y = mood === "hurt" ? 1.35 : 0.75 + Math.abs(Math.sin(clock * 5)) * 0.45;
    // The saw takes its layers off, from the top down.
    const full = Math.max(0, life * 3.99 - 0.6);
    layers.forEach((l, i) => { l.scale.setScalar(i < 2 ? 1 : Math.max(0.001, Math.min(1, full - i + 1.6))); l.rotation.y = Math.sin(clock * 3 - i * 0.7) * 0.05; });
    const top = Math.min(3.4, full + 0.6);
    star.position.y = 2.95 + Math.max(0, Math.min(1, (top - 1.0) / 2.2)) * 2.45;
    star.rotation.z = 0.25 + Math.sin(clock * 6) * 0.12;
  } };
}
function tangle(): Boss {
  const g = new THREE.Group(), rand = seeded(21), R = 1.95, up = new THREE.Vector3(0, 0, 1);
  const turn = () => { const a = rand() * 6.283, b = rand() * 2 - 1, q = Math.sqrt(1 - b * b); return new THREE.Vector3(Math.cos(a) * q, b, Math.sin(a) * q); };
  const loops = Array.from({ length: 34 }, (_, i) => {
    // Every loop wobbles, so the ball looks knotted and not wound by a machine.
    const n = turn(), r = R * (0.9 + rand() * 0.13), off = (rand() - 0.5) * 1.5, wob = 0.05 + rand() * 0.12, k = 2 + Math.floor(rand() * 4), flat = Math.sqrt(Math.max(0.2, 1 - (off / R) ** 2));
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 26 }, (_, j) => { const a = (j / 26) * 6.283; return new THREE.Vector3(Math.cos(a) * r * flat, Math.sin(a) * r * flat, off + Math.sin(a * k) * wob * 2); }), true);
    return part(new THREE.TubeGeometry(c, 70, 0.075, 7, true), i % 3 ? "#1f7a43" : "#175c33", [0, 0, 0], 1, [0, 0, 0], 0.2).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n));
  });
  const lamps = Array.from({ length: 46 }, (_, i) => { const n = turn(); if (n.z > 0.72 && Math.abs(n.y) < 0.55) n.z *= -1; return part(turned([0, 1.7], [0.45, 1.3], [0.75, 0.6], [0.6, 0], [0, -0.1]), ["#ff4a3c", "#ffd23c", "#4be37a", "#5ab8ff", "#ff7ad9"][i % 5], [0, 0, 0], 0.16, [0, 0, 0], 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)).translate(...n.multiplyScalar(R + 0.02).toArray()); });
  const knot = new THREE.Group(), glow = bright(...lamps);
  knot.add(solid(0.45, part(new THREE.SphereGeometry(R * 0.88, 28, 20), "#0f3a21"), ...loops), glow);
  const face = at(0, 0.25, 1.62, solid(0.4, ...both((s) => eye(s * 0.62, 0.12, 0.1, 0.5, "#fffdf4", "#1b1020", "#145230", 0.3)), cable("#0c2a18", 0.075, [-0.62, -0.86, 0.12], [-0.3, -0.66, 0.24], [0, -0.6, 0.28], [0.3, -0.66, 0.24], [0.62, -0.86, 0.12])));
  const body = at(0, 2.75, 0, knot, face), plug = (s: number, y: number) => [part(soft(0.42, 0.36, 0.3, 0.09), "#2c2833", [s * 1.15, y, 0.75]), ...[-0.1, 0.1].map((x) => part(tube, "#d9b45a", [s * 1.15 + x, y + 0.02, 1.02], [0.035, 0.3, 0.035], [QUARTER, 0, 0]))];
  const arms = [-1, 1].map((s) => at(s * 1.7, 0.1, 0.3, solid(0.45, cable("#1f7a43", 0.13, [0, 0, 0], [s * 0.7, -0.5, 0], [s * 1.1, -0.9, 0.3], [s * 1.15, -0.7, 0.65]), cable("#175c33", 0.1, [0, 0.1, 0], [s * 0.6, -0.25, 0.16], [s * 1.0, -0.85, 0.12], [s * 1.15, -0.75, 0.6]), ...plug(s, -0.7))));
  const legs = [-1, 1].map((s) => at(s * 0.75, 1.15, 0, solid(0.45, cable("#175c33", 0.17, [0, 0, 0], [s * 0.18, -0.5, 0.1], [s * 0.05, -0.95, 0]), part(ball, "#1f7a43", [s * 0.05, -0.98, 0.16], [0.34, 0.17, 0.5]))));
  body.add(...arms);
  g.add(body, ...legs);
  const lit = glow.material as THREE.MeshBasicMaterial;
  return { name: name("tangle"), mesh: g, tall: 5, move: (clock, mood, life) => {
    const w = clock * (mood === "walk" ? 9 : 3.5), s = Math.sin(w), size = 0.6 + 0.4 * life;
    // With every cut the ball loses cable.
    body.scale.setScalar(size);
    body.position.y = 1.0 + 1.75 * size + Math.abs(s) * 0.14;
    knot.rotation.set(Math.sin(clock * 0.9) * 0.16, Math.sin(clock * 0.7) * 0.22, s * 0.1);
    face.rotation.z = mood === "hurt" ? Math.sin(clock * 44) * 0.12 : s * 0.05;
    arms.forEach((a, i) => { const e = i ? 1 : -1; a.rotation.set(mood === "hurt" ? -1.4 : Math.sin(w + i * 3) * 0.5, 0, e * (mood === "steal" ? 0.5 + Math.sin(clock * 7) * 0.3 : 0.1)); });
    legs.forEach((l, i) => (l.rotation.x = mood === "walk" ? s * (i ? -0.7 : 0.7) : 0));
    lit.color.setScalar(mood === "hurt" ? (Math.sin(clock * 50) > 0 ? 1.4 : 0.25) : 0.85 + Math.sin(clock * 5) * 0.2);
  } };
}
function golem(): Boss {
  const g = new THREE.Group(), rand = seeded(33), GREY = ["#3b3238", "#463b40", "#332b31", "#50444a"];
  const rock = (p: At, r: At, spin = 1) => { const geo = new THREE.IcosahedronGeometry(1, 1), q = geo.getAttribute("position"); const n = rand() * 9; for (let i = 0; i < q.count; i++) { const k = 0.88 + 0.16 * Math.sin(q.getX(i) * 3.1 + n) * Math.cos(q.getY(i) * 2.7 + n * 2) + 0.06 * Math.sin(q.getZ(i) * 5 + n); q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } geo.computeVertexNormals(); return part(geo, GREY[Math.floor(rand() * 4)], p, r, [rand() * spin, rand() * spin, rand() * spin], 0.45); };
  const lava = (...p: [At, At][]) => p.map(([a, r]) => part(ball, "#ff7a1c", a, r, [0, 0, 0], 0.35)), tongue = (p: At, w: number, h: number, a = 0) => [["#ff5a14", 1], ["#ffa62a", 0.7], ["#ffe98a", 0.4]].map(([c, k], i) => part(turned([0, 0], [0.5, 0.16], [0.55, 0.34], [0.3, 0.68], [0, 1]), c as string, [p[0], p[1], p[2] + i * w * 0.24], [w * (k as number), h * (k as number), w * 0.45 * (k as number)], [0, 0, a], 0));
  const stones = (...r: Geo[]) => { const m = solid(0.95, ...r); (m.material as THREE.MeshStandardMaterial).flatShading = true; return m; };
  const hot: THREE.Mesh[] = [], heat = (...p: [At, At][]) => { const m = bright(...lava(...p)); hot.push(m); return m; };
  const chest = at(0, 2.9, 0, heat([[0, 0, 0], [1.25, 1.15, 0.92]], [[0, -1.05, 0], [0.75, 0.5, 0.6]]),
    stones(rock([0.55, 0.42, 0.42], [0.68, 0.6, 0.62]), rock([-0.6, 0.38, 0.42], [0.66, 0.62, 0.62]), rock([0.02, -0.38, 0.62], [0.58, 0.46, 0.46]), rock([0.78, -0.38, 0.28], [0.55, 0.5, 0.55]), rock([-0.8, -0.36, 0.28], [0.55, 0.52, 0.55]), rock([0, 0.4, -0.55], [1.15, 0.75, 0.58]), rock([0.1, -0.45, -0.5], [0.95, 0.55, 0.5]), rock([0.36, -1.05, 0.24], [0.42, 0.42, 0.42]), rock([-0.36, -1.08, 0.24], [0.42, 0.42, 0.42]), rock([0, -1.1, -0.3], [0.7, 0.42, 0.36])));
  const eyes = bright(...both((s) => [part(ball, "#ffe14a", [s * 0.25, 0.08, 0.5], [0.15, 0.1, 0.08], [0, 0, s * 0.35], 0), part(ball, "#fffbe0", [s * 0.24, 0.08, 0.56], [0.07, 0.055, 0.05], [0, 0, 0], 0)]));
  const head = at(0, 1.35, 0.25, heat([[0, 0, 0], [0.48, 0.48, 0.42]]), stones(rock([0, 0.3, 0.02], [0.56, 0.3, 0.5], 0.4), rock([0, -0.32, 0.12], [0.5, 0.26, 0.45], 0.3), rock([0.42, 0, 0.02], [0.2, 0.36, 0.4]), rock([-0.42, 0, 0.02], [0.2, 0.36, 0.4]), rock([0, 0, -0.3], [0.45, 0.45, 0.25])), eyes);
  const fires = [at(0, 1.8, 0.18, bright(...tongue([0, 0, 0], 0.62, 1.15), ...tongue([0.3, 0, 0], 0.4, 0.75, -0.25), ...tongue([-0.3, 0, 0], 0.4, 0.8, 0.25))), ...[-1, 1].map((s) => at(s * 1.35, 1.0, 0, bright(...tongue([0, 0, 0], 0.5, 0.95, -s * 0.15), ...tongue([s * 0.25, 0, 0.1], 0.34, 0.6, -s * 0.35))))];
  chest.add(head, ...fires);
  const arms = [-1, 1].map((s) => at(s * 1.5, 0.45, 0.05, heat([[s * 0.15, -0.75, 0.05], [0.3, 0.75, 0.3]], [[s * 0.22, -1.75, 0.15], [0.5, 0.5, 0.5]]), stones(rock([0, 0.05, 0], [0.62, 0.56, 0.6]), rock([s * 0.16, -0.72, 0.02], [0.42, 0.48, 0.42]), rock([s * 0.2, -1.45, 0.12], [0.5, 0.36, 0.52]), rock([s * 0.36, -1.95, 0.26], [0.42, 0.44, 0.5]), rock([s * 0.02, -1.98, 0.22], [0.38, 0.44, 0.48]))));
  chest.add(...arms);
  const legs = [-1, 1].map((s) => at(s * 0.62, 1.7, 0, heat([[0, -0.7, 0], [0.32, 0.8, 0.32]]), stones(rock([0, -0.35, 0], [0.48, 0.5, 0.48]), rock([0, -1.0, 0.03], [0.44, 0.38, 0.46]), rock([0, -1.45, 0.18], [0.54, 0.3, 0.72], 0.2))));
  g.add(chest, ...legs);
  const warm = new THREE.Color("#ffffff"), cold = new THREE.Color("#3f5a86");
  return { name: name("golem"), mesh: g, tall: 5.7, move: (clock, mood, life) => {
    const w = clock * (mood === "walk" ? 6 : 3), s = Math.sin(w);
    legs.forEach((l, i) => (l.rotation.x = mood === "walk" ? s * (i ? -0.55 : 0.55) : 0));
    chest.position.y = 2.9 + Math.abs(s) * 0.1;
    chest.rotation.set(mood === "hurt" ? -0.2 : 0.06, mood === "walk" ? s * 0.12 : 0, mood === "hurt" ? Math.sin(clock * 38) * 0.07 : s * 0.05);
    arms.forEach((a, i) => { const e = i ? 1 : -1; a.rotation.set(mood === "steal" ? -1.1 - Math.max(0, Math.sin(clock * 5)) * 1.2 : mood === "hurt" ? -1.9 : -s * e * 0.6, 0, e * 0.16); });
    // Snow puts out his fire: the lava turns blue and the flames get small.
    hot.forEach((m, i) => (m.material as THREE.MeshBasicMaterial).color.copy(cold).lerp(warm, life).multiplyScalar(0.92 + Math.sin(clock * 5 + i) * 0.12));
    fires.forEach((f, i) => { const k = 0.12 + life * 0.88; f.scale.set(k * (0.95 + Math.sin(clock * 13 + i * 2) * 0.1), k * (1 + Math.sin(clock * 17 + i * 3) * 0.16), k); f.rotation.z = Math.sin(clock * 9 + i) * 0.1; });
  } };
}
function nutcracker(): Boss {
  const g = new THREE.Group(), IRON = "#8d95a6", DARK = "#4b4f5e", RED = "#c4231d", BLACK = "#24212c";
  const rivets = (n: number, r: number, y: number, z = r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283; return part(ball, "#d6dbe6", [Math.sin(a) * r, y, Math.cos(a) * z], 0.055); });
  const belly = solid(0.3, part(new THREE.CylinderGeometry(0.98, 0.86, 1.75, 34), RED, [0, 0.85, 0], [1, 1, 0.84], [0, 0, 0], 0.4), part(new THREE.TorusGeometry(0.88, 0.13, 10, 44), BLACK, [0, 0.16, 0], [1, 0.84, 1], [QUARTER, 0, 0]), part(soft(0.5, 0.42, 0.14, 0.05), GOLD, [0, 0.16, 0.8]), part(soft(0.28, 0.2, 0.08, 0.02), BLACK, [0, 0.16, 0.87]),
    ...both((s) => [part(soft(0.13, 1.5, 0.1, 0.04), GOLD, [s * 0.26, 0.98, 0.8], 1, [0.06, 0, s * 0.12]), ...[0.6, 0.95, 1.3].map((y) => part(ball, GOLD, [s * 0.1, y, 0.78 + (y - 0.6) * 0.07], 0.075)), part(ball, GOLD, [s * 1.05, 1.62, 0], [0.5, 0.22, 0.5], [0, 0, 0], 0.3), ...Array.from({ length: 9 }, (_, i) => { const a = (i / 8 - 0.5) * 2.9; return part(new THREE.CapsuleGeometry(0.05, 0.22, 4, 8), "#ffd873", [s * (1.05 + Math.cos(a) * 0.44), 1.42, Math.sin(a) * 0.46]); })]), ...rivets(18, 0.99, 1.55, 0.83), part(new THREE.CylinderGeometry(0.88, 0.95, 0.5, 34), IRON, [0, -0.2, 0], [1, 1, 0.84]));
  const hair = "#f4f1ea", skinTone = "#eab48e";
  const skull = solid(0.45, part(soft(1.5, 1.05, 1.24, 0.24, 4), skinTone, [0, 0.72, 0], 1, [0, 0, 0], 0.2), part(ball, "#d98f6c", [0, 0.62, 0.72], [0.16, 0.2, 0.2]), ...both((s) => [part(ball, "#e0705c", [s * 0.52, 0.5, 0.56], [0.17, 0.13, 0.08]), ...eye(s * 0.36, 0.86, 0.6, 0.2, "#fffdf4", "#10131f", hair, 0.42), part(soft(0.22, 0.95, 0.9, 0.1), hair, [s * 0.77, 0.52, -0.1]), part(new THREE.CapsuleGeometry(0.09, 0.42, 6, 14), hair, [s * 0.27, 0.36, 0.69], 1, [0, 0, s * (QUARTER - 0.25)])]),
    part(soft(1.3, 0.2, 0.18, 0.04), "#3a1512", [0, 0.2, 0.56]), ...Array.from({ length: 7 }, (_, i) => part(soft(0.15, 0.17, 0.1, 0.025), "#fffdf4", [(i - 3) * 0.165, 0.2, 0.66])),
    // The tall hat with its golden badge, chain and red feather.
    part(new THREE.CylinderGeometry(0.93, 0.76, 1.35, 36), BLACK, [0, 1.95, 0], [1, 1, 0.88], [0, 0, 0], 0.3), part(new THREE.TorusGeometry(0.93, 0.07, 10, 44), GOLD, [0, 2.6, 0], [1, 0.88, 1], [QUARTER, 0, 0]), part(new THREE.TorusGeometry(0.78, 0.08, 10, 44), GOLD, [0, 1.32, 0], [1, 0.88, 1], [QUARTER, 0, 0]), part(soft(1.05, 0.08, 0.5, 0.04), BLACK, [0, 1.3, 0.62], 1, [0.28, 0, 0]),
    part(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 30), GOLD, [0, 2.0, 0.8], 1, [QUARTER + 0.12, 0, 0]), part(ball, RED, [0, 2.0, 0.84], [0.17, 0.17, 0.1]), part(turned([0, 0], [0.16, 0.2], [0.24, 0.6], [0.13, 1.0], [0, 1.1]), RED, [0, 2.4, 0.72], 1, [0.1, 0, 0]));
  const jaw = at(0, 0.12, 0.3, solid(0.45, part(soft(1.16, 0.42, 0.72, 0.1, 3), "#d99a72", [0, -0.26, 0.2]), ...Array.from({ length: 7 }, (_, i) => part(soft(0.14, 0.15, 0.1, 0.02), "#fffdf4", [(i - 3) * 0.155, -0.02, 0.5])), part(turned([0, 0], [0.5, 0.1], [0.62, 0.45], [0.5, 0.75], [0, 0.8]), hair, [0, -1.08, 0.38], [1, 1, 0.5], [0.12, 0, 0], 0.15)));
  const head = at(0, 1.95, 0, skull, jaw), body = at(0, 1.95, 0, belly, head);
  const arms = [-1, 1].map((s) => at(s * 1.18, 1.45, 0, solid(0.3, part(new THREE.CapsuleGeometry(0.29, 0.7, 6, 18), RED, [s * 0.06, -0.5, 0]), part(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 24), GOLD, [s * 0.08, -1.02, 0.03]), part(new THREE.CapsuleGeometry(0.27, 0.35, 6, 18), IRON, [s * 0.09, -1.28, 0.06]), part(ball, DARK, [s * 0.1, -1.72, 0.1], [0.36, 0.34, 0.38]), ...rivets(8, 0.34, -1.02).map((q) => q.translate(s * 0.08, 0, 0.03)))));
  body.add(...arms);
  const legs = [-1, 1].map((s) => at(s * 0.5, 1.75, 0, solid(0.3, part(new THREE.CylinderGeometry(0.37, 0.33, 0.95, 26), "#f2ecdf", [0, -0.42, 0], 1, [0, 0, 0], 0.25), part(new THREE.CylinderGeometry(0.42, 0.42, 0.7, 26), BLACK, [0, -1.18, 0]), part(new THREE.TorusGeometry(0.42, 0.06, 8, 30), GOLD, [0, -0.84, 0], 1, [QUARTER, 0, 0]), part(soft(0.82, 0.34, 1.15, 0.15, 3), BLACK, [0, -1.58, 0.16]), ...rivets(9, 0.43, -1.2))));
  g.add(body, ...legs);
  g.scale.setScalar(0.88);
  return { name: name("nut"), mesh: g, tall: 5.6, move: (clock, mood, life) => {
    const w = clock * (mood === "walk" ? 7 : 3.2), s = Math.sin(w);
    // A tin soldier marches with stiff legs, and his jaw never stops.
    legs.forEach((l, i) => (l.rotation.x = mood === "walk" ? Math.max(-0.15, s * (i ? -1 : 1)) * -0.9 : 0));
    body.position.y = 1.95 + (mood === "walk" ? Math.abs(s) * 0.08 : 0);
    body.rotation.set(mood === "hurt" ? -0.16 : 0, 0, mood === "hurt" ? Math.sin(clock * 42) * 0.08 : mood === "walk" ? s * 0.06 : 0);
    head.rotation.set(0, mood === "steal" ? Math.sin(clock * 1.6) * 0.25 : 0, (1 - life) * 0.22 + (mood === "hurt" ? Math.sin(clock * 36) * 0.08 : 0));
    jaw.position.y = 0.12 - Math.abs(Math.sin(clock * (mood === "hurt" ? 22 : 6))) * 0.24;
    arms.forEach((a, i) => { const e = i ? 1 : -1; a.rotation.set(mood === "steal" ? (i ? -2.2 - Math.sin(clock * 4) * 0.3 : 0) : mood === "hurt" ? -1.5 : s * e * 0.8, 0, e * 0.1); });
  } };
}
export const monsters = { tree: madTree, tangle, golem, nut: nutcracker };
