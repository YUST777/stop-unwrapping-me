import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FX, creases, lastPaper, makePapers, type Paper } from "./papers";
import { Side, WALL } from "./rules";
import { ball } from "./world";

const MASK = 512;
/** The last six are for the moments when you take out something terrible, or use it. */
export type Mood = "happy" | "talk" | "ouch" | "sad" | "shut" | "angry" | "shock" | "scared" | "grin" | "beg" | "cry" | "dizzy";

const noise = () => {
  const n = 128, d = new Uint8Array(n * n * 4).map(() => Math.random() * 255), t = new THREE.DataTexture(d, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
const JAG = `float jag(vec2 p, float s) { vec2 q = p * s * 0.55; return texture2D(uNoise, q * vec2(0.05, 0.13)).r * 0.5 + texture2D(uNoise, q * vec2(0.17, 0.4)).g * 0.32 + texture2D(uNoise, q * 0.8).b * 0.18 - 0.5; }`;

/** Moving light on special papers: glitter, fairy lights, northern lights, rainbow foil and ice. */
const SHOW = `vec3 show(vec3 c, float fx, vec2 p) {
  vec2 q = p * uSize;
  float side = dot(normalize(vViewPosition), normalize(cross(vT, vB)));
  if (fx < 0.5) return c;
  if (fx < 1.5) { vec4 n = texture2D(uNoise, floor(q * 22.0) / 128.0 + 0.004); vShine = vec3(1.0, 0.82, 0.86) * pow(max(0.0, sin(n.r * 40.0 + uTime * (1.0 + n.g * 3.0) + side * 30.0)), 24.0) * step(0.55, n.b) * 1.6; return c; }
  if (fx < 2.5) { float hot = smoothstep(0.35, 0.8, max(c.r, max(c.g, c.b))); vShine = c * hot * (0.35 + 1.5 * pow(0.5 + 0.5 * sin(uTime * 3.0 + floor(q.x * 1.8) * 2.1 + floor(q.y * 0.9) * 1.7), 2.0)); return c; }
  if (fx < 3.5) { float w = sin(q.x * 0.9 + uTime * 0.6 + sin(q.y * 0.35 + uTime * 0.4) * 1.6), v = sin(q.x * 0.55 - uTime * 0.45 + sin(q.y * 0.5) * 1.2); vShine = (vec3(0.1, 0.95, 0.6) * pow(max(0.0, w), 3.0) + vec3(0.55, 0.22, 1.0) * pow(max(0.0, v), 3.0)) * (0.45 + 0.35 * sin(q.x * 9.0 + uTime)) * 0.9; return c; }
  if (fx < 4.5) { vec3 hue = 0.5 + 0.5 * cos(6.2832 * (q.x * 0.09 + q.y * 0.13 + side * 1.6 + uTime * 0.08 + vec3(0.0, 0.33, 0.67))); vShine = hue * c * 0.3; return c * mix(vec3(1.0), hue * 1.5, 0.75); }
  if (fx < 5.5) { vShine = vec3(0.5, 0.8, 1.0) * pow(1.0 - abs(side), 2.0) * 0.5 + c * 0.06; return c; }
  return c;
}`;

/** One wall of the present: today's paper, the next paper under it, and a picture of what is torn. */
export class Wall {
  side = new Side();
  depth = 0;
  mask = document.createElement("canvas");
  pen: CanvasRenderingContext2D;
  tex: THREE.CanvasTexture;
  uniforms: Record<string, THREE.IUniform>;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  top!: Paper;
  constructor(public i: number, public gift: Gift) {
    this.mask.width = this.mask.height = MASK;
    this.pen = this.mask.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.mask);
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.uniforms = { uTop: { value: null }, uUnder: { value: null }, uMask: { value: this.tex }, uNoise: { value: gift.noise }, uTile: { value: 3 }, uUnderTile: { value: 3 }, uSize: { value: 11 }, uFx: { value: 0 }, uUnderFx: { value: 0 }, uTime: gift.time };
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide, normalMap: gift.bumps, normalScale: new THREE.Vector2(0.5, 0.5), envMap: gift.shine, envMapIntensity: 0.35 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPaper; varying vec3 vT, vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaper = uv; vT = normalize(normalMatrix * vec3(1.0, 0.0, 0.0)); vB = normalize(normalMatrix * vec3(0.0, 1.0, 0.0));");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vPaper; varying vec3 vT, vB; uniform sampler2D uTop, uUnder, uMask, uNoise; uniform float uTile, uUnderTile, uSize, uFx, uUnderFx, uTime;\nvec3 vShine;\n${JAG}\n${SHOW}`)
        .replace("#include <map_fragment>", `
        float e = 0.035 / uSize, rough = jag(vPaper, uSize);
        float torn = texture2D(uMask, vPaper).r + rough * 0.62;
        // The upper sheet throws a soft shadow on the sheet below it.
        float cover = texture2D(uMask, vPaper + vec2(e, e * 2.6)).r + rough * 0.62;
        vec3 under = texture2D(uUnder, vPaper * vec2(1.0, ${WALL}) * uUnderTile).rgb * mix(0.3, 1.0, smoothstep(0.3, 1.0, cover)) * mix(0.72, 1.0, smoothstep(0.42, 0.85, torn));
        vec3 upper = texture2D(uTop, vPaper * vec2(1.0, ${WALL}) * uTile).rgb * mix(1.0, 1.22, smoothstep(0.12, 0.36, torn));
        // Special papers move and shine by themselves. The paper below shows it too.
        vShine = vec3(0.0);
        if (torn <= 0.36) upper = show(upper, uFx, vPaper);
        else if (torn > 0.46) { under = show(under, uUnderFx, vPaper); vShine *= 0.6; }
        diffuseColor.rgb = torn > 0.46 ? under : torn > 0.36 ? vec3(0.93, 0.87, 0.78) : upper;
        // Dirt and shade gather at the bottom of a wall.
        diffuseColor.rgb *= mix(0.72, 1.0, smoothstep(0.0, 0.22, vPaper.y));`)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vShine;")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        // Torn edges curl up, so they catch the light.
        vec2 slope = vec2(texture2D(uMask, vPaper + vec2(e, 0.0)).r - texture2D(uMask, vPaper - vec2(e, 0.0)).r, texture2D(uMask, vPaper + vec2(0.0, e)).r - texture2D(uMask, vPaper - vec2(0.0, e)).r);
        normal = normalize(normal + (vT * slope.x + vB * slope.y) * (torn < 0.46 ? 1.6 : -0.7));`);
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    this.mesh.rotation.order = "YXZ";
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.userData.wall = this;
    gift.body.add(this.mesh);
    this.tilt(0);
  }
  /** Leans the wall outward around its bottom edge: 0 is closed, 1 lies flat. */
  tilt(t: number) {
    const a = (this.i * Math.PI) / 2, lean = t * Math.PI * 0.49, out = 0.5 + Math.sin(lean) * 0.5;
    this.mesh.position.set(Math.sin(a) * out, Math.cos(lean) * 0.5 + 0.004, Math.cos(a) * out);
    this.mesh.rotation.set(lean, a, 0);
  }
  paper(depth: number) { return this.gift.papers[(depth + this.i * 3) % this.gift.papers.length]; }
  fresh(size: number, top = this.paper(this.depth), under = this.paper(this.depth + 1)) {
    this.pen.globalCompositeOperation = "source-over";
    this.pen.fillStyle = "#000";
    this.pen.fillRect(0, 0, MASK, MASK);
    this.tex.needsUpdate = true;
    this.side.reset();
    const u = this.uniforms;
    this.top = top;
    u.uTop.value = top.map;
    u.uUnder.value = under.map;
    u.uFx.value = FX[top.fx];
    u.uUnderFx.value = FX[under.fx];
    u.uTile.value = this.depth ? u.uUnderTile.value : Math.max(1, Math.round(size / 4.5));
    u.uUnderTile.value = Math.max(1, Math.round(size / 4.5));
    const m = this.mesh.material;
    m.metalness = top.kind === "foil" ? 0.75 : 0;
    m.roughness = { paper: 0.52, foil: 0.3, bubble: 0.18 }[top.kind];
    m.envMapIntensity = { paper: 0.35, foil: 1.3, bubble: 0.8 }[top.kind];
  }
  tear(x0: number, y0: number, x1: number, y1: number, width: number) {
    const g = this.pen, soft = 0.34 / this.uniforms.uSize.value;
    g.globalCompositeOperation = "lighten";
    g.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const v = 40 + i * 43;
      g.strokeStyle = `rgb(${v},${v},${v})`;
      g.lineWidth = (width + soft * (1.1 - i * 0.36)) * MASK;
      g.beginPath();
      g.moveTo(x0 * MASK, (1 - y0) * MASK);
      g.lineTo(x1 * MASK + 0.01, (1 - y1) * MASK);
      g.stroke();
    }
    this.tex.needsUpdate = true;
    return this.side.rip(x0, y0, x1, y1, width);
  }
}

/** A flat band of ribbon that follows a curve. */
function band(points: number[][], width: number, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2] ?? 0)), closed), n = 26, pos: number[] = [], index: number[] = [];
  curve.getPoints(n).forEach((p, i) => { const w = width * (0.35 + 0.65 * Math.sin(Math.min(1, (i / n) * 3, closed ? (1 - i / n) * 3 : 1) * Math.PI * 0.5)); pos.push(p.x, p.y, p.z - w / 2, p.x, p.y, p.z + w / 2); if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); });
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** A cardboard tag with a simple drawn face. It is the only thing on the present that talks. */
function drawFace(mood: Mood) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 400;
  const g = c.getContext("2d")!;
  g.fillStyle = "#f8ecd2"; g.fillRect(0, 0, 512, 400);
  g.strokeStyle = "#c4281f"; g.lineWidth = 12; g.setLineDash([26, 18]); g.strokeRect(26, 26, 460, 348); g.setLineDash([]);
  g.fillStyle = "#f3a08c"; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(256 + s * 140, 232, 34, 22, 0, 0, 7); g.fill(); }
  g.strokeStyle = g.fillStyle = "#4a2424"; g.lineWidth = 17; g.lineCap = g.lineJoin = "round";
  const INK = "#4a2424", brow = (s: number, inner: number, outer: number) => { g.beginPath(); g.moveTo(256 + s * 58, inner); g.lineTo(256 + s * 122, outer); g.stroke(); };
  const oval = (x: number, y: number, w: number, h: number, fill: string, line = false) => { g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fillStyle = fill; g.fill(); if (line) g.stroke(); g.fillStyle = INK; };
  const drop = (x: number, y: number, r: number) => { g.fillStyle = "#5cb8ea"; g.beginPath(); g.moveTo(x, y - r * 2.1); g.quadraticCurveTo(x + r * 1.25, y - r * 0.2, x + r, y + r * 0.35); g.arc(x, y + r * 0.35, r, 0, Math.PI); g.quadraticCurveTo(x - r * 1.25, y - r * 0.2, x, y - r * 2.1); g.fill(); g.fillStyle = "#ffffffcc"; g.beginPath(); g.arc(x - r * 0.35, y + r * 0.2, r * 0.24, 0, 7); g.fill(); g.fillStyle = INK; };
  if (mood === "cry") for (const s of [-1, 1]) { g.fillStyle = "#7cc9f2"; g.beginPath(); g.moveTo(256 + s * 66, 184); g.lineTo(256 + s * 104, 184); g.quadraticCurveTo(256 + s * 126, 290, 256 + s * 132, 366); g.lineTo(256 + s * 78, 366); g.quadraticCurveTo(256 + s * 82, 280, 256 + s * 66, 184); g.fill(); g.fillStyle = INK; }
  for (const s of [-1, 1]) {
    const x = 256 + s * 84, y = 178;
    g.beginPath();
    if (mood === "ouch") { g.moveTo(x + s * 24, y - 24); g.lineTo(x - s * 16, y); g.lineTo(x + s * 24, y + 24); g.stroke(); }
    else if (mood === "shut") { g.arc(x, y + 12, 24, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    else if (mood === "shock") { oval(x, y - 6, 50, 56, "#fff", true); oval(x, y - 6, 10, 11, INK); brow(s, 74, 66); }
    else if (mood === "scared") { oval(x, y - 2, 45, 50, "#fff", true); oval(x + 9, y + 12, 15, 17, INK); oval(x + 14, y + 6, 5, 5, "#fff"); brow(s, 74, 104); }
    else if (mood === "grin") { oval(x, y - 2, 40, 42, "#fff", true); oval(x - s * 18, y + 2, 13, 15, INK); brow(s, 92, 100); }
    else if (mood === "beg") { oval(x, y, 47, 52, INK); oval(x + 15, y - 19, 16, 18, "#fff"); oval(x - 14, y + 20, 9, 10, "#fff"); g.lineWidth = 13; brow(s, 84, 108); g.lineWidth = 17; }
    else if (mood === "cry") { g.moveTo(x - 32, y - 6); g.quadraticCurveTo(x, y + 26, x + 32, y - 6); g.stroke(); brow(s, 104, 132); }
    else if (mood === "dizzy") { g.lineWidth = 11; for (let i = 0; i <= 60; i++) { const a = (i / 60) * 15 * s, r = 4 + (i / 60) * 40; g[i ? "lineTo" : "moveTo"](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.stroke(); g.lineWidth = 17; }
    else { oval(x, y, 17, 23, INK); oval(x + 6, y - 9, 6, 6, "#fff"); }
    if (mood === "angry") { g.beginPath(); g.moveTo(x + s * 34, y - 58); g.lineTo(x - s * 28, y - 26); g.stroke(); }
    if (mood === "sad") { g.beginPath(); g.moveTo(x + s * 26, y - 40); g.lineTo(x - s * 16, y - 54); g.stroke(); }
  }
  g.beginPath();
  const wave = (y: number, w: number, h: number) => { g.moveTo(256 - w, y); for (let i = 0; i < 4; i++) g.quadraticCurveTo(256 - w + ((i + 0.5) * w) / 2, y + (i % 2 ? h : -h), 256 - w + ((i + 1) * w) / 2, y); };
  if (mood === "talk") { oval(256, 252, 32, 30, INK); oval(256, 266, 19, 12, "#e0654a"); }
  else if (mood === "shock") { oval(256, 296, 36, 50, INK); oval(256, 322, 22, 18, "#e0654a"); }
  else if (mood === "scared") { wave(290, 62, 26); g.stroke(); drop(424, 108, 19); drop(92, 92, 14); }
  else if (mood === "grin") { g.fillStyle = "#fff"; g.lineWidth = 12; g.beginPath(); g.roundRect(186, 256, 140, 54, 22); g.fill(); g.stroke(); g.lineWidth = 7; g.beginPath(); for (const x of [221, 256, 291]) { g.moveTo(x, 258); g.lineTo(x, 308); } g.moveTo(188, 283); g.lineTo(324, 283); g.stroke(); drop(424, 104, 20); }
  else if (mood === "beg") { wave(286, 30, 12); g.stroke(); }
  else if (mood === "cry") { g.beginPath(); g.moveTo(196, 300); g.quadraticCurveTo(256, 206, 316, 300); g.quadraticCurveTo(256, 336, 196, 300); g.fill(); g.stroke(); oval(256, 305, 30, 13, "#e0654a"); }
  else if (mood === "dizzy") { wave(280, 56, 20); g.stroke(); g.fillStyle = "#e0654a"; g.lineWidth = 9; g.beginPath(); g.roundRect(268, 284, 36, 48, [2, 2, 18, 18]); g.fill(); g.stroke(); }
  else if (mood === "sad" || mood === "angry") { g.arc(256, 284, 32, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  else if (mood === "ouch") { g.moveTo(212, 260); g.quadraticCurveTo(227, 236, 242, 258); g.quadraticCurveTo(257, 280, 272, 256); g.quadraticCurveTo(286, 236, 300, 258); g.stroke(); }
  else { g.arc(256, 228, 34, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export class Gift {
  body = new THREE.Group();
  lid = new THREE.Group();
  tag = new THREE.Group();
  card = new THREE.Group();
  papers = makePapers();
  last = lastPaper();
  bumps = creases();
  noise = noise();
  /** The game clock, for papers that move. */
  time = { value: 0 };
  walls: Wall[];
  faces: Record<Mood, THREE.Texture>;
  face: THREE.MeshStandardMaterial;
  constructor(scene: THREE.Scene, public shine: THREE.Texture) {
    scene.add(this.body);
    this.walls = [0, 1, 2, 3].map((i) => new Wall(i, this));
    const red = new THREE.MeshStandardMaterial({ color: "#b3140f", roughness: 0.42, normalMap: this.bumps, normalScale: new THREE.Vector2(0.4, 0.4), envMap: shine, envMapIntensity: 0.6 });
    const gold = new THREE.MeshStandardMaterial({ color: "#f0a92f", roughness: 0.32, metalness: 0.65, envMap: shine, envMapIntensity: 1.25, side: THREE.DoubleSide });
    const add = (g: THREE.BufferGeometry, m: THREE.Material, p: THREE.Object3D, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
    add(new RoundedBoxGeometry(1.1, 0.17, 1.1, 4, 0.022), red, this.lid, 0, 0.085);
    add(new RoundedBoxGeometry(0.17, 0.182, 1.112, 4, 0.02), gold, this.lid, 0, 0.086);
    add(new RoundedBoxGeometry(1.112, 0.182, 0.17, 4, 0.02), gold, this.lid, 0, 0.086);
    for (let i = 0; i < 9; i++) {
      const low = i < 6, a = low ? (i / 6) * 6.283 + 0.26 : (i / 3) * 6.283, k = low ? 1 : 0.7;
      const loop = add(band([[0.01, 0], [0.12, 0.2], [0.3, 0.29], [0.42, 0.17], [0.34, 0.03], [0.15, 0.0]].map(([x, y]) => [x * k, y * k + (low ? 0 : 0.13)]), 0.19 * k, true), gold, this.lid, 0, 0.18, 0);
      loop.rotation.y = a;
    }
    add(ball, gold, this.lid, 0, 0.36, 0).scale.setScalar(0.07);
    // A closed bottom with the ribbon crossing under it. You see it when the present jumps.
    add(new RoundedBoxGeometry(0.996, 0.03, 0.996, 2, 0.01), red, this.body, 0, 0.016);
    add(new RoundedBoxGeometry(0.17, 0.034, 1.0, 2, 0.01), gold, this.body, 0, 0.0155);
    add(new RoundedBoxGeometry(1.0, 0.034, 0.17, 2, 0.01), gold, this.body, 0, 0.0155);
    this.lid.scale.y = 1 / WALL;
    this.body.add(this.lid);

    this.faces = Object.fromEntries((["happy", "talk", "ouch", "sad", "shut", "angry", "shock", "scared", "grin", "beg", "cry", "dizzy"] as Mood[]).map((m) => [m, drawFace(m)])) as unknown as Record<Mood, THREE.Texture>;
    this.face = new THREE.MeshStandardMaterial({ map: this.faces.happy, roughness: 0.8, emissive: "#ffffff", emissiveMap: this.faces.happy, emissiveIntensity: 0.22 });
    const edge = new THREE.MeshStandardMaterial({ color: "#e3cfa6", roughness: 0.9 });
    add(new RoundedBoxGeometry(0.37, 0.295, 0.014, 3, 0.007), edge, this.card, 0, -0.2);
    add(new THREE.PlaneGeometry(0.36, 0.285), this.face, this.card, 0, -0.2, 0.0085).castShadow = false;
    add(new THREE.TorusGeometry(0.02, 0.006, 8, 18), gold, this.card, 0, -0.045, 0.006);
    add(new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), gold, this.card, 0, -0.005);
    this.tag.add(this.card);
    this.lid.add(this.tag);

  }
  setMood(m: Mood) { this.face.map = this.face.emissiveMap = this.faces[m]; }
}
