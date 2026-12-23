import * as THREE from "three";
import { type P, cone as capsule, melt, skin } from "./hand";
import { type Boss, monsters } from "./monsters";
import { BOSSES } from "./rules";
import { ball, cone, join, painted, part, ring, snowman, soft, tube, woolly } from "./world";

// Krampus and the kitten, built after their sheet. 100 sheet pixels are one unit, both look toward +z.
const rgb = (c: string): P => new THREE.Color(c).toArray() as P;
const mix = (a: P, b: P, t: number): P => { const k = Math.max(0, Math.min(1, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
const egg = (p: P, c: P, r: P) => (Math.hypot((p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]) - 1) * Math.min(...r);
const bone = (p: P, a: P, b: P, ra: number, rb: number) => capsule(p, { a, b, ra, rb });
const side = (p: P): P => [Math.abs(p[0]), p[1], p[2]];
const mesh = (name: string, at: P, rough: number, ...g: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(join(...g), painted(rough)); m.name = name; m.position.set(...at); m.castShadow = true; return m; };
const flat = (g: THREE.BufferGeometry) => g.toNonIndexed();
const ease = (k: number) => { const q = Math.max(0, Math.min(1, k)); return q * q * (3 - 2 * q); };

const DARK = rgb("#4a3557"), DEEP = rgb("#2c1f36"), HORN = rgb("#e9cfa4"), PINK = rgb("#b9575c");
const tuft = (p: P) => Math.sin(p[0] * 23 + p[1] * 11) * Math.sin(p[1] * 27) * Math.sin(p[2] * 21 + p[0] * 5) * 0.012;
export function krampus() {
  const g = new THREE.Group();
  const body = mesh("body", [0, 0.5, 0], 0.85,
    flat(skin((p) => melt(egg(p, [0, 0.42, 0], [0.5, 0.56, 0.42]), egg(p, [0, 0.8, 0.02], [0.4, 0.34, 0.34]), 0.2) + tuft(p), [-0.65, -0.25, -0.6], [0.65, 1.25, 0.6], 0.06, (p) => mix(DEEP, DARK, 0.45 + p[1] * 0.6))),
    // A ragged red scarf with two tails.
    part(woolly(new THREE.TorusGeometry(0.36, 0.135, 12, 34), 0.02, 14), "#c8231f", [0, 0.79, 0.04], 1, [Math.PI / 2 + 0.16, 0, 0]),
    ...([[0.16, 0.5, 0.42, -0.12, 0.62], [0.02, 0.56, 0.43, 0.16, 0.48]] as const).map(([x, y, z, a, h]) => part(new THREE.CylinderGeometry(0.17, 0.12, h, 5, 1), "#b51d1a", [x, y, z], [1, 1, 0.24], [-0.12, 0, a])), part(cone, "#b51d1a", [0.5, 0.3, -0.12], [0.14, 0.8, 0.05], [Math.PI, 0, 0.3]),
    ...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.4, 0.035, 7, 22, 3.6), "#8a5f38", [s * 0.36, 0.55, 0.02], [0.9, 1, 1], [0, Math.PI / 2, 0])),
    flat(skin((p) => Math.min(bone(p, [0, 0.02, -0.34], [0, -0.28, -0.62], 0.075, 0.06), bone(p, [0, -0.28, -0.62], [0, -0.2, -0.86], 0.06, 0.05), bone(p, [0, -0.2, -0.86], [0, -0.1, -1.02], 0.13, 0.03)), [-0.2, -0.45, -1.15], [0.2, 0.15, -0.2], 0.045, () => DARK)),
  );
  const head = mesh("head", [0, 0.86, 0.06], 0.8,
    flat(skin((p) => {
      const q = side(p);
      let d = melt(egg(p, [0, 0.43, 0.06], [0.62, 0.5, 0.5]), egg(p, [0, 0.26, 0.3], [0.44, 0.26, 0.28]), 0.16);
      for (const [x, y, z, h] of [[0, 0.95, 0.1, 0.3], [0.14, 0.9, 0.02, 0.2], [0.05, 0.88, -0.2, 0.22]]) d = melt(d, bone(q, [x, y - 0.12, z], [x * 1.7, y + h - 0.1, z - 0.12], 0.13, 0.015), 0.08);
      // Pointed ears, hollow in front.
      d = melt(d, Math.max(bone([q[0], q[1], q[2] * 1.9], [0.58, 0.5, -0.08], [0.98, 0.72, -0.12], 0.19, 0.025), -bone([q[0], q[1], q[2] * 1.9], [0.62, 0.5, 0.15], [0.9, 0.67, 0.12], 0.13, 0.02)), 0.05);
      return melt(d, bone(q, [0.14, 0.6, 0.53], [0.46, 0.74, 0.42], 0.055, 0.045), 0.06) + tuft(p) * 0.7;
    }, [-1.1, -0.15, -0.6], [1.1, 1.3, 0.75], 0.052, (p) => { const x = Math.abs(p[0]); return mix(mix(DEEP, DARK, 0.5 + p[1] * 0.7), PINK, x > 0.6 && p[2] > -0.1 ? (0.14 - Math.abs(p[1] - 0.5 - (x - 0.62) * 0.55) - (x - 0.62) * 0.2) * 16 : 0); })),
    flat(skin((p) => { const q = side(p), line: [P, number][] = [[[0.36, 0.78, 0.02], 0.15], [[0.42, 1.06, -0.02], 0.14], [[0.6, 1.16, -0.04], 0.12], [[0.78, 1.06, -0.02], 0.09], [[0.84, 0.86, 0.04], 0.025]]; let d = 9; for (let i = 1; i < line.length; i++) d = melt(d, bone(q, line[i - 1][0], line[i][0], line[i - 1][1], line[i][1]), 0.03); return d + Math.sin(Math.atan2(q[1] - 0.82, q[0] - 0.58) * 17) * 0.011; }, [-1, 0.55, -0.25], [1, 1.36, 0.22], 0.04, (p) => mix(HORN, rgb("#8f6c4c"), 1 - (p[1] - 0.6) * 4))),
    ...[-1, 1].flatMap((s) => [
      part(ball, "#f7b91e", [s * 0.28, 0.44, 0.475], [0.16, 0.145, 0.085], [-0.05, s * 0.35, 0], 0), part(ball, "#ffd84a", [s * 0.276, 0.43, 0.492], [0.12, 0.105, 0.08], [-0.05, s * 0.35, 0], 0), part(ball, "#1a0d14", [s * 0.255, 0.445, 0.522], [0.055, 0.08, 0.06], [-0.05, s * 0.35, 0], 0), part(ball, "#ffffff", [s * 0.235, 0.49, 0.575], 0.018, [0, 0, 0], 0),
      part(cone, "#fff6e4", [s * 0.2, 0.17, 0.545], [0.042, 0.14, 0.035], [Math.PI + 0.1, 0, 0], 0.1),
    ]),
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.34, 0.26, 0.45], [-0.18, 0.185, 0.56], [0, 0.17, 0.59], [0.18, 0.185, 0.56], [0.34, 0.26, 0.45]].map((p) => new THREE.Vector3(...p))), 18, 0.017, 6), "#1a0d14", [0, 0, 0], 1, [0, 0, 0], 0), part(ball, "#241429", [0, 0.31, 0.585], [0.075, 0.05, 0.045]),
  );
  const sack = mesh("sack", [0, 0.42, -0.72], 0.85,
    flat(skin((p) => melt(egg(p, [0, 0, 0], [0.48, 0.44, 0.42]), bone(p, [0, 0.3, 0.05], [0, 0.45, 0.08], 0.28, 0.25), 0.14), [-0.6, -0.55, -0.55], [0.6, 0.62, 0.55], 0.07, (p) => mix(rgb("#4d2a18"), rgb("#8a5230"), 0.6 + p[1]))), part(new THREE.TorusGeometry(0.27, 0.06, 8, 26), "#a3673e", [0, 0.53, 0.08], 1, [Math.PI / 2, 0, 0]), part(soft(0.2, 0.2, 0.03, 0.01, 1), "#5f3620", [0.12, 0, -0.415], 1, [0, 0, 0.5]),
    ...Array.from({ length: 9 }, (_, i) => part(new THREE.CylinderGeometry(0.105, 0.105, 0.03, 16), i % 2 ? "#f6c531" : "#ffd95a", [Math.cos(i * 2.4) * 0.15, 0.55 + (i % 3) * 0.035, 0.08 + Math.sin(i * 2.4) * 0.15], 1, [0.5 * Math.sin(i * 3), 0, 0.5 * Math.cos(i * 5)], 0.2)),
  );
  body.add(head, sack);
  for (const s of [-1, 1]) {
    const arm = mesh("arm", [s * 0.44, 0.72, 0.02], 0.85, flat(skin((p) => melt(bone(p, [0, 0, 0], [0, -0.44, 0.04], 0.155, 0.12), egg(p, [0, -0.56, 0.06], [0.13, 0.14, 0.13]), 0.05) + tuft(p), [-0.24, -0.75, -0.24], [0.24, 0.22, 0.28], 0.05, (p) => mix(DARK, DEEP, (-0.42 - p[1]) * 12))));
    body.add(arm);
    g.add(mesh("leg", [s * 0.27, 0.46, 0], 0.85, flat(skin((p) => Math.min(bone(p, [0, 0, 0], [0, -0.28, 0], 0.23, 0.16) + tuft(p), Math.max(egg(p, [0, -0.38, 0.05], [0.17, 0.14, 0.2]), -0.46 - p[1])), [-0.3, -0.58, -0.3], [0.3, 0.28, 0.34], 0.052, (p) => (p[1] < -0.31 ? DEEP : DARK)))));
  }
  g.add(body);
  return g;
}
/** Moves Krampus: walking, stuffing money into his sack, or shaking after a hit. */
export function moveKrampus(g: THREE.Group, clock: number, mood: "walk" | "steal" | "hurt", full: number) {
  const body = g.children.find((c) => c.name === "body")!, legs = g.children.filter((c) => c.name === "leg"), arms = body.children.filter((c) => c.name === "arm"), [head, sack] = body.children, w = clock * (mood === "walk" ? 15 : 7), s = Math.sin(w);
  legs.forEach((l, i) => (l.rotation.x = mood === "walk" ? s * (i ? -0.9 : 0.9) : 0));
  body.position.y = 0.5 + (mood === "walk" ? Math.abs(s) * 0.1 : Math.sin(w * 2) * 0.02);
  body.rotation.set(mood === "walk" ? 0.22 : mood === "hurt" ? -0.45 : 0.1 + s * 0.1, mood === "steal" ? s * 0.22 : 0, mood === "hurt" ? Math.sin(clock * 40) * 0.12 : mood === "walk" ? s * 0.08 : 0);
  head.rotation.set(mood === "walk" ? -0.15 : mood === "hurt" ? 0.3 : Math.sin(w * 2) * 0.08, mood === "steal" ? -s * 0.3 : 0, mood === "hurt" ? Math.sin(clock * 34) * 0.2 : s * 0.05);
  arms.forEach((a, i) => { const e = i ? -1 : 1; a.rotation.set(mood === "walk" ? s * 0.9 * e : mood === "hurt" ? -2.4 : -0.9 - Math.max(0, s * e) * 1.3, 0, mood === "hurt" ? e * -0.5 : (i ? 1 : -1) * 0.35); });
  sack.scale.setScalar(0.8 + full * 0.75);
}

/** The mini bosses, in the order of BOSSES. All look toward +z and are as big as a small house. */
export function bosses(): Boss[] {
  const king = krampus(), head = king.children.find((c) => c.name === "body")!.children[0];
  const crown = new THREE.Mesh(join(part(new THREE.CylinderGeometry(0.33, 0.3, 0.2, 28, 1, true), "#f4b52f", [0, 0, 0], 1, [0, 0, 0], 0.2), part(new THREE.TorusGeometry(0.305, 0.035, 8, 30), "#ffd05e", [0, -0.1, 0], 1, [Math.PI / 2, 0, 0]), ...Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 6.283; return [part(cone, "#f4b52f", [Math.sin(a) * 0.32, 0.2, Math.cos(a) * 0.32], [0.09, 0.24, 0.05], [0, a, 0]), part(ball, i % 2 ? "#e02a22" : "#2f9a48", [Math.sin(a) * 0.335, 0.32, Math.cos(a) * 0.335], 0.05)]; }).flat()), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, side: THREE.DoubleSide }));
  crown.position.set(0, 0.98, 0.04);
  crown.rotation.z = -0.12;
  head.add(crown);
  king.scale.setScalar(2.9);
  const frost = new THREE.Group(), body = new THREE.Mesh(join(snowman([-1, 1]),
    ...[-1, 1].flatMap((s) => [part(ball, "#ff2a1a", [s * 0.145, 1.8, 0.345], [0.062, 0.074, 0.036], [0, s * 0.35, 0], 0), part(ball, "#fff3b0", [s * 0.135, 1.79, 0.378], [0.02, 0.026, 0.01], [0, 0, 0], 0), part(soft(0.2, 0.05, 0.06, 0.02), "#241f2b", [s * 0.15, 1.9, 0.37], 1, [0, s * 0.35, s * 0.5])]),
  ), painted(0.8));
  body.castShadow = true;
  frost.add(body);
  frost.scale.setScalar(2.5);
  const old: Record<string, Boss> = {
    king: { name: "King Krampus", mesh: king, tall: 5.6, move: (clock, mood) => moveKrampus(king, clock * 0.6, mood, 0.6) },
    frosty: { name: "Big Frosty", mesh: frost, tall: 5.6, move: (clock, mood, life) => {
      // He has no legs, so he hops, and squeezes together when he lands.
      const w = clock * (mood === "walk" ? 7 : 3), up = Math.abs(Math.sin(w));
      body.position.y = mood === "walk" ? up * 0.3 : 0;
      // Fire melts him: he gets short and wide.
      body.scale.set(1.25 - life * 0.25 + (1 - up) * 0.05, 0.5 + life * 0.45 + up * 0.05, 1.25 - life * 0.25 + (1 - up) * 0.05);
      body.rotation.set(mood === "hurt" ? -0.3 : 0.06, 0, mood === "hurt" ? Math.sin(clock * 38) * 0.14 : Math.sin(w) * 0.09);
    } },
  };
  return BOSSES.map((b) => old[b.id] ?? monsters[b.id as keyof typeof monsters]());
}

const ORANGE = rgb("#ee8a2c"), STRIPE = rgb("#c25a15"), CREAM = rgb("#ffe6c4");
const stripes = (c: P, wave: number) => mix(c, STRIPE, (wave - 0.45) * 5);
let first: THREE.Group | undefined;
/** Built once: the shop picture and the pet share the same shapes. */
export const kitten = () => (first ??= buildKitten()).clone();
function buildKitten() {
  const g = new THREE.Group();
  const body = mesh("body", [0, 0.58, 0], 0.85,
    flat(skin((p) => melt(bone(p, [0, 0, 0.22], [0, 0.02, -0.36], 0.35, 0.34), egg(p, [0, 0.22, 0.32], [0.3, 0.32, 0.28]), 0.14), [-0.46, -0.42, -0.8], [0.46, 0.62, 0.72], 0.055, (p) => mix(stripes(ORANGE, Math.sin(p[2] * 15 + Math.abs(p[0]) * 3) * (p[1] > -0.12 ? 1 : 0)), CREAM, Math.max((p[2] - 0.36 - Math.abs(p[0]) * 0.7) * 9, (-0.2 - p[1]) * 9)))),
    part(woolly(new THREE.TorusGeometry(0.31, 0.105, 10, 32), 0.014, 20), "#2a7a3a", [0, 0.36, 0.28], 1, [Math.PI / 2 + 0.2, 0, 0]), part(soft(0.17, 0.46, 0.07, 0.03), "#246b32", [0.2, 0.07, 0.6], 1, [-0.12, 0, 0.12]), part(ball, "#f2b42c", [0, 0.18, 0.68], 0.095), part(ring, "#b87a14", [0, 0.18, 0.68], [0.092, 0.092, 0.05], [Math.PI / 2, 0, 0], 0),
  );
  const head = mesh("head", [0, 0.5, 0.3], 0.8,
    flat(skin((p) => {
      const q = side(p), k: P = [q[0], q[1], q[2] * 2];
      const skull = melt(egg(p, [0, 0.42, 0.02], [0.7, 0.57, 0.54]), egg(p, [0, 0.24, 0.4], [0.3, 0.2, 0.2]), 0.14);
      return melt(skull, Math.max(bone(k, [0.46, 0.78, 0], [0.66, 1.08, 0], 0.22, 0.04), -bone(k, [0.48, 0.8, 0.22], [0.64, 1.02, 0.2], 0.16, 0.03)), 0.06);
    }, [-0.85, -0.2, -0.6], [0.85, 1.22, 0.75], 0.055, (p) => {
      const x = Math.abs(p[0]), stripe = p[2] < 0.36 ? Math.sin(p[1] * 17 - x * 4) * (x > 0.3 || p[2] < -0.1 ? 1 : 0) : p[1] > 0.66 ? Math.cos(p[0] * 26) * 0.9 : 0;
      let c = mix(stripes(ORANGE, p[1] > 0.86 ? 0 : stripe), CREAM, (0.33 - p[1] - x * 0.18) * 12 + (p[2] < 0.12 ? -4 : 0));
      if (p[1] > 0.72 && x > 0.34 && p[2] > 0) c = mix(c, rgb("#f0a08c"), (0.13 - Math.abs(x - 0.52 - (p[1] - 0.84) * 0.5)) * 14 - (p[2] > 0.2 ? 5 : 0));
      return c;
    })),
    ...[-1, 1].flatMap((s) => [
      part(ball, "#3a1c10", [s * 0.3, 0.44, 0.43], [0.215, 0.225, 0.1], [0, s * 0.42, 0], 0), part(ball, "#fffdf8", [s * 0.3, 0.435, 0.445], [0.2, 0.208, 0.1], [0, s * 0.42, 0], 0), part(ball, "#4f9e2c", [s * 0.288, 0.435, 0.468], [0.16, 0.18, 0.09], [0, s * 0.4, 0], 0), part(ball, "#0f1a0a", [s * 0.28, 0.435, 0.492], [0.105, 0.13, 0.08], [0, s * 0.4, 0], 0), part(ball, "#ffffff", [s * 0.235, 0.5, 0.572], 0.036, [0, 0, 0], 0),
      ...[-0.12, 0, 0.12].map((a) => part(tube, "#fff3dc", [s * 0.6, 0.2 + a * 0.5, 0.36], [0.006, 0.42, 0.006], [0, -s * 0.3, s * (1.57 + a * 1.6)], 0)),
      part(new THREE.TorusGeometry(0.06, 0.012, 6, 14, 2.6), "#5a2c18", [s * 0.058, 0.205, 0.595], 1, [0, 0, Math.PI + 0.25], 0),
    ]), part(ball, "#f08a86", [0, 0.275, 0.6], [0.055, 0.038, 0.035], [0, 0, 0], 0),
    part(woolly(new THREE.TorusGeometry(0.27, 0.085, 10, 32), 0.018, 24), "#fbf7f2", [0.12, 0.93, 0], 1, [Math.PI / 2, 0.2, 0], 0.12), flat(skin((p) => melt(melt(egg(p, [0.14, 1.0, 0], [0.28, 0.24, 0.27]), bone(p, [0.2, 1.12, -0.02], [0.42, 1.14, -0.06], 0.17, 0.12), 0.1), bone(p, [0.42, 1.14, -0.06], [0.54, 1.02, -0.08], 0.11, 0.06), 0.05), [-0.2, 0.7, -0.35], [0.7, 1.36, 0.35], 0.05, () => rgb("#cf2420"))), part(woolly(new THREE.SphereGeometry(0.12, 14, 10), 0.014, 26), "#fbf7f2", [0.57, 0.98, -0.08], 1, [0, 0, 0], 0.15),
  );
  const tail = mesh("tail", [0, 0.06, -0.62], 0.85, flat(skin((p) => melt(bone(p, [0, 0, 0], [0, 0.22, -0.2], 0.1, 0.105), bone(p, [0, 0.22, -0.2], [0, 0.78, -0.14], 0.105, 0.12), 0.06), [-0.2, -0.16, -0.42], [0.2, 0.98, 0.16], 0.046, (p) => mix(stripes(ORANGE, Math.sin(p[1] * 24)), CREAM, (p[1] - 0.72) * 12))));
  body.add(head, tail);
  g.add(body);
  for (const [x, z] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.38], [0.2, -0.38]]) g.add(mesh("leg", [x, 0.4, z], 0.85, flat(skin((p) => melt(bone(p, [0, 0, 0], [0, -0.26, 0], 0.15, 0.115), Math.max(egg(p, [0, -0.32, 0.05], [0.14, 0.11, 0.17]), -0.4 - p[1]), 0.04), [-0.22, -0.45, -0.22], [0.22, 0.2, 0.3], 0.048, (p) => mix(ORANGE, CREAM, (-0.2 - p[1]) * 14)))));
  return g;
}
/** `run` goes from 0 (sitting) to 1 (running), `joy` makes it hop. */
export function moveKitten(g: THREE.Group, clock: number, run: number, joy: number) {
  const body = g.children[0], [head, tail] = body.children, w = clock * 16, rest = 1 - ease(run * 2.5);
  body.rotation.x = -0.42 * rest + Math.sin(w) * 0.1 * run;
  body.position.y = 0.58 - 0.05 * rest + Math.abs(Math.sin(w)) * 0.12 * run + Math.abs(Math.sin(clock * 9)) * 0.45 * joy;
  head.rotation.set(0.4 * rest + Math.sin(clock * 1.7) * 0.04, Math.sin(clock * 0.7) * 0.35 * rest, Math.sin(clock * 1.1) * 0.12 * rest);
  tail.rotation.set(-0.5 * rest * 0.4, 0, Math.sin(clock * (2 + run * 6)) * (0.35 + run * 0.2));
  g.children.slice(1).forEach((l, i) => { l.position.y = 0.4 + (i > 1 ? -0.02 * rest : 0) + Math.abs(Math.sin(clock * 9)) * 0.45 * joy; l.rotation.x = Math.sin(w + (i > 1 ? 2.6 : 0) + (i % 2) * 0.5) * 0.85 * run - (i > 1 ? 0.9 * rest : 0); });
}
