import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { stored } from "./baked";
import { type P, melt, skin } from "./hand";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Vec = [number, number, number];
export const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** One painted piece of a model. The bottom is darker than the top, which fakes soft shadows between pieces. */
export function part(geo: THREE.BufferGeometry, color: string, at: Vec = [0, 0, 0], scale: Vec | number = 1, rot: Vec = [0, 0, 0], shade = 0.35) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p0 = g.getAttribute("position"), c = new THREE.Color(color), n = p0.count, out = new Float32Array(n * 3);
  g.computeBoundingBox();
  const lo = g.boundingBox!.min.y, tall = g.boundingBox!.max.y - lo || 1;
  for (let i = 0; i < n; i++) {
    const k = 1 - shade + shade * ((p0.getY(i) - lo) / tall);
    out.set([c.r * k, c.g * k, c.b * k], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(out, 3));
  g.deleteAttribute("uv");
  const s = typeof scale === "number" ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), s));
}
export const join = (...p: THREE.BufferGeometry[]) => mergeGeometries(p.some((g) => !g.index) ? p.map((g) => (g.index ? g.toNonIndexed() : g)) : p);
export const ball = new THREE.SphereGeometry(1, 20, 14), tube = new THREE.CylinderGeometry(1, 1, 1, 18), cone = new THREE.ConeGeometry(1, 1, 18), ring = new THREE.TorusGeometry(1, 0.28, 10, 26);
export const soft = (w: number, h: number, d: number, r = 0.08, fine = 2) => new RoundedBoxGeometry(w, h, d, fine, Math.min(r, w / 2, h / 2, d / 2));
export const painted = (rough = 0.7) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough });

const glowMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uTime: { value: 0 }, uLevel: { value: 1 }, uScale: { value: 1 }, uHeight: { value: 800 } },
  vertexShader: `attribute vec3 tint; attribute float size; attribute float phase; uniform float uTime, uScale, uHeight; varying vec3 vTint;
    void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p;
      gl_PointSize = min(420.0, size * uScale * uHeight / max(0.3, -p.z)); vTint = tint * smoothstep(1.2, 4.0, -p.z) * (0.78 + 0.22 * sin(uTime * 2.3 + phase)); }`,
  fragmentShader: `uniform float uLevel; varying vec3 vTint;
    void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float halo = pow(1.0 - d, 2.6) * 0.7; float core = smoothstep(0.2, 0.09, d);
      gl_FragColor = vec4((vTint * halo + mix(vTint, vec3(1.0), 0.35) * core) * uLevel, 1.0);
      #include <colorspace_fragment>
    }`,
});
/** Many small lights in one draw. Each one is a bright dot with a soft halo, so no expensive bloom is needed. */
export class Glow {
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor(parent: THREE.Object3D, list: { at: THREE.Vector3; color: string; size: number }[]) {
    const g = new THREE.BufferGeometry().setFromPoints(list.map((l) => l.at)), c = new THREE.Color();
    g.setAttribute("tint", new THREE.BufferAttribute(new Float32Array(list.flatMap((l) => c.set(l.color).toArray())), 3));
    g.setAttribute("size", new THREE.BufferAttribute(new Float32Array(list.map((l) => l.size)), 1));
    g.setAttribute("phase", new THREE.BufferAttribute(new Float32Array(list.map((_, i) => i * 2.4)), 1));
    this.points = new THREE.Points(g, glowMaterial());
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    parent.add(this.points);
  }
  set(clock: number, height: number, level = 1, scale = 1) {
    const u = this.points.material.uniforms;
    u.uTime.value = clock; u.uHeight.value = height; u.uLevel.value = level; u.uScale.value = scale;
    this.points.visible = level > 0.01;
  }
}
/** Sparks, fire and fireworks: a fixed pool of moving lights. */
export class Sparks extends Glow {
  v: THREE.Vector3[]; life: Float32Array; full: Float32Array; big: Float32Array; next = 0;
  constructor(scene: THREE.Scene, public n = 420) {
    super(scene, Array.from({ length: n }, () => ({ at: new THREE.Vector3(0, -99, 0), color: "#fff", size: 0 })));
    this.v = Array.from({ length: n }, () => new THREE.Vector3());
    this.life = new Float32Array(n); this.full = new Float32Array(n).fill(1); this.big = new Float32Array(n);
  }
  add(p: THREE.Vector3, v: THREE.Vector3, color: string, size: number, life: number) {
    const i = this.next++ % this.n, g = this.points.geometry, c = new THREE.Color(color);
    g.getAttribute("position").setXYZ(i, p.x, p.y, p.z);
    g.getAttribute("tint").setXYZ(i, c.r, c.g, c.b);
    g.getAttribute("tint").needsUpdate = true;
    this.v[i].copy(v); this.life[i] = this.full[i] = life; this.big[i] = size;
  }
  step(dt: number) {
    const pos = this.points.geometry.getAttribute("position"), size = this.points.geometry.getAttribute("size");
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { size.setX(i, 0); continue; }
      this.life[i] -= dt;
      const v = this.v[i];
      v.multiplyScalar(1 - 1.8 * dt); v.y -= 3.2 * dt;
      pos.setXYZ(i, pos.getX(i) + v.x * dt, Math.max(0.05, pos.getY(i) + v.y * dt), pos.getZ(i) + v.z * dt);
      size.setX(i, this.big[i] * Math.sqrt(Math.max(0, this.life[i] / this.full[i])));
    }
    pos.needsUpdate = size.needsUpdate = true;
  }
}

/** A round soft picture: used for light pools and for contact shadows. */
export function softDisc(stops: [number, string][]) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!, f = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([at, color]) => f.addColorStop(at, color));
  g.fillStyle = f;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** One layer of fir branches: a cone with a wavy, drooping rim. */
function branches(waves: number, droop: number) {
  const g = new THREE.ConeGeometry(1, 1, 19, 2, true), p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), low = 0.5 - y, a = Math.atan2(z, x);
    const wave = 1 + Math.cos(a * waves) * 0.13 * low * low, belly = 1 + Math.sin(low * Math.PI) * 0.16;
    p.setXYZ(i, x * wave * belly, y - Math.cos(a * waves) * droop * low * low, z * wave * belly);
  }
  g.computeVertexNormals();
  return g;
}
const TIERS = 4;
const fir = (() => {
  const green = branches(9, 0.12), white = branches(7, 0.2);
  return join(part(tube, "#4c2d1c", [0, 0.35, 0], [0.17, 0.8, 0.17]), ...Array.from({ length: TIERS }, (_, i) => {
    const r = 1.15 - i * 0.25, y = 1.05 + i * 0.72;
    return [part(green, ["#1f5a49", "#23644f", "#286f56", "#2f7d5f"][i], [0, y, 0], [r, 1.15, r], [0, i * 0.5, 0], 0.65), part(white, "#eef0ff", [0, y + 0.24, 0], [r * 0.74, 0.76, r * 0.74], [0, i, 0], 0.22)];
  }).flat());
})();
export const FIR_TOP = 4;

/** A round shape made by turning a line around, like a vase. Points are [radius, height]. */
export const turned = (...line: [number, number][]) => new THREE.LatheGeometry(new THREE.SplineCurve(line.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(36), 32).rotateY(Math.PI);
/** Makes a round shape woolly: many small lumps along its surface. */
export const woolly = (g: THREE.BufferGeometry, size: number, fine: number) => {
  const p = g.getAttribute("position"), n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = size * (Math.sin(x * fine + Math.sin(y * fine * 0.7) * 2) * Math.sin(y * fine * 1.1 + z * fine * 0.5) * Math.cos(z * fine + x * fine * 0.4));
    p.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
};
/** Knitted wool: rows of small V stitches pressed into a shape that still has its picture coordinates. */
export const knit = (g: THREE.BufferGeometry, rows: number, stitches: number, deep: number) => {
  const p = g.getAttribute("position"), n = g.getAttribute("normal"), uv = g.getAttribute("uv");
  for (let i = 0; i < p.count; i++) {
    const v = uv.getY(i) * rows, u = uv.getX(i) * stitches + Math.abs((v % 1) - 0.5) * 1.2, k = deep * (Math.abs(Math.sin(v * Math.PI)) * 0.7 + Math.abs(Math.sin(u * Math.PI)) * 0.6 - 0.6);
    p.setXYZ(i, p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
};
/** A scarf wound twice around a neck of this size, with one end hanging down in front. */
export const scarf = (y: number, r: number, thick: number, long: number) => join(
  part(knit(new THREE.TorusGeometry(r, thick, 14, 90), 6, 34, thick * 0.16), "#c8201f", [0, y, 0], [1, 1, 1.15], [Math.PI / 2 + 0.06, 0, 0.05], 0.25), part(knit(new THREE.TorusGeometry(r * 0.95, thick * 0.94, 14, 90), 6, 32, thick * 0.16), "#d3231f", [0, y + thick * 1.15, 0], [1, 1, 1.1], [Math.PI / 2 - 0.09, 0.05, 0], 0.25),
  part(knit(new THREE.BoxGeometry(r * 0.52, long, thick * 0.7, 10, 24, 2), 12, 4, thick * 0.12), "#d3231f", [r * 0.45, y - long * 0.45, r + thick * 1.35], 1, [-0.13, 0.25, 0.05], 0.2),
  ...Array.from({ length: 6 }, (_, i) => part(new THREE.CapsuleGeometry(r * 0.036, long * 0.14, 2, 6), "#b81a1a", [r * (0.27 + i * 0.083), y - long * 0.99, r + thick * 1.3 + long * 0.08], 1, [-0.1, 0, 0])),
);
/** A stick arm with twig fingers. It starts at 0 and grows upward. */
export const twig = (long: number) => join(part(new THREE.CylinderGeometry(0.026, 0.04, long, 8), "#6b3f22", [0, long / 2, 0]), ...[[-0.5, 0.2], [0, 0.24], [0.55, 0.19]].map(([a, l]) => part(new THREE.CylinderGeometry(0.014, 0.024, l, 7), "#7a4a2a", [-Math.sin(a) * l * 0.45, long + Math.cos(a) * l * 0.42, 0], 1, [0, 0, a])));
/** Built after its character sheet. Arms: -1 is one side, 1 is the other. */
export const snowman = (arms: number[]) => stored(`snowman ${arms}`, () => join(
  part(woolly(turned([0, 0], [0.42, 0.02], [0.6, 0.24], [0.62, 0.48], [0.52, 0.76], [0.44, 0.86], [0.48, 1.0], [0.49, 1.14], [0.41, 1.34], [0.33, 1.43], [0.38, 1.6], [0.4, 1.78], [0.34, 1.97], [0.2, 2.09], [0, 2.12]), 0.007, 23), "#f7f7ff", [0, 0, 0], 1, [0, 0, 0], 0.22),
  scarf(1.32, 0.37, 0.08, 0.62),
  part(new THREE.CapsuleGeometry(0.5, 0.001, 6, 40), "#262130", [0, 2.05, 0], [1, 0.065, 1], [0.05, 0, -0.1]), part(turned([0, 0], [0.33, 0], [0.315, 0.12], [0.33, 0.3], [0.365, 0.46], [0.34, 0.5], [0, 0.5]), "#2c2738", [0, 2.05, 0], 1, [0.05, 0, -0.1], 0.3), part(new THREE.CylinderGeometry(0.328, 0.336, 0.11, 40), "#c8201f", [0.012, 2.14, 0], 1, [0.05, 0, -0.1], 0.2),
  ...[[-0.2, 0.75], [-0.08, 0.2], [-0.24, -0.35]].map(([x, a]) => part(ball, "#2f8a45", [x, 2.2 + a * 0.05, 0.31 - Math.abs(x) * 0.25], [0.11, 0.045, 0.025], [0, -0.4, a])), ...[[-0.15, 2.18], [-0.19, 2.15], [-0.13, 2.13]].map(([x, y]) => part(ball, "#e03028", [x, y, 0.335], 0.028)),
  ...[-1, 1].flatMap((s) => [
    part(ball, "#17131c", [s * 0.145, 1.8, 0.335], [0.058, 0.07, 0.034], [0, s * 0.35, 0], 0), part(ball, "#ffffff", [s * 0.145 - 0.02, 1.828, 0.368], [0.018, 0.022, 0.01], [0, 0, 0], 0), part(ball, "#ffb3b0", [s * 0.225, 1.675, 0.322], [0.066, 0.045, 0.022], [0, s * 0.7, 0], 0),
    part(new THREE.TorusGeometry(0.07, 0.012, 6, 14, 1.6), "#2a2230", [s * 0.15, 1.86, 0.34], 1, [-0.15, s * 0.4, 0.77], 0),
  ]),
  part(turned([0, -0.02], [0.062, 0], [0.056, 0.1], [0.034, 0.24], [0, 0.34]), "#f08022", [0, 1.71, 0.36], 1, [Math.PI / 2 - 0.05, 0, 0], 0.2), part(new THREE.TorusGeometry(0.15, 0.012, 6, 22, 1.7), "#2a2230", [0, 1.72, 0.384], 1, [0.16, 0, Math.PI + 0.72], 0),
  ...[[1.12, 0.49], [0.95, 0.485], [0.62, 0.585], [0.4, 0.625]].map(([y, z]) => part(ball, "#241f2b", [0, y, z - 0.01], [0.048, 0.048, 0.03])),
  ...arms.map((s) => part(twig(0.55), "#6b3f22", [s * 0.42, 1.12, 0], 1, [0, 0, -s * 1.05], 0.3)),
));
/** The roof of a gingerbread house: s is the side, u goes down the slope, v along the ridge, w out of the roof. */
const SLOPE = 0.82, RIDGE = 3.98, DOWN = Math.cos(SLOPE), DROP = Math.sin(SLOPE);
const roofAt = (s: number, u: number, v: number, w: number): Vec => [s * (u * DOWN + w * DROP), RIDGE - u * DROP + w * DOWN, v];
const moved = (g: THREE.BufferGeometry, at: Vec, turn = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(turn).setPosition(...at));
const arch = (w: number, h: number, deep: number, bevel = 0.03) => {
  const s = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [w / 2, h - w / 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false);
  return new THREE.ExtrudeGeometry(s, { depth: deep, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 8 });
};
/** Piped icing along a line. */
const icing = (line: Vec[], r = 0.04, steps = line.length * 3) => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...p))), steps, r, 5), "#fff6ea", [0, 0, 0], 1, [0, 0, 0], 0.08);
/** An icing curl: a tail that rolls up into a spiral. */
const curl = (x: number, y: number, z: number, size: number, way: number, up = 1) => icing(Array.from({ length: 15 }, (_, i): Vec => { const k = i / 14, a = k * 5.6 - 1.2, q = size * (1 - k * 0.78); return [x + way * Math.cos(a) * q, y + up * Math.sin(a) * q * 1.05, z]; }), 0.034, 22);
const windowGlass = (w: number, h: number) => part(arch(w, h, 0.03, 0.01), "#ffc94f", [0, 0, 0], 1, [0, 0, 0], 0.12);
const windowFrame = (w: number, h: number) => {
  const edge: Vec[] = [[-w / 2, 0, 0.05], [-w / 2, h - w / 2, 0.05], ...[2.4, 1.57, 0.74].map((a): Vec => [Math.cos(a) * w * 0.5, h - w / 2 + Math.sin(a) * w * 0.5, 0.05]), [w / 2, h - w / 2, 0.05], [w / 2, 0, 0.05]];
  return join(icing(edge, 0.045), part(soft(0.035, h, 0.05, 0.015, 1), "#fff6ea", [0, h / 2, 0.05]), part(soft(w, 0.035, 0.05, 0.015, 1), "#fff6ea", [0, h * 0.52, 0.05]), part(soft(w + 0.34, 0.15, 0.26, 0.07), "#fbfaff", [0, -0.05, 0.1], 1, [0, 0, 0], 0.15),
    ...[-1, 1].flatMap((s) => [part(soft(0.2, h * 0.86, 0.08, 0.03, 1), "#6d3a22", [s * (w / 2 + 0.16), h * 0.47, 0.04], 1, [0, -s * 0.25, 0]), ...[0.2, 0.4, 0.6, 0.8].map((k) => part(soft(0.15, 0.03, 0.03, 0.01, 1), "#8d5032", [s * (w / 2 + 0.16), h * k * 0.95, 0.085], 1, [0, -s * 0.25, 0]))]));
};
/** Where the windows are: x, y, z, turn, width, height. */
const WINDOWS: [number, number, number, number, number, number][] = [[-1.12, 1.03, 1.11, 0, 0.46, 0.72], [1.12, 1.03, 1.11, 0, 0.46, 0.72], [0, 1.0, -1.11, Math.PI, 0.72, 0.9], [1.71, 1.0, -0.1, Math.PI / 2, 0.62, 0.84], [-1.71, 1.0, -0.1, -Math.PI / 2, 0.62, 0.84]];
/** All the snow on the roof is one smooth shape with drips on its edges and bare tiles in the middle. */
const roofSnow = (() => {
  let kept: THREE.BufferGeometry | undefined;
  const field = (p: P) => {
    let all = 9;
    for (const s of [-1, 1]) {
      const x = p[0] * s, y = p[1] - RIDGE, u = x * DOWN - y * DROP, w = x * DROP + y * DOWN, v = p[2], drip = Math.sin(v * 6.3 + s) * 0.07 + Math.sin(v * 11 + 1) * 0.035;
      const edge = Math.max(-0.25 - u, u - 2.62 - drip, Math.abs(v) - 1.3 - Math.sin(u * 5.4 + s) * 0.05), bare = Math.max(Math.abs(u - 1.28) - 0.6 - Math.sin(v * 5 + s) * 0.09, Math.abs(v) - 0.84 - Math.sin(u * 6) * 0.07);
      all = melt(all, Math.hypot(Math.max(0, Math.max(edge, -bare) + 0.13), Math.max(0, Math.abs(w - 0.12) - 0.015)) - 0.13, 0.12);
    }
    // The little porch roof.
    for (const s of [-1, 1]) { const x = p[0] * s, y = p[1] - 2.42, u = x * 0.8 - y * 0.6, w = x * 0.6 + y * 0.8; all = Math.min(all, Math.hypot(Math.max(0, Math.max(-0.2 - u, u - 1.04 - Math.sin(p[2] * 9 + s) * 0.05, Math.abs(p[2] - 1.42) - 0.42 - Math.sin(u * 9) * 0.035) + 0.09), Math.max(0, Math.abs(w - 0.05) - 0.03)) - 0.09); }
    // And the cap of the chimney.
    return Math.min(all, Math.hypot(Math.max(0, Math.max(Math.abs(p[0] - 1.0), Math.abs(p[2] + 0.55)) - 0.32 - Math.sin(p[0] * 13 + p[2] * 9) * 0.02), Math.max(0, Math.abs(p[1] - 4.42) - 0.03)) - 0.1);
  };
  return () => (kept ??= skin(field, [-2.15, 1.55, -1.6], [2.15, 4.7, 2.05], 0.1, (p) => { const k = 0.86 + 0.14 * smooth(1.8, 3.6, p[1]); return [0.95 * k, 0.945 * k, k]; }).toNonIndexed());
})();
/** A cheap ball for small sweets. */
const bead = new THREE.SphereGeometry(1, 10, 7);
const SWEETS = ["#d92b27", "#f2b92e", "#2f9a48"];
/** The colours of the houses in the garden: wall, roof and door. */
export const HOUSES = [["#b8662a", "#a3541f", "#2f7a3c"], ["#b8662a", "#a3541f", "#b8261f"], ["#a85824", "#93481b", "#2d5a92"], ["#b8662a", "#a3541f", "#2f7a3c"], ["#a85824", "#93481b", "#b8261f"]] as [string, string, string][];
/** A gingerbread house, built after its sheet: front, side and back. The door looks toward +z. */
export const cottage = (wall: string, roof: string, door: string) => stored(`cottage ${wall} ${roof} ${door}`, () => {
  const body = new THREE.Shape([[-1.62, 0.15], [1.62, 0.15], [1.62, 2.12], [0, 3.86], [-1.62, 2.12]].map(([x, y]) => new THREE.Vector2(x, y)));
  const mint = (z: number, turn: number) => moved(join(part(new THREE.CylinderGeometry(0.23, 0.23, 0.1, 24), "#fff6ea", [0, 0, 0], 1, [Math.PI / 2, 0, 0], 0.05), part(new THREE.TorusGeometry(0.22, 0.035, 8, 24), "#fff6ea", [0, 0, 0.03]), ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.047; return part(bead, "#d92b27", [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.05], [0.095, 0.036, 0.016], [0, 0, a + 0.5], 0); })), [0, 3.36, z], turn);
  const cane = (x: number) => join(...Array.from({ length: 15 }, (_, i) => part(new THREE.CylinderGeometry(0.105, 0.105, 0.105, 10, 1, true), i % 2 ? "#fff6ea" : "#d92b27", [x, 0.33 + i * 0.1, 1.68], [1, 1, 1], [0.26, 0, 0.2], 0.05)));
  return join(
    part(soft(3.75, 0.26, 2.75, 0.1), "#a85a24", [0, 0.12, 0.12]), part(soft(1.5, 0.2, 1, 0.09), "#a85a24", [0, 0.1, 1.5]), ...[-1, 1].map((s) => part(soft(1.3, 0.17, 0.75, 0.08), "#fbfaff", [s * 1.27, 0.27, 1.28], 1, [0, 0, 0], 0.12)), part(soft(3.8, 0.17, 0.6, 0.08), "#fbfaff", [0, 0.27, -1.2], 1, [0, 0, 0], 0.12), ...[-1, 1].map((s) => part(soft(0.42, 0.17, 2.5, 0.08), "#fbfaff", [s * 1.78, 0.27, 0], 1, [0, 0, 0], 0.12)),
    part(new THREE.ExtrudeGeometry(body, { depth: 2.06, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3 }), wall, [0, 0, -1.03], 1, [0, 0, 0], 0.3),
    ...[-1, 1].flatMap((s) => [
      part(soft(2.72, 0.14, 2.5, 0.06), "#8a4a24", roofAt(s, 1.27, 0, 0), 1, [0, 0, -s * SLOPE]),
      // Round tiles, each row a little over the row below it.
      ...[0, 1, 2, 3].flatMap((k) => Array.from({ length: 5 + (k % 2) }, (_, i) => part(new THREE.CylinderGeometry(0.235, 0.225, 0.07, 12), k % 2 ? roof : "#b5642c", roofAt(s, 1.98 - k * 0.36, (i - (4 + (k % 2)) / 2) * 0.4, 0.1), [1.15, 1, 1], [0, 0, -s * (SLOPE - 0.14)], 0.25))),
      ...[1.19, -1.19].flatMap((z) => Array.from({ length: 8 }, (_, i) => { const u = 0.62 + i * 0.27, p = roofAt(s, u, z, -0.14); return part(bead, SWEETS[(i + (s > 0 ? 1 : 0)) % 3], p, 0.105, [0, 0, 0], 0.25); })),
      ...Array.from({ length: 8 }, (_, i) => part(bead, SWEETS[i % 3], [s * 1.8, 2.06, -1.02 + i * 0.29], 0.105, [0, 0, 0], 0.25)),
      // Icing on the front, the back and the corners.
      curl(s * 0.62, 2.72, 1.1, 0.2, -s), curl(s * 0.62, 2.72, -1.1, 0.2, -s), curl(s * 1.25, 2.02, -1.1, 0.18, -s), icing([[s * 1.4, 1.95, -1.1], [s * 1.47, 1.5, -1.1], [s * 1.32, 1.1, -1.1], [s * 1.46, 0.7, -1.1], [s * 1.28, 0.55, -1.1]]), curl(s * 1.12, 0.62, 1.1, 0.14, s, -1),
      icing([[s * 0.76, 1.87, 1.1], [s * 1.12, 2.02, 1.1], [s * 1.46, 1.85, 1.1]]), icing([[s * 0.12, 2.5, -1.1], [s * 0.2, 2.75, -1.1], [s * 0.38, 2.86, -1.1]]), icing([[s * 1.655, 0.35, 1.07], [s * 1.655, 1.2, 1.07], [s * 1.655, 2.05, 1.07]], 0.05), icing([[s * 1.655, 0.35, -1.07], [s * 1.655, 1.2, -1.07], [s * 1.655, 2.05, -1.07]], 0.05),
      icing([[s * 1.68, 1.75, 0.55], [s * 1.68, 1.9, 0.75], [s * 1.68, 1.55, 0.83], [s * 1.68, 1.1, 0.74], [s * 1.68, 0.7, 0.82], [s * 1.68, 0.5, 0.65]]),
      cane(s * 0.63), part(soft(1.1, 0.1, 0.8, 0.04), "#a85a24", [s * 0.41, 2.09, 1.42], 1, [0, 0, -s * 0.6435]),
      part(woolly(new THREE.SphereGeometry(0.3, 14, 10), 0.03, 24), "#2f7a3c", [s * 1.42, 0.42, 1.5], [1, 0.85, 0.85], [0, 0, 0], 0.5), ...Array.from({ length: 6 }, (_, i) => part(bead, "#d2452f", [s * 1.42 + Math.cos(i * 1.9) * 0.2, 0.44 + Math.sin(i * 2.7) * 0.13, 1.71 + (i % 2) * 0.03], 0.035)),
    ]),
    icing([[0, 2.42, -1.1], [0, 2.7, -1.1], [0, 2.95, -1.1]]), mint(1.1, 0), mint(-1.1, Math.PI), roofSnow(),
    // The chimney is made of single bricks.
    part(soft(0.62, 1.5, 0.62, 0.04), "#7e4322", [1.0, 3.62, -0.55]), ...Array.from({ length: 6 }, (_, k) => [-0.5, 0.5].flatMap((i) => [0, 1, 2, 3].map((q) => { const o = (i + (k % 2 ? 0.16 : -0.16)) * 0.34, a = q * 1.5708; return part(soft(0.31, 0.19, 0.08, 0.025, 1), k % 2 === 0 ? "#b5622e" : "#a65627", [1.0 + Math.sin(a) * 0.32 + Math.cos(a) * o, 3.05 + k * 0.22, -0.55 + Math.cos(a) * 0.32 - Math.sin(a) * o], 1, [0, a, 0]); }))).flat(),
    part(arch(1.02, 1.62, 0.06), "#7a4222", [0, 0.24, 1.06]), part(arch(0.84, 1.5, 0.08), door, [0, 0.24, 1.1]), ...[-0.21, 0, 0.21].map((x) => part(soft(0.02, 1.2, 0.03, 0.008, 1), "#1c4a26", [x, 0.86, 1.205])), part(bead, "#f2b92e", [0.3, 0.95, 1.27], 0.07),
    part(woolly(new THREE.TorusGeometry(0.19, 0.06, 7, 20), 0.018, 40), "#256b35", [0, 1.32, 1.25]), ...[-1, 1].map((s) => part(bead, "#d92b27", [s * 0.09, 1.5, 1.32], [0.09, 0.055, 0.035], [0, 0, s * 0.4])), part(bead, "#d92b27", [0, 1.49, 1.34], 0.04), ...Array.from({ length: 6 }, (_, i) => part(bead, "#e8453a", [Math.sin(i * 1.05 + 0.5) * 0.19, 1.32 - Math.cos(i * 1.05 + 0.5) * 0.19, 1.31], 0.024)),
    part(new THREE.TorusGeometry(0.28, 0.05, 9, 30), "#fff6ea", [0, 2.62, 1.12]), ...[0, Math.PI / 2].map((a) => part(soft(0.04, 0.52, 0.05, 0.015, 1), "#fff6ea", [0, 2.62, 1.13], 1, [0, 0, a])),
    ...WINDOWS.map(([x, y, z, a, w, h]) => moved(windowFrame(w, h), [x, y, z], a)),
  );
});
export const panes = () => join(...WINDOWS.map(([x, y, z, a, w, h]) => moved(windowGlass(w, h), [x, y, z], a)), part(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 24), "#ffc94f", [0, 2.62, 1.09], 1, [Math.PI / 2, 0, 0], 0));

const parcel = (a: string, b: string) => join(part(soft(1, 1, 1, 0.05), a, [0, 0.5, 0]), part(soft(0.2, 1.03, 1.03, 0.03), b, [0, 0.5, 0]), part(soft(1.03, 1.03, 0.2, 0.03), b, [0, 0.5, 0]), ...[-1, 1].map((s) => part(ring, b, [s * 0.2, 1.12, 0], [0.18, 0.11, 0.2], [0, 0, s * 0.5])), part(ball, b, [0, 1.09, 0], 0.09));
const fence = join(part(soft(0.26, 1.25, 0.26, 0.07, 1), "#8c3a28", [0, 0.6, 0]), part(soft(0.36, 0.16, 0.36, 0.08, 1), "#f3f3ff", [0, 1.28, 0]), ...[0.45, 0.92].map((y) => part(soft(3.05, 0.17, 0.12, 0.05, 1), "#a84a30", [1.45, y, 0])), part(soft(2.9, 0.09, 0.16, 0.04, 1), "#f3f3ff", [1.45, 1.03, 0]));
const lantern = join(part(soft(0.34, 0.07, 0.34, 0.03), "#e0a53a", [0, 0, 0]), part(cone, "#c4281f", [0, 0.56, 0], [0.3, 0.24, 0.3]), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => part(tube, "#e0a53a", [x * 0.13, 0.22, z * 0.13], [0.018, 0.42, 0.018]))));

/** A toy train. Its nose points to +x. */
const wheels = (xs: number[], r: number) => xs.flatMap((x) => [-1, 1].flatMap((s) => [part(tube, "#2a2238", [x, r, s * 0.46], [r, 0.12, r], [Math.PI / 2, 0, 0]), part(tube, "#edb23c", [x, r, s * 0.5], [r * 0.55, 0.12, r * 0.55], [Math.PI / 2, 0, 0])]));
const engine = join(
  part(soft(2.5, 0.22, 0.95), "#2a2238", [0, 0.5, 0]), part(tube, "#c9302a", [0.4, 1.0, 0], [0.42, 1.5, 0.42], [0, 0, Math.PI / 2], 0.2), ...[-0.1, 0.45, 1.0].map((x) => part(tube, "#edb23c", [x, 1.0, 0], [0.435, 0.07, 0.435], [0, 0, Math.PI / 2])),
  part(ball, "#edb23c", [1.16, 1.0, 0], [0.12, 0.34, 0.34]), part(soft(0.9, 1.25, 0.98), "#2f7a55", [-0.78, 1.2, 0], 1, [0, 0, 0], 0.2), part(soft(1.12, 0.14, 1.2), "#c9302a", [-0.78, 1.9, 0]), part(soft(1.02, 0.12, 1.1), "#f3f3ff", [-0.78, 2.0, 0]),
  part(tube, "#2a2238", [0.85, 1.6, 0], [0.13, 0.5, 0.13]), part(cone, "#edb23c", [0.85, 1.9, 0], [0.24, 0.3, 0.24], [Math.PI, 0, 0]), part(ball, "#edb23c", [0.3, 1.44, 0], 0.15), part(cone, "#c9302a", [1.35, 0.35, 0], [0.42, 0.5, 0.42], [0, 0, -Math.PI / 2]), ...wheels([-0.8, 0, 0.75], 0.32),
);
const wagon = (color: string, load: THREE.BufferGeometry[]) => join(part(soft(1.9, 0.65, 0.95), color, [0, 0.78, 0], 1, [0, 0, 0], 0.25), part(soft(2, 0.1, 1.04), "#edb23c", [0, 1.1, 0]), part(soft(0.5, 0.1, 0.14), "#2a2238", [1.15, 0.5, 0]), ...load, ...wheels([-0.55, 0.55], 0.27));
const box = (x: number, c: string, s: number) => [part(soft(s, s, s, 0.05), c, [x, 1.1 + s / 2, 0]), part(soft(0.12, s + 0.02, s + 0.02, 0.02), "#fff0d8", [x, 1.1 + s / 2, 0])];
export const TRAIN = [engine, wagon("#c9302a", [...box(-0.45, "#2f8a57", 0.7), ...box(0.42, "#edb23c", 0.6)]), wagon("#2f7a55", [part(ball, "#f4f4ff", [0, 1.1, 0], [0.8, 0.42, 0.42])]), wagon("#3d63b8", [...box(-0.4, "#c9302a", 0.6), ...box(0.4, "#8450ae", 0.75)]), wagon("#c9302a", [part(cone, "#2e7f61", [0, 1.55, 0], [0.46, 0.95, 0.46]), part(cone, "#2e7f61", [0, 1.95, 0], [0.34, 0.75, 0.34]), part(ball, "#edb23c", [0, 2.36, 0], 0.09)])];
const RAIL = 28.1;
export const FIRE_SPOT = new THREE.Vector3(-14.5, 0, 9.5);
const campfire = join(
  ...Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * 6.283; return part(ball, "#8d8798", [Math.sin(a) * 0.85, 0.12, Math.cos(a) * 0.85], [0.24, 0.2, 0.22]); }), ...[0, 1, 2, 3, 4].map((i) => part(tube, "#5a3320", [Math.sin(i * 1.257) * 0.22, 0.42, Math.cos(i * 1.257) * 0.22], [0.1, 1, 0.1], [Math.cos(i * 1.257) * -0.5, 0, Math.sin(i * 1.257) * 0.5])),
  ...[0.4, 2.3, 4.2].flatMap((a) => [part(tube, "#7a4a2c", [Math.sin(a) * 2.3, 0.28, Math.cos(a) * 2.3], [0.3, 1.7, 0.3], [0, a, Math.PI / 2]), part(ball, "#f3f3ff", [Math.sin(a) * 2.3, 0.5, Math.cos(a) * 2.3], [0.8, 0.12, 0.26], [0, a, 0])]),
);
/** The chair by the fire. From here you see the fire, and the present behind it. */
export const SEAT = FIRE_SPOT.clone().add(FIRE_SPOT.clone().normalize().multiplyScalar(2.9)), SEAT_YAW = Math.atan2(FIRE_SPOT.x, FIRE_SPOT.z);
const chair = join(
  part(soft(1.05, 0.2, 0.95, 0.08), "#7a4a2c", [0, 0.42, 0]), part(soft(0.92, 0.2, 0.86, 0.1), "#c9302a", [0, 0.56, 0.03], 1, [0, 0, 0], 0.25), part(soft(1.05, 1.3, 0.16, 0.08), "#7a4a2c", [0, 1.02, -0.46], 1, [-0.18, 0, 0]), part(soft(0.86, 0.95, 0.2, 0.1), "#c9302a", [0, 1.08, -0.37], 1, [-0.18, 0, 0], 0.25), part(soft(1.1, 0.12, 0.24, 0.06), "#f3f3ff", [0, 1.68, -0.57]),
  ...[-1, 1].flatMap((s) => [part(soft(0.18, 0.12, 0.98, 0.05), "#8f5a36", [s * 0.56, 0.86, 0.02]), ...[-0.36, 0.4].map((z) => part(soft(0.13, 0.86, 0.13, 0.04), "#6b3f26", [s * 0.52, 0.43, z]))]),
  // A plaid blanket over one arm.
  part(soft(0.3, 0.05, 0.6, 0.02), "#2f7a55", [0.57, 0.94, 0.08]), part(soft(0.05, 0.55, 0.6, 0.02), "#2f7a55", [0.7, 0.68, 0.08]), ...[-0.12, 0.12].map((z) => part(soft(0.06, 0.56, 0.05, 0.01), "#f2c14b", [0.705, 0.68, 0.08 + z])),
);
const hut = join(part(soft(3, 2, 2.6, 0.1, 1), "#8a4a36", [0, 1, 0]), ...[-1, 1].map((s) => part(soft(2.4, 0.4, 3.1, 0.15, 1), "#eceaff", [s * 0.85, 2.55, 0], 1, [0, 0, -s * 0.75], 0.15)), part(soft(0.5, 1.2, 0.5, 0.05, 1), "#6e3a30", [0.8, 3.2, -0.3]));

const LIGHTS = ["#ffcf6b", "#ff6a55", "#7dffa0", "#6fc4ff", "#ff9be0"];
/** Lights wound around a fir of this size. */
const wind = (x: number, y: number, z: number, scale: number, n: number, size: number) => Array.from({ length: n }, (_, i) => {
  const t = (i + 0.5) / n, up = 0.75 + t * 2.75, tier = Math.min(TIERS - 1, Math.floor((up - 0.5) / 0.72)), inTier = (up - 0.5 - tier * 0.72) / 1.1, a = i * 2.05;
  const r = (1.15 - tier * 0.25) * Math.max(0.12, 1 - inTier) * 1.12;
  return { at: new THREE.Vector3(x + Math.cos(a) * r * scale, y + up * scale, z + Math.sin(a) * r * scale), color: LIGHTS[i % LIGHTS.length], size };
});
export const BIG_TREE = new THREE.Vector3(-18, 0, -26), BIG_SCALE = 5.2;
export const STAR_SPOT = BIG_TREE.clone().add(new THREE.Vector3(0, FIR_TOP * BIG_SCALE + 0.3, 0));

const homes = [{ x: -35.5, z: -10, s: 2.7 }, { x: 7.5, z: -37.5, s: 3.1 }, { x: 34.5, z: -14, s: 2.8 }, { x: 24.5, z: 28, s: 2.7 }, { x: -26, z: 26.5, s: 2.7 }];
/** Hills start outside the fence, so walking stays flat. */
const slope = (x: number, z: number) => {
  const r = Math.hypot(x, z), w = Math.sin(x * 0.19 + 1.3) * Math.cos(z * 0.23) + Math.sin(x * 0.07 - z * 0.11) * 0.9;
  return smooth(27, 37, r) * (0.9 + w * 0.9) + smooth(42, 90, r) * 6 + Math.sin(x * 0.55) * Math.sin(z * 0.47 + 1) * 0.05 * smooth(8, 12, r);
};
/** Every house stands on its own flat piece of ground, or one side of it would hang in the air. */
const hill = (x: number, z: number) => homes.reduce((y, h) => y + (slope(h.x, h.z) - y) * smooth(h.s * 4, h.s * 2.9, Math.hypot(h.x - x, h.z - z)), slope(x, z));

const CALM = new THREE.Color("#3b3668"), RAGE = new THREE.Color("#5e1f2c");
/** Santa sits on the other side of the fire. */
export const SANTA_SPOT = FIRE_SPOT.clone().add(new THREE.Vector3(FIRE_SPOT.z, 0, -FIRE_SPOT.x).normalize().multiplyScalar(3.3));
const V3 = (x: number, z: number) => new THREE.Vector3(x, 0, z);
export function buildWorld(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  // A phone gets less snow and softer shadows.
  const random = seeded(77), small = matchMedia("(pointer: coarse)").matches;
  scene.fog = new THREE.Fog("#3b3668", 34, 120);
  // One soft cloud picture that repeats without a seam. The sky reads it several times.
  const SOFT = 256, puffs = new Uint8Array(SOFT * SOFT);
  const grids = [4, 8, 16, 32, 64].map((n) => ({ n, v: Array.from({ length: n * n }, random) }));
  for (let i = 0; i < puffs.length; i++) {
    let sum = 0, size = 0.5;
    for (const { n, v } of grids) {
      const x = ((i % SOFT) / SOFT) * n, y = (Math.floor(i / SOFT) / SOFT) * n, ix = Math.floor(x), iy = Math.floor(y), fx = (x - ix) ** 2 * (3 - 2 * (x - ix)), fy = (y - iy) ** 2 * (3 - 2 * (y - iy));
      const at = (a: number, b: number) => v[(a % n) + (b % n) * n], top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * fx, low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * fx;
      sum += (top + (low - top) * fy) * size;
      size /= 2;
    }
    puffs[i] = sum * 255;
  }
  const clouds = new THREE.DataTexture(puffs, SOFT, SOFT, THREE.RedFormat);
  clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping;
  clouds.minFilter = clouds.magFilter = THREE.LinearFilter;
  clouds.needsUpdate = true;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 40, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 }, uAurora: { value: 0 }, uAngry: { value: 0 }, uSoft: { value: clouds } },
    vertexShader: "varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 vDir; uniform float uTime, uAurora, uAngry; uniform sampler2D uSoft;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
      float ridge(float a, float f, float s) { return abs(sin(a * f + s)) * 0.55 + abs(sin(a * f * 2.3 + s * 2.0)) * 0.3 + abs(sin(a * f * 5.1 + s)) * 0.15; }
      vec3 stars(vec2 p, float many, float size) { vec2 id = floor(p); float n = hash(id); vec2 o = vec2(hash(id + 7.0), hash(id + 13.0)) * 0.6 + 0.2;
        float glow = smoothstep(size, 0.0, length(fract(p) - o)), blink = 0.55 + 0.45 * sin(uTime * (1.0 + n * 3.0) + n * 900.0);
        return step(many, n) * glow * glow * blink * mix(vec3(0.7, 0.82, 1.0), vec3(1.0, 0.86, 0.7), hash(id + 3.0)); }
      void main() { vec3 d = normalize(vDir); float h = d.y, a = atan(d.x, d.z);
        // Warm at the ground, violet in the middle, deep blue on top.
        vec3 c = mix(vec3(0.14, 0.075, 0.27), vec3(0.012, 0.022, 0.095), smoothstep(0.1, 0.72, h));
        c = mix(vec3(0.62, 0.24, 0.27), c, smoothstep(-0.03, 0.27, h));
        vec2 flat_ = d.xz / (max(h, 0.0) + 0.32);
        float clear = smoothstep(0.12, 0.36, h);
        // The Milky Way.
        float way = dot(d, normalize(vec3(0.62, -0.35, 0.7))), dust = texture2D(uSoft, flat_ * 0.55).r;
        float milk = exp(-way * way * 22.0) * clear;
        c += milk * (0.35 + dust) * mix(vec3(0.16, 0.1, 0.34), vec3(0.3, 0.24, 0.42), dust) * 0.62;
        c += stars(flat_ * 26.0, 0.9 - milk * 0.25, 0.11) * clear * 0.9 + stars(flat_ * 9.0 + 4.0, 0.93, 0.075) * clear * 1.9;
        // A falling star every few seconds, each time somewhere else.
        float turn = floor(uTime / 6.0), t = fract(uTime / 6.0) * 7.0; vec2 from = vec2(hash(vec2(turn, 1.0)), hash(vec2(turn, 2.0))) * 2.4 - 1.2, way2 = normalize(vec2(hash(vec2(turn, 3.0)) - 0.5, 0.45)), r = flat_ - from - way2 * t * 1.3;
        float along = dot(r, way2), wide = abs(dot(r, vec2(-way2.y, way2.x)));
        c += smoothstep(0.011, 0.0, wide) * smoothstep(-0.42, 0.0, along) * step(along, 0.0) * smoothstep(1.0, 0.6, t) * clear * vec3(1.0, 0.95, 0.85) * 1.5;
        // Curtains of northern light. They grow when the big tree is lit.
        float bend = texture2D(uSoft, vec2(a * 0.32, uTime * 0.006)).r, fold = texture2D(uSoft, vec2(a * 1.9 + bend, uTime * 0.017)).r;
        float foot = 0.2 + bend * 0.34, lift = h - foot, curtain = smoothstep(0.0, 0.035, lift) * exp(-max(lift, 0.0) * 6.5);
        c += curtain * smoothstep(0.3, 0.75, fold) * (0.42 + uAurora * 0.75) * mix(vec3(0.07, 0.8, 0.46), vec3(0.42, 0.16, 0.85), smoothstep(0.03, 0.26, lift));
        // The moon, with a wide halo and grey seas.
        vec3 m = normalize(vec3(0.5, 0.42, -0.75)); float k = dot(d, m);
        vec3 side = normalize(cross(m, vec3(0.0, 1.0, 0.0))); vec2 face = vec2(dot(d, side), dot(d, cross(side, m))) * 20.0;
        float halo = pow(max(k, 0.0), 260.0) * 0.34 * smoothstep(0.99895, 0.9986, k) + pow(max(k, 0.0), 26.0) * 0.17;
        // Slow clouds, bright near the moon.
        vec2 drift = flat_ * 0.21 + uTime * vec2(0.0042, 0.0016); float cloud = texture2D(uSoft, drift + texture2D(uSoft, drift * 2.7).r * 0.09).r;
        float thick = smoothstep(0.5, 0.74, cloud) * smoothstep(0.03, 0.2, h);
        vec3 ball = vec3(0.86, 0.78, 0.62) * (1.0 - 0.42 * smoothstep(0.42, 0.66, texture2D(uSoft, face * 0.13 + 0.3).r)) * (1.0 - 0.16 * dot(face, face));
        c = mix(c, ball, smoothstep(0.9988, 0.99895, k)); c += halo * vec3(0.72, 0.62, 0.9);
        vec3 lit = mix(vec3(0.17, 0.115, 0.25), vec3(0.42, 0.2, 0.28), smoothstep(0.35, 0.05, h)) + vec3(0.75, 0.66, 0.78) * pow(max(k, 0.0), 14.0) * 0.6;
        c = mix(c, lit, thick * 0.72);
        // Two rows of mountains with snow on the tops.
        float far = 0.055 + ridge(a, 3.0, 0.4) * 0.11, close = 0.03 + ridge(a, 4.0, 2.0) * 0.065, crag = texture2D(uSoft, vec2(a * 2.5, h * 5.0)).r;
        vec3 rock = mix(vec3(0.15, 0.1, 0.23), vec3(0.4, 0.33, 0.52), smoothstep(0.045, 0.0, far - h) * step(0.45, crag + (h - 0.09) * 2.0));
        c = mix(c, rock, smoothstep(0.002, -0.002, h - far)); c = mix(c, vec3(0.085, 0.07, 0.165), smoothstep(0.002, -0.002, h - close));
        // An angry present turns the night red, with slow lightning in the clouds.
        float lum = dot(c, vec3(0.4, 0.45, 0.35)), flash = pow(max(0.0, sin(uTime * 0.9) * sin(uTime * 2.3 + 1.0)), 24.0);
        c = mix(c, vec3(0.2, 0.012, 0.02) * (1.3 - h) + lum * vec3(1.5, 0.42, 0.3) + flash * thick * vec3(0.9, 0.25, 0.2), uAngry * 0.88);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  scene.add(sky);

  scene.add(new THREE.HemisphereLight("#a9b6ee", "#e08a58", 1.0));
  const lamp = new THREE.DirectionalLight("#ffdcae", 2.8);
  lamp.position.set(14, 23, 27);
  lamp.castShadow = true;
  lamp.shadow.mapSize.setScalar(small ? 1024 : 2048);
  lamp.shadow.normalBias = 0.06;
  lamp.shadow.radius = 5;
  Object.assign(lamp.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, far: 80 });
  const moon = new THREE.DirectionalLight("#7f8cff", 1.1);
  moon.position.set(12, 10, -18);
  scene.add(lamp, moon);

  // Shiny things reflect this small picture of the garden.
  const studio = new THREE.Scene();
  studio.background = new THREE.Color("#2c2748");
  for (const [x, y, z, c, s] of [[6, 3, 5, "#ffb45e", 2], [-6, 2, 4, "#ffb45e", 1.7], [0, 6, 7, "#fff0d0", 1.8], [4, 4, -7, "#7f8cff", 2.4], [-7, 5, -4, "#ff7a55", 1.6]] as const) {
    const m = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(5) }));
    m.position.set(x, y, z);
    m.scale.setScalar(s);
    studio.add(m);
  }
  const maker = new THREE.PMREMGenerator(renderer), shine = maker.fromScene(studio, 0.04).texture;
  maker.dispose();

  const posts = Array.from({ length: 15 }, (_, i) => { const a = 0.3 + (i / 15) * Math.PI * 2, r = 21 + (i % 3) * 1.3; return { x: Math.sin(a) * r, z: Math.cos(a) * r, a }; });
  // Lantern light is painted on the snow. It costs nothing, however many lanterns there are.
  const pools = document.createElement("canvas"), SPAN = 130;
  pools.width = pools.height = 1024;
  const g = pools.getContext("2d")!, spot = (x: number, z: number, r: number, color: string) => {
    const px = (x / SPAN + 0.5) * 1024, py = (z / SPAN + 0.5) * 1024, pr = (r / SPAN) * 1024, f = g.createRadialGradient(px, py, 0, px, py, pr);
    f.addColorStop(0, color); f.addColorStop(0.3, color + "88"); f.addColorStop(1, color + "00");
    g.fillStyle = f;
    g.fillRect(px - pr, py - pr, pr * 2, pr * 2);
  };
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 1024);
  g.globalCompositeOperation = "lighter";
  posts.forEach((p) => spot(p.x, p.z, 8.5, "#c98d38"));
  homes.forEach((h) => { const l = Math.hypot(h.x, h.z), k = 1 - (h.s * 2.2) / l; spot(h.x * k, h.z * k, 10, "#b87a30"); });
  spot(FIRE_SPOT.x, FIRE_SPOT.z, 9, "#ff8a30");
  const poolMap = new THREE.CanvasTexture(pools);
  poolMap.colorSpace = THREE.SRGBColorSpace;
  poolMap.flipY = false;
  // Trodden paths with footprints, drawn from above. The same picture presses them into the snow.
  const trod = document.createElement("canvas"), DOT = 2048 / SPAN;
  trod.width = trod.height = 2048;
  const p2 = trod.getContext("2d")!;
  p2.fillStyle = "#fff";
  p2.fillRect(0, 0, 2048, 2048);
  p2.setTransform(DOT, 0, 0, DOT, 1024, 1024);
  p2.lineCap = "round";
  const ways: [number, number][][] = [...homes.map((h): [number, number][] => { const l = Math.hypot(h.x, h.z), at = (r: number, a: number): [number, number] => [(h.x / l) * r + (h.z / l) * a, (h.z / l) * r - (h.x / l) * a]; return [at(l - h.s * 1.9, 0), at(22, 1.5), at(15, -1.2), at(9, 0)]; }), [[FIRE_SPOT.x, FIRE_SPOT.z], [-11, 6], [-8.5, 3]], [[0, 24], [0.8, 18], [-0.5, 12], [0, 8]]];
  const curves = [...ways.map((w) => new THREE.CatmullRomCurve3(w.map(([x, z]) => V3(x, z)))), new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => V3(Math.sin(i * 0.2618) * (9.4 + (i % 3) * 0.3), Math.cos(i * 0.2618) * (9.4 + (i % 2) * 0.4))), true)];
  for (const [wide, color] of [[2.6, "#eceaf5"], [2, "#dcdaec"], [1.3, "#cfcde3"]] as const) for (const c of curves) {
    p2.strokeStyle = color; p2.lineWidth = wide; p2.beginPath();
    c.getSpacedPoints(80).forEach((p, i) => (i ? p2.lineTo(p.x, p.z) : p2.moveTo(p.x, p.z)));
    p2.stroke();
  }
  p2.fillStyle = "#a3a1c4";
  for (const c of curves) for (const line of [-0.55, 0.5]) { const n = Math.floor(c.getLength() / 0.42); for (let i = 0; i < n; i++) {
    const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), s = line + (i % 2 ? 0.16 : -0.16) + (random() - 0.5) * 0.14;
    p2.beginPath(); p2.ellipse(p.x - d.z * s, p.z + d.x * s, 0.17, 0.09, Math.atan2(d.z, d.x) + (random() - 0.5) * 0.4, 0, 7); p2.fill();
  } }
  const trodMap = new THREE.CanvasTexture(trod);
  trodMap.colorSpace = THREE.SRGBColorSpace;
  trodMap.flipY = false;
  trodMap.anisotropy = 8;
  const land = new THREE.PlaneGeometry(260, 260, small ? 100 : 140, small ? 100 : 140).rotateX(-Math.PI / 2), lp = land.getAttribute("position"), uv = land.getAttribute("uv");
  for (let i = 0; i < lp.count; i++) { lp.setY(i, hill(lp.getX(i), lp.getZ(i))); uv.setXY(i, lp.getX(i) / SPAN + 0.5, lp.getZ(i) / SPAN + 0.5); }
  land.computeVertexNormals();
  const snowMat = new THREE.MeshStandardMaterial({ color: "#dcdcee", map: trodMap, bumpMap: trodMap, bumpScale: 5, roughness: 0.95, emissive: "#ffffff", emissiveMap: poolMap });
  snowMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vLand;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLand = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 vLand;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.98, 78.23))) * 43758.54); }
      float lump(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`)
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat near = smoothstep(26.0, 4.0, length(vViewPosition));\ndiffuseColor.rgb *= 0.82 + 0.12 * lump(vLand.xz * 0.35) + 0.08 * lump(vLand.xz * vec2(0.5, 1.7)) + (lump(vLand.xz * 14.0) - 0.5) * 0.1 * near;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      vec2 grain = vLand.xz * 26.0; float pick = hash(floor(grain));
      totalEmissiveRadiance += near * step(0.985, pick) * smoothstep(0.3, 0.05, length(fract(grain) - 0.5)) * pow(0.5 + 0.5 * sin(pick * 900.0 + dot(normalize(vViewPosition), vec3(90.0, 40.0, 70.0))), 6.0) * vec3(1.1, 0.95, 0.8);`);
  };
  const ground = new THREE.Mesh(land, snowMat);
  ground.receiveShadow = true;
  scene.add(ground);

  const crowd = (geo: THREE.BufferGeometry, mat: THREE.Material, list: { x: number; y?: number; z: number; s?: number; a?: number }[], shadow = true) => {
    const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
    list.forEach((o, i) => { d.position.set(o.x, o.y ?? hill(o.x, o.z), o.z); d.rotation.y = o.a ?? 0; d.scale.setScalar(o.s ?? 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    // A single thing, like a house, is skipped while it is out of view.
    m.frustumCulled = list.length === 1;
    scene.add(m);
    return m;
  };
  const paint = painted();
  const free = (x: number, z: number, r: number) => homes.every((h) => Math.hypot(h.x - x, h.z - z) > r + h.s * 2) && Math.hypot(BIG_TREE.x - x, BIG_TREE.z - z) > 8;
  const trees = Array.from({ length: 110 }, () => { const a = random() * 6.283, r = 33.5 + Math.pow(random(), 1.2) * 36; return { x: Math.sin(a) * r, z: Math.cos(a) * r, s: 1.7 + random() * 1.5, a: random() * 6 }; }).filter((t, i) => free(t.x, t.z, 2) && (!small || i % 5 < 3));
  // Only the ground inside the fence shows shadows clearly, so the forest casts none.
  crowd(fir, paint, [...trees, { x: BIG_TREE.x, z: BIG_TREE.z, y: 0, s: BIG_SCALE, a: 1 }], false);
  // A village up in the hills, far away.
  const huts = Array.from({ length: 16 }, (_, i) => { const a = i * 0.39 + (random() - 0.5) * 0.25, r = 62 + random() * 14; return { x: Math.sin(a) * r, z: Math.cos(a) * r, a: a + Math.PI + (random() - 0.5), s: 1.5 + random() * 0.6 }; });
  crowd(hut, paint, huts, false);
  // The toy train runs around the fence.
  const metal = new THREE.MeshStandardMaterial({ color: "#8f8ba6", metalness: 0.7, roughness: 0.35, envMap: shine });
  for (const r of [RAIL - 0.42, RAIL + 0.42]) { const rail = new THREE.Mesh(new THREE.TorusGeometry(r, 0.055, 6, 160).rotateX(Math.PI / 2), metal); rail.position.y = 0.16; scene.add(rail); }
  crowd(part(soft(0.3, 0.1, 1.5, 0.03, 1), "#6b4030", [0, 0, 0]), paint, Array.from({ length: 150 }, (_, i) => { const a = (i / 150) * 6.283; return { x: Math.sin(a) * RAIL, z: Math.cos(a) * RAIL, y: 0.08, a }; }), false);
  const train = TRAIN.map((g) => { const m = new THREE.Mesh(g, paint); m.castShadow = true; scene.add(m); return m; });
  const seat = new THREE.Mesh(chair, paint);
  seat.position.copy(SEAT); seat.rotation.y = SEAT_YAW + Math.PI; seat.castShadow = seat.receiveShadow = true;
  scene.add(seat);
  crowd(campfire, paint, [{ x: FIRE_SPOT.x, z: FIRE_SPOT.z, y: 0 }]);
  const RING = 54;
  crowd(fence, paint, Array.from({ length: RING }, (_, i) => { const a = (i / RING) * 6.283; return { x: Math.sin(a) * 26.2, z: Math.cos(a) * 26.2, a: a + Math.PI / RING, y: 0 }; }));
  crowd(snowman([-1, 1]), paint, [{ x: 15, z: -18, s: 1.7, a: -0.7 }, { x: -20, z: 11, s: 1.5, a: 2.1 }, { x: 17.6, z: -16.2, s: 1.2, a: -0.9 }]);
  [["#2f8a57", "#f2c14b"], ["#c9302a", "#fff0d8"], ["#3d63b8", "#f2c14b"], ["#f1e4cc", "#c9302a"]].forEach(([a, b], k) => crowd(parcel(a, b), paint, posts.filter((_, i) => i % 4 === k).map((p, i) => ({ x: p.x * 0.96 + (i % 2 ? 1.2 : -1.1), z: p.z * 0.96, a: k + i, s: 0.95 + ((i + k) % 3) * 0.3, y: 0 }))));
  crowd(ball, new THREE.MeshStandardMaterial({ color: "#d3cfee", roughness: 0.95 }), Array.from({ length: 20 }, (_, i) => { const a = i * 2.4, r = 22.4 + (i % 3); return { x: Math.sin(a) * r, z: Math.cos(a) * r, y: -0.55, s: 1.1 + (i % 4) * 0.3 }; }));
  homes.forEach((h, i) => {
    const y = hill(h.x, h.z) - 0.15, a = Math.atan2(-h.x, -h.z);
    crowd(cottage(...HOUSES[i]), paint, [{ ...h, y, a }], false);
    crowd(panes(), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(1.5, 1.25, 1) }), [{ ...h, y, a }], false);
  });

  const hook = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 1.4, 0], [0, 3, 0], [0.1, 3.7, 0], [0.55, 4.1, 0], [1.05, 3.8, 0], [1.15, 3.3, 0]].map((p) => new THREE.Vector3(...(p as Vec))));
  const stripes = document.createElement("canvas");
  stripes.width = stripes.height = 128;
  const st = stripes.getContext("2d")!;
  st.fillStyle = "#fff4e2";
  st.fillRect(0, 0, 128, 128);
  st.fillStyle = "#cf1f1b";
  st.beginPath(); st.moveTo(0, 0); st.lineTo(64, 0); st.lineTo(128, 128); st.lineTo(64, 128); st.fill();
  st.beginPath(); st.moveTo(128, 0); st.lineTo(128, 128); st.lineTo(128, 128); st.fill();
  const stripe = new THREE.CanvasTexture(stripes);
  stripe.colorSpace = THREE.SRGBColorSpace;
  stripe.wrapS = stripe.wrapT = THREE.RepeatWrapping;
  stripe.repeat.set(7, 1);
  const candy = new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.28, emissive: "#ff9d5c", emissiveMap: stripe, emissiveIntensity: 0.3 });
  crowd(new THREE.TubeGeometry(hook, 44, 0.2, 14), candy, posts.map((p) => ({ x: p.x, z: p.z, y: 0, a: p.a + Math.PI / 2 })));
  const hang = posts.map((p) => ({ x: p.x + Math.cos(p.a + Math.PI / 2) * 1.15, z: p.z - Math.sin(p.a + Math.PI / 2) * 1.15, y: 2.2, s: 1.45 }));
  crowd(lantern, paint, hang, false);

  const lights = [
    ...hang.map((h) => ({ at: new THREE.Vector3(h.x, h.y + 0.34, h.z), color: "#ffa347", size: 3.4 })),
    ...trees.filter((t) => Math.hypot(t.x, t.z) < 37).slice(0, 15).flatMap((t) => wind(t.x, hill(t.x, t.z), t.z, t.s, 26, 0.55)),
  ];
  // Strings of bulbs hang from cane to cane.
  posts.forEach((p, i) => { const q = posts[(i + 1) % posts.length]; for (let k = 1; k < 15; k++) { const t = k / 15; lights.push({ at: new THREE.Vector3(p.x + (q.x - p.x) * t, 4 - Math.sin(t * Math.PI) * 1.1, p.z + (q.z - p.z) * t), color: LIGHTS[(i + k) % 5], size: 0.42 }); } });
  // Two warm windows for every far house.
  huts.forEach((h) => [-0.7, 0.7].forEach((s) => lights.push({ at: new THREE.Vector3(h.x + (Math.sin(h.a) * 1.4 + Math.cos(h.a) * s) * h.s, hill(h.x, h.z) + 1.1 * h.s, h.z + (Math.cos(h.a) * 1.4 - Math.sin(h.a) * s) * h.s), color: "#ffb657", size: 1.5 })));
  const flames = new Glow(scene, [[0, 0.5, 0, "#ff5a1e", 2.6], [0.12, 0.8, 0.1, "#ff8a2a", 2.1], [-0.12, 0.85, -0.08, "#ff7a22", 2], [0, 1.15, 0, "#ffc04a", 1.5], [0.03, 1.45, 0.02, "#ffd98a", 0.8], [0, 0.9, 0, "#ff6a1a", 7]].map(([x, y, z, color, size]) => ({ at: FIRE_SPOT.clone().add(new THREE.Vector3(x as number, y as number, z as number)), color: color as string, size: size as number })));
  const headlight = new Glow(scene, [{ at: new THREE.Vector3(1.4, 1, 0), color: "#ffe2a0", size: 2.4 }]);
  train[0].add(headlight.points);
  const glow = new Glow(scene, lights), treeGlow = new Glow(scene, wind(BIG_TREE.x, 0, BIG_TREE.z, BIG_SCALE, 230, 1.3));

  // Snow falls past you on the wind. Every flake has its own speed, size and swing.
  const FLAKES = small ? 1100 : 2600, fall = new Float32Array(FLAKES * 3).map((_, i) => (i % 3 === 1 ? random() * 17 : (random() - 0.5) * 36));
  const flakes = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(fall, 3)), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uHeight: { value: 800 }, uEye: { value: new THREE.Vector3() } },
    vertexShader: `uniform float uTime, uHeight; uniform vec3 uEye; varying float vA;
      void main() { vec3 p = position; float r = fract(p.x * 7.13 + p.z * 3.7), q = fract(p.y * 5.7 + p.x * 1.9);
        p.y = mod(p.y - uTime * (1.5 + r * 1.9), 17.0);
        p.x += uTime * (0.7 + q * 0.7) + sin(uTime * 0.23) * 2.6 + sin(uTime * (1.1 + q) + r * 20.0) * 0.45; p.z += uTime * 0.35 + cos(uTime * (0.9 + r) + q * 30.0) * 0.4;
        p.xz = mod(p.xz - uEye.xz + 18.0, 36.0) - 18.0 + uEye.xz; vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v;
        gl_PointSize = clamp((0.03 + q * q * 0.075) * uHeight / max(0.5, -v.z), 1.6, 34.0); vA = smoothstep(0.5, 2.2, -v.z) * smoothstep(19.0, 12.0, -v.z) * (0.6 + r * 0.4); }`,
    fragmentShader: "varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.96, 0.94), smoothstep(1.0, 0.3, d) * vA); }",
  }));
  flakes.frustumCulled = false;
  scene.add(flakes);

  // Smoke climbs out of every chimney and off the fire, then thins out.
  const stacks = [...homes.map((h) => { const a = Math.atan2(-h.x, -h.z); return new THREE.Vector3(h.x + (Math.cos(a) - Math.sin(a) * 0.55) * h.s, hill(h.x, h.z) + 4.4 * h.s, h.z + (-Math.sin(a) - Math.cos(a) * 0.55) * h.s); }), FIRE_SPOT.clone().setY(1.6)];
  const PUFFS = 26, smokeGeo = new THREE.BufferGeometry().setFromPoints(stacks.flatMap((s) => Array(PUFFS).fill(s)));
  smokeGeo.setAttribute("age", new THREE.Float32BufferAttribute(stacks.flatMap((_, k) => Array.from({ length: PUFFS }, (_, i) => i / PUFFS + k * 0.013)), 1));
  const smoke = new THREE.Points(smokeGeo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uHeight: { value: 800 } },
    vertexShader: `attribute float age; uniform float uTime, uHeight; varying float vA;
      void main() { float t = fract(age + uTime * 0.06); vec3 p = position; p.y += t * 8.0; p.x += t * t * 4.5 + sin(age * 40.0 + uTime * 0.5) * t * 0.7; p.z += t * t * 2.0 + cos(age * 57.0) * t * 0.5;
        vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = min(300.0, (0.5 + t * 2.6) * uHeight / max(1.0, -v.z)); vA = smoothstep(0.0, 0.08, t) * pow(1.0 - t, 1.6) * 0.3; }`,
    fragmentShader: `varying float vA; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(0.62, 0.55, 0.74, smoothstep(1.0, 0.0, d) * vA);
      #include <colorspace_fragment>
    }`,
  }));
  smoke.frustumCulled = false;
  scene.add(smoke);

  return {
    shine,
    update(clock: number, height: number, eye: THREE.Vector3, tree: number, angry: number) {
      sky.material.uniforms.uAngry.value = angry;
      (scene.fog as THREE.Fog).color.lerpColors(CALM, RAGE, angry);
      sky.material.uniforms.uTime.value = clock;
      sky.material.uniforms.uAurora.value = tree;
      sky.position.set(eye.x, 0, eye.z);
      flakes.material.uniforms.uTime.value = clock;
      flakes.material.uniforms.uHeight.value = height;
      flakes.material.uniforms.uEye.value.copy(eye);
      glow.set(clock, height);
      treeGlow.set(clock, height, tree);
      flames.set(clock * 5, height, 0.85 + Math.sin(clock * 13) * 0.08 + Math.sin(clock * 23.7) * 0.07);
      headlight.set(clock, height);
      smoke.material.uniforms.uTime.value = clock;
      smoke.material.uniforms.uHeight.value = height;
      train.forEach((m, i) => { const a = clock * 0.09 - i * 0.088 - (i ? 0.012 : 0); m.position.set(Math.sin(a) * RAIL, 0.18 + Math.abs(Math.sin(clock * 6 + i)) * 0.015, Math.cos(a) * RAIL); m.rotation.y = a; });
    },
  };
}
