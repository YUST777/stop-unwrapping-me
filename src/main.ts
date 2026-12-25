import * as THREE from "three";
import { Gift, type Mood, type Wall } from "./gift";
import type { Paper } from "./papers";
import { BearWorker, ElfWorker, SnowWorker, type Worker, hire } from "./helpers";
import { MagicWorker } from "./magic";
import { Panel } from "./panel";
import { type Item, type Mine, STANDS, dollars, fresh, longer, perSecond, perTrophy, pick, richer, sooner, stock, stronger, bulk, take, toolPrice, trained } from "./shop";
import { opened } from "./gate";
import { ALONE, saveOf } from "./keys";
import { ICONS, PICTURES } from "./pictures";
import { weld } from "./weld";
import { Lobby } from "./lobby";
import { BACK, type Life, remark } from "./remarks";
import { PACE, braced, ANGRY, BIG, BOOST, BOSS, BOSSES, GIFT_LASTS, type Boost, DONE, dropPrize, GIFTS, HELPERS, LASTS, NAP, OLD_TOOLS, PARTS, SANTA, TOOLS, TOTAL, WALL, backPay, bossHit, bossLife, nextBoss, cocoaPrice, cookiePrize, each, gifted, impact, layersFor, moveTools, prizeGoal, redPrize, santaPrice, leveled, levelPrice, sideBonus, sizeAt, tough, upgraded } from "./rules";
import { bell, boom, jingle, laugh, loop, puff, ripping, setMusic, setVolume, startSound, take as sample, tone } from "./sound";
import { CUP, PINCH, type Pose, RELAXED, TRIGGER, between } from "./hand";
import { dropBox, firework, flyingCane, gallop, goldenCookie, heldTools, reindeer, sittingSanta, sleigh, snowball, toyTrain } from "./tools";
import { blackHole, fallingMoon, fallingStar, fireball, flyingBauble, flyingPenguin } from "./arsenal";
import { bolt, coatClock, coatOf, wear } from "./parts";
import { ENDING, LINES, MILESTONES, STORY, type Trick } from "./voice";
import { pulled, push as upload } from "./cloud";
import { Chill } from "./chill";
import { diary } from "./diary";
import { finished } from "./ranks";
import { Recorder } from "./record";
import { hushNarrator, narrate, narratorPace, setNarratorVolume } from "./narrator";
import { type At, type Cut, type Fight, Link, NAMES, SERVER, findRoom, makeRoom, room, visit } from "./room";
import { Friend, spares } from "./friends";
import { type Boss, monsters } from "./monsters";
import { CHOP, DRAW, FALL, fade, HIT, HURT, NIGHT, POWER, ROAR, SMACK, STOMP, WORK, click, coins, nope, ouch, step as footstep, swish, till } from "./sfx";
import { krampus, kitten, moveKitten, moveKrampus } from "./creatures";
import { type By, GOALS, GROUPS, THIEF, freshCounts, headline, reached, steal } from "./goals";
import { FIRE_SPOT, Glow, SANTA_SPOT, SEAT, SEAT_YAW, STAR_SPOT, Sparks, buildWorld, softDisc } from "./world";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const ease = (t: number) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const EYE = 1.7, YARD = 23.5;
const FIRE = ["#ffd76b", "#ff9a3d", "#ff5a3d", "#7dffa0", "#6fc4ff", "#ff8be0"];

const touch = matchMedia("(pointer: coarse)").matches;
await opened;
await pulled;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.25 : 1.5));
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.debug.checkShaderErrors = import.meta.env.DEV;
renderer.shadowMap.autoUpdate = false;
const canvas = renderer.domElement;
canvas.id = "view";
document.body.prepend(canvas);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 240);
camera.rotation.order = "YXZ";
scene.add(camera);
/** The size of the page. Asking the browser for it in every frame makes it measure everything again. */
let wide = innerWidth, high = innerHeight;
const resize = () => {
  wide = innerWidth;
  high = innerHeight;
  renderer.setSize(wide, high);
  camera.aspect = wide / high;
  camera.fov = camera.aspect < 0.8 ? 84 : 70;
  camera.updateProjectionMatrix();
};
window.addEventListener("resize", resize);
resize();

/** Gives the page a moment, so the menu answers while the garden is built. */
const rest = () => new Promise((r) => setTimeout(r));
await rest();
const world = buildWorld(scene, renderer);
await rest();
const gift = new Gift(scene, world.shine), present = gift.body, walls = gift.walls;
const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDisc([[0, "#c99248"], [0.35, "#8a6430"], [1, "#000"]]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
const contact = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softDisc([[0, "#180a1ce0"], [0.55, "#180a1cb0"], [1, "#180a1c00"]]), transparent: true, depthWrite: false }));
pool.renderOrder = 1;
contact.renderOrder = 2;
scene.add(pool, contact);
const sparks = new Sparks(scene);

// ---------------------------------------------------------------- loose paper
const SCRAPS = touch ? 600 : 1500, bent = new THREE.PlaneGeometry(1, 1, 4, 1), bp = bent.getAttribute("position");
for (let i = 0; i < bp.count; i++) bp.setZ(i, Math.sin((bp.getX(i) + 0.5) * Math.PI) * 0.16);
bent.computeVertexNormals();
const scraps = new THREE.InstancedMesh(bent, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), SCRAPS);
scraps.frustumCulled = false;
scraps.count = 0;
scraps.setColorAt(0, new THREE.Color("#fff"));
scene.add(scraps);
type Scrap = { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; spin: number; size: number; still: boolean };
const loose: Scrap[] = [];
let nextScrap = 0;
const dummy = new THREE.Object3D(), tint = new THREE.Color();
function scrap(p: THREE.Vector3, v: THREE.Vector3, size: number, color: string) {
  const i = nextScrap++ % SCRAPS;
  loose[i] = { p: p.clone(), v, r: new THREE.Euler(rand(0, 6), rand(0, 6), rand(0, 6)), spin: rand(-6, 6), size, still: false };
  scraps.setColorAt(i, tint.set(color));
  scraps.instanceColor!.needsUpdate = true;
  scraps.count = Math.min(SCRAPS, nextScrap);
}
function stepScraps(dt: number, back: number) {
  let moved = false;
  const s = size(), home = present.position;
  loose.forEach((l, i) => {
    if (l.size <= 0) return;
    // While the present is wrapped again, all paper flies back to it.
    if (back > 0 && i / SCRAPS < back * 1.2) {
      const to = V(home.x, s * 0.5, home.z).sub(l.p), d = to.length();
      l.v.lerp(to.multiplyScalar(9 / (d || 1)).add(V(-to.z, 0, to.x).multiplyScalar(0.7)), Math.min(1, dt * 5));
      l.still = false;
      if (d < s * 0.55) l.size = 0;
    } else if (l.still) return;
    else {
      l.v.y -= 7 * dt;
      l.v.multiplyScalar(1 - 1.9 * dt);
      l.p.x += Math.sin(clock * 3 + i) * dt * 0.5;
    }
    moved = true;
    l.p.addScaledVector(l.v, dt);
    l.r.x += l.spin * dt;
    l.r.z += l.spin * 0.7 * dt;
    if (l.p.y < 0.03 && back <= 0) {
      l.still = true;
      l.p.y = 0.03 + (i % 40) * 0.0022;
      l.r.set(-Math.PI / 2 + rand(-0.2, 0.2), rand(-0.15, 0.15), l.r.z);
    }
    dummy.position.copy(l.p);
    dummy.rotation.copy(l.r);
    dummy.scale.setScalar(l.size);
    dummy.updateMatrix();
    scraps.setMatrixAt(i, dummy.matrix);
  });
  if (moved) scraps.instanceMatrix.needsUpdate = true;
}

const NODES = 24;
/** A long torn strip. While you pull, one end stays on the wall and the other in your hand. */
class Ribbon {
  at = Array.from({ length: NODES }, () => V());
  old = Array.from({ length: NODES }, () => V());
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  length = 0.1;
  held = true;
  /** Seconds since you let go. */
  age = 0;
  constructor(paper: Paper, public width: number, public across: THREE.Vector3, start: THREE.Vector3) {
    const geo = new THREE.BufferGeometry();
    for (let i = 0; i < NODES; i++) (this.at[i].copy(start), this.old[i].copy(start));
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NODES * 6), 3));
    geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(NODES * 4), 2));
    geo.setAttribute("side", new THREE.BufferAttribute(new Float32Array(NODES * 2).map((_, i) => (i % 2 ? 1 : -1)), 1));
    geo.setIndex(Array.from({ length: NODES - 1 }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    const mat = new THREE.MeshLambertMaterial({ map: paper.map, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uNoise = { value: gift.noise };
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float side; varying float vSide;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSide = side;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vSide; uniform sampler2D uNoise;").replace("#include <map_fragment>", `
        float edge = abs(vSide) + texture2D(uNoise, vec2(vMapUv.y * 0.9, vSide * 0.1)).r * 0.26 + texture2D(uNoise, vec2(vMapUv.y * 3.0, vSide * 0.2 + 0.5)).g * 0.1;
        if (edge > 1.1) discard;
        diffuseColor.rgb = !gl_FrontFacing ? vec3(0.86, 0.8, 0.72) : edge > 1.02 ? vec3(0.93, 0.87, 0.78) : texture2D(map, vMapUv).rgb;`);
    };
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  step(dt: number, wall?: THREE.Vector3, hand?: THREE.Vector3) {
    if (!this.held) this.age += dt;
    const link = this.length / (NODES - 1), drag = this.held ? 0.94 : 0.965;
    this.at.forEach((p, i) => {
      const o = this.old[i], vx = (p.x - o.x) * drag, vy = (p.y - o.y) * drag, vz = (p.z - o.z) * drag;
      o.copy(p);
      p.x += vx + Math.sin(clock * 9 + i * 0.7) * 0.002;
      p.y += vy - 6 * dt * dt;
      p.z += vz + Math.cos(clock * 8 + i * 0.9) * 0.002;
      if (p.y < 0.06) (p.y = 0.06, o.x += (p.x - o.x) * 0.6, o.z += (p.z - o.z) * 0.6);
    });
    for (let k = 0; k < 12; k++) {
      if (this.held && wall && hand) {
        this.at[0].copy(wall);
        // A short strip has not reached the hand yet, so its end only points there.
        if (wall.distanceTo(hand) <= this.length) this.at[NODES - 1].copy(hand);
        else this.at[NODES - 1].copy(hand).sub(wall).setLength(this.length).add(wall);
      }
      for (let i = 1; i < NODES; i++) {
        const a = this.at[i - 1], b = this.at[i], d = a.distanceTo(b) || 0.001, f = ((d - link) / d) * 0.5;
        const x = (b.x - a.x) * f, y = (b.y - a.y) * f, z = (b.z - a.z) * f;
        a.x += x; a.y += y; a.z += z;
        b.x -= x; b.y -= y; b.z -= z;
      }
    }
    const geo = this.mesh.geometry, pos = geo.getAttribute("position"), uv = geo.getAttribute("uv");
    this.at.forEach((p, i) => {
      const w = (this.width / 2) * (i > NODES - 3 ? 0.5 : 1), curl = this.held ? 0.03 : Math.sin(i * 1.1 + 2) * 0.14;
      pos.setXYZ(i * 2, p.x - this.across.x * w, Math.max(0.05, p.y - this.across.y * w + curl), p.z - this.across.z * w);
      pos.setXYZ(i * 2 + 1, p.x + this.across.x * w, Math.max(0.05, p.y + this.across.y * w), p.z + this.across.z * w);
      uv.setXY(i * 2, 0, (i * link) / 2.2);
      uv.setXY(i * 2 + 1, this.width / 2.2, (i * link) / 2.2);
    });
    pos.needsUpdate = uv.needsUpdate = true;
    geo.computeVertexNormals();
  }
  remove() { scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
const ribbons: Ribbon[] = [];

/** What is left of a finished side comes loose at the top and falls over. */
/** A sheet that is pulled off to one side rolls up like a carpet. */
const ROLL = `#include <beginnormal_vertex>
  float along = position.x * uSide + 0.5, front = uRoll * 1.02, turn = 0.0, thick = 0.075;
  if (uRoll > 0.0 && along < front) { thick *= 1.0 - 0.25 * (front - along); turn = (front - along) / thick; objectNormal = vec3(sin(turn) * uSide, 0.0, cos(turn)); }`;
/** Seconds a peel needs to cross one face. */
const ROLLS = 0.42;
class Sheet {
  mask = document.createElement("canvas");
  tex: THREE.CanvasTexture;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshLambertMaterial>;
  t = 9;
  roll = { value: 0 };
  side = { value: 1 };
  out = V();
  constructor() {
    this.mask.width = this.mask.height = 256;
    this.tex = new THREE.CanvasTexture(this.mask);
    const mat = new THREE.MeshLambertMaterial({ map: gift.papers[0].map, side: THREE.DoubleSide });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, { uMask: { value: this.tex }, uRoll: this.roll, uSide: this.side });
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPaper; uniform float uRoll, uSide;").replace("#include <beginnormal_vertex>", ROLL).replace("#include <begin_vertex>", "#include <begin_vertex>\nvPaper = uv; if (uRoll > 0.0) { if (turn > 0.0) { transformed.x = (front - sin(turn) * thick - 0.5) * uSide; transformed.z = (1.0 - cos(turn)) * thick; } } else { transformed.z += sin(uv.y * 5.0 + uv.x * 3.0) * 0.05 * uv.y; }");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vPaper; uniform sampler2D uMask;").replace("#include <map_fragment>", "if (texture2D(uMask, vPaper).r > 0.4) discard;\ndiffuseColor.rgb = gl_FrontFacing ? texture2D(map, vPaper * 2.0).rgb : vec3(0.86, 0.8, 0.72);");
    };
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 40, 10).translate(0, 0.5, 0), mat);
    this.mesh.rotation.order = "YXZ";
    this.mesh.visible = false;
    scene.add(this.mesh);
  }
  way = 0;
  /** `way` is the side to which a sheet in one piece is pulled off. 0 is a sheet full of holes, which only falls. */
  drop(w: Wall, s: number, way = 0) {
    const g = this.mask.getContext("2d")!;
    this.way = way;
    this.side.value = way || 1;
    this.roll.value = way ? 0.01 : 0;
    if (way) g.fillRect(0, 0, 256, 256); else g.drawImage(w.mask, 0, 0, 256, 256);
    this.tex.needsUpdate = true;
    this.mesh.material.map = w.top.map;
    this.out.copy(normalOf(w));
    this.mesh.position.copy(present.position).addScaledVector(this.out, s / 2 + 0.06);
    this.mesh.rotation.set(0, (w.i * Math.PI) / 2, 0);
    this.mesh.scale.set(s, s * WALL, s);
    this.mesh.visible = true;
    this.t = 0;
  }
  step(dt: number) {
    if (this.t > 3) return void (this.mesh.visible = false);
    this.t += dt;
    if (this.way) {
      // It rolls up along the swipe. Then the roll jumps off and falls down.
      const off = Math.max(0, this.t - ROLLS);
      this.roll.value = Math.min(1, 0.12 + this.t / ROLLS);
      this.mesh.position.addScaledVector(this.out, off ? dt * 6 : 0);
      this.mesh.position.y = 0.05 + off * 5 - off * off * 11;
      this.mesh.rotation.z = -this.way * off * 0.9;
      if (off > 1.4) this.t = 9;
      return;
    }
    const fall = Math.min(1, (this.t / 0.75) ** 2);
    this.mesh.rotation.x = fall * Math.PI * 0.495;
    this.mesh.position.addScaledVector(this.out, dt * (this.t < 0.75 ? 1.6 : 0));
    this.mesh.position.y = 0.05 - ease((this.t - 1.8) / 1.2) * 0.4;
  }
}
const sheets = Array.from({ length: 5 }, () => new Sheet());

// ---------------------------------------------------------------- tools in your hand
await rest();
const grip = new THREE.Group(), models = heldTools();
// Every tool has a hand with all its fingers. Only the one you hold has to be worked out.
models.forEach((g) => { const real = g.updateMatrixWorld; g.updateMatrixWorld = function (force) { if (this.visible) real.call(this, force); }; });
await rest();
const impModel = krampus(), clausModel = sittingSanta();
camera.add(grip);
grip.scale.setScalar(0.78);
grip.add(...models);
/** Shows the parts that the upgrades of a tool have added. */
const spare4 = spares(models), showParts = bolt(models, world.shine);
const named = (id: string, name: string) => models[TOOLS.findIndex((t) => t.id === id)].children.filter((c) => c.name === name);
const bare = models[0].children[0], hands = models.map((m) => { const found: THREE.Object3D[] = []; m.traverse((o) => { if (o.userData.base) found.push(o); }); return found; });
/** How far the bare hand is closed on the paper, and how far it is on the kitten. */
let pinch = 0, scratch = 0;
/** The fingers are never still: they breathe, tap now and then, squeeze when a tool works, and let go of what you throw. */
/** Your tool is in the paper or in a boss. */
const cutting = () => !!pull || biting > 0;
function moveFingers(dt: number, snip: number) {
  const pull = cutting();
  pinch += ((pull ? 1 : 0) - pinch) * Math.min(1, dt * 14);
  scratch += ((kneel > 0.5 ? 1 : 0) - scratch) * Math.min(1, dt * 8);
  const id = TOOLS[tool].id, bareHand = tool === 0, calm = 1 - Math.max(pinch, scratch);
  hands[tool].forEach((h, side) => {
    const base: Pose = h.userData.base, beat = clock * 1.25 + side * 1.7, tap = (clock + side * 4) % 9;
    const thrown = id === "cane" ? clamp(wait / 0.45, 0, 1) : 0, work = Math.max(kick, pull ? 0.5 + Math.sin(clock * 21) * 0.5 : 0);
    const to = bareHand ? (scratch > 0.01 ? between(RELAXED, CUP, scratch) : between(RELAXED, PINCH, pinch)) : between(base, RELAXED, Math.min(1, thrown * 1.6));
    h.userData.pose(between(to, to, 0, (f, j) => {
      const breath = Math.sin(beat - f * 0.75 - j * 0.4) * (bareHand ? 6 * calm : 1.8);
      // One after the other the fingers lift and come down again.
      const lift = Math.max(0, Math.sin(clamp((tap - 7 - (3 - f) * 0.16) / 0.55, 0, 1) * Math.PI)) * (bareHand ? 24 * calm : side || base !== TRIGGER ? 13 : 4) * (j === 2 ? 0.4 : 1);
      const rub = bareHand ? Math.sin(clock * 13 + f * 0.5) * 7 * pinch * (j ? 1 : 0.4) + Math.sin(clock * 9 + f * 0.9) * 13 * scratch * (j ? 1 : 0.5) : 0;
      const trigger = base === TRIGGER && !f ? kick * 20 : 0, grab = !bareHand && !thrown ? work * 4 : 0, cut = id === "scissors" ? (0.16 - snip) * 26 : 0;
      return breath - lift + rub + trigger + grab + cut;
    }));
  });
}
const blades = named("scissors", "blade"), bar = named("saw", "bar")[0] as THREE.Mesh, chain = named("saw", "chain")[0], fume = named("saw", "smoke")[0] as THREE.InstancedMesh;
const carrot = named("deer", "carrot")[0], horns = named("deer", "horns")[0], nose = named("deer", "nose")[0] as THREE.Mesh, halo = named("deer", "halo")[0] as THREE.Sprite;
const nextRocket = named("rocket", "tip")[0], fuse = named("rocket", "spark")[0] as THREE.InstancedMesh, hot = named("rocket", "hot")[0], backfire = named("rocket", "smoke")[0] as THREE.InstancedMesh, clapper = named("sleigh", "clapper")[0], candy = named("cane", "cane")[0], snowLoad = named("snow", "snow")[0], toy = named("train", "toy")[0];
const carrotAt = carrot.position.z, rocketAt = nextRocket.position.z, hornsAt = horns.position.clone(), FUSE = ["#ffffff", "#ffe58a", "#ffb02e", "#ff6a1e"].map((c) => new THREE.Color(c));
const piecesOf = (id: string, ...names: string[]) => names.map((n) => models[TOOLS.findIndex((t) => t.id === id)].getObjectByName(n)!);
const [baubles] = piecesOf("bauble", "drum"), [hearth, hearthGlow, soot] = piecesOf("fire", "flame", "halo", "smoke"), [bird] = piecesOf("penguin", "load"), [bright, orbit] = piecesOf("wand", "bright", "orbit"), [reel, moonHook] = piecesOf("moon", "drum", "moon"), [swirl] = piecesOf("globe", "galaxy");
const birdAt = bird.position.clone(), moonAt = moonHook.position.z;
let drumTurn = 0;
const barAt = bar.position.y, candyAt = candy.rotation.clone(), loadAt = snowLoad.position.y, toyAt = toy.position.clone();
let chainWay = 0, chainSpeed = 0, blastAge = 9, swayed = 0, swaySpeed = 0;
/** Moves the small pieces of a tool: `spot` gives place and size of a piece, k runs from 0 (new) to 1 (gone). */
const piece = new THREE.Object3D();
function fly(m: THREE.InstancedMesh, rate: number, spot: (i: number, k: number, seed: number) => void) {
  for (let i = 0; i < m.count; i++) {
    const age = clock * rate + i / m.count, k = age % 1;
    piece.rotation.set(0, 0, 0);
    spot(i, k, Math.floor(age) * 7.31 + i * 2.4);
    piece.updateMatrix();
    m.setMatrixAt(i, piece.matrix);
  }
  m.instanceMatrix.needsUpdate = true;
}
/** Every tool lives: the chain runs, the nose glows, the fuse burns and the bell swings. */
function liveTool(dt: number) {
  const pull = cutting();
  const id = TOOLS[tool].id;
  if (id === "saw") {
    // It idles slowly and speeds up in the paper.
    chainSpeed += ((pull ? 620 : 130) - chainSpeed) * Math.min(1, dt * 6);
    chain.userData.run((chainWay += chainSpeed * dt));
    bar.position.y = chain.position.y = barAt + Math.sin(clock * 120) * 0.003;
    grip.position.x += Math.sin(clock * 90) * (pull ? 0.005 : 0.0014);
    grip.position.y += Math.sin(clock * 73) * (pull ? 0.004 : 0.001);
    grip.rotation.z = Math.sin(clock * 47) * (pull ? 0.012 : 0.003);
    fly(fume, pull ? 2.2 : 0.9, (_, k, s) => { piece.position.set(Math.sin(s) * 0.03 - k * 0.05, k * 0.26, 0.02 + k * (0.1 + 0.05 * Math.cos(s * 3))); piece.scale.setScalar((0.01 + k * 0.045) * Math.min(1, (1 - k) * 3)); });
  } else if (id === "deer") {
    // The nose flares, the carrot jumps back and the antlers shake.
    const glow = Math.max(kick, 0.12 + Math.sin(clock * 3) * 0.06);
    (nose.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + glow * 4;
    halo.material.opacity = glow;
    halo.scale.setScalar(0.16 + glow * 0.5);
    carrot.position.z = carrotAt + kick * kick * 0.13;
    horns.rotation.z = Math.sin(clock * 46) * kick * 0.12;
    horns.position.copy(hornsAt).y += kick * 0.012;
    grip.rotation.x = kick * 0.3;
  } else if (id === "rocket") {
    blastAge += dt;
    // The next rocket slides in from behind.
    nextRocket.position.z = rocketAt + ease(clamp(wait / 0.26, 0, 1)) * 0.36;
    fly(fuse, 2.6, (i, k, s) => {
      const a = s * 5.1, up = Math.sin(s * 3.7), far = k * (0.1 + 0.09 * Math.abs(Math.sin(s * 9.3)));
      piece.position.set(Math.cos(a) * far, up * far * 0.8 + far * 0.5 - k * k * 0.1, Math.sin(a) * far);
      piece.lookAt(piece.position.clone().multiplyScalar(2));
      const w = 0.0042 * (1 - k);
      piece.scale.set(w, w, w * (1 + 4 * (1 - k)));
      fuse.setColorAt(i, FUSE[Math.min(3, Math.floor(k * 4))]);
    });
    if (fuse.instanceColor) fuse.instanceColor.needsUpdate = true;
    hot.scale.setScalar(rand(0.7, 1.3));
    // Smoke shoots out of the back after a shot.
    const old = blastAge * 1.8;
    fly(backfire, 0, (i) => { const a = i * 2.4, k = clamp(old - (i % 4) * 0.05, 0, 1); piece.position.set(Math.cos(a) * 0.07 * (0.4 + k), Math.sin(a) * 0.07 * (0.4 + k) + k * 0.06, k * (0.16 + (i % 3) * 0.07)); piece.scale.setScalar(old < 1.2 ? 0.05 * Math.sin(k * Math.PI) : 0); });
    grip.rotation.x = kick * 0.34;
  } else if (id === "cane") {
    // It is gone from your hand while it flies, and comes back.
    const away = clamp(wait / 0.45, 0, 1);
    candy.scale.setScalar(away > 0.25 ? 0.001 : 1 - away * 2);
    candy.rotation.set(candyAt.x - kick * 0.9, candyAt.y, candyAt.z + Math.sin(clock * 2) * 0.05);
  } else if (id === "snow") {
    grip.position.z += kick * 0.05;
    grip.position.y += kick * 0.01;
    snowLoad.position.y = loadAt + Math.sin(clock * 60) * kick * 0.006;
    snowLoad.scale.setScalar(1 - kick * 0.12);
  } else if (id === "bauble") {
    // The drum moves on by one bauble after every shot.
    drumTurn += (Math.ceil(counts.shots) * 1.047 - drumTurn) * Math.min(1, dt * 12);
    baubles.rotation.z = drumTurn;
    grip.rotation.x = kick * 0.28;
    grip.position.z += kick * 0.05;
  } else if (id === "fire") {
    hearth.scale.set(1, (1 + Math.sin(clock * 17) * 0.09 + Math.sin(clock * 29) * 0.06) * (1 + kick * 0.3), 1 + Math.sin(clock * 13) * 0.06);
    (hearthGlow as THREE.Sprite).material.opacity = 0.3 + Math.sin(clock * 11) * 0.06 + kick * 0.4;
    fly(soot as THREE.InstancedMesh, down ? 1.6 : 0.6, (_, k, s) => { piece.position.set(Math.sin(s) * 0.02 - k * 0.03, k * 0.24, k * 0.07); piece.scale.setScalar((0.01 + k * 0.04) * Math.min(1, (1 - k) * 3)); });
    grip.position.z += kick * 0.025;
  } else if (id === "penguin") {
    // He pops out, and the next one climbs up and looks back at you.
    const up = ease(1 - clamp(wait / 0.3, 0, 1));
    bird.position.set(birdAt.x, birdAt.y + Math.abs(Math.sin(clock * 3)) * 0.006 * up, birdAt.z + (1 - up) * 0.12);
    bird.scale.setScalar(Math.max(0.001, up));
    bird.rotation.y = Math.PI + 1 + Math.sin(clock * 0.8) * 0.5;
    grip.rotation.x = kick * 0.3;
    grip.position.z += kick * 0.06;
  } else if (id === "wand") {
    bright.rotation.y = 1.1 + Math.sin(clock * 1.4) * 0.3 + kick * 6.283;
    bright.scale.setScalar(1 + kick * 0.35);
    orbit.rotation.y = clock * 1.6;
    grip.rotation.x = -kick * 0.7;
  } else if (id === "moon") {
    drumTurn += dt * (0.3 + kick * 24);
    reel.rotation.z = drumTurn;
    moonHook.position.z = moonAt - Math.sin(clamp(kick, 0, 1) * Math.PI) * 0.35;
    moonHook.rotation.z = Math.sin(clock * 1.5) * 0.12;
    grip.rotation.x = kick * 0.2;
  } else if (id === "globe") {
    swirl.rotation.z = -clock * (0.7 + kick * 3);
    grip.rotation.set(-kick * 0.2, 0, Math.sin(clock * 50) * kick * 0.06);
  } else if (id === "train") {
    // The toy rolls in your hand and jumps forward when you call the real one.
    toy.position.set(toyAt.x, toyAt.y + Math.abs(Math.sin(clock * 9)) * 0.004, toyAt.z - kick * 0.14);
    grip.rotation.x = -kick * 0.25;
  } else if (id === "sleigh") {
    // The bell swings on, and the clapper follows late.
    swaySpeed += (-swayed * 190 - swaySpeed * 5) * dt;
    swayed += swaySpeed * dt;
    grip.rotation.set(swayed * 0.5, 0, swayed);
    clapper.rotation.set(-swayed * 1.2, 0, -swayed * 1.9);
  }
}

// ---------------------------------------------------------------- state
type Phase = "play" | "last" | "open" | "star" | "lit" | "wrap" | "done";
let live = false, clock = 0, played = 0, left = TOTAL, cash = 0, shownLeft = TOTAL, shownCash = 0;
let phase: Phase = "play", since = 0, treeLight = 0, wrapped = 0;
let owned = 1, tool = 0, wait = 0, surprise = 80;
const levels = TOOLS.map(() => 0), train = HELPERS.map(() => 0), stands = STANDS.map(() => 0), ups = new Set<string>();
/** Everything you own, read again in every frame. */
let own: Mine = fresh();
/** A tool with everything that makes it stronger. */
const using = (i = tool) => {
  const t = upgraded(TOOLS[i], levels[i], size()), k = stronger(own) * gifted(gifts, 3) * (boosts.power > 0 ? 2 : 1) * (has("tangle") ? 2 : 1), fast = has("golem") ? 1.8 : 1;
  return { ...t, power: t.power * k, each: t.each * k, width: t.width * (boosts.frenzy > 0 ? 2.5 : has("tree") ? 1.7 : 1), speed: t.speed * fast, wait: t.wait && t.wait / fast };
};
/** The power you took from the last boss, and how long it stays. */
const aura = { id: "", t: 0 }, has = (id: string) => aura.t > 0 && aura.id === id;
/** Under the power of Old Snowbeard the paper cracks, so a side falls off much sooner. */
const bared = (w: Wall) => w.side.part / (has("frosty") ? 0.55 : 1), bare1 = (w: Wall) => bared(w) >= 1;
/** The circle stays full for a moment on the side that just came off. */
let offWall: Wall | null = null, offTill = 0;
/** How far the circle is: the paper that is really torn. Full means that this side loses one layer. */
const circle = (w?: Wall) => (!w ? 0 : w === offWall && clock < offTill ? 1 : bared(w));
/** Money from ripping and from the garden: what came in since the last frame, and per second over the last minute. */
let flow = 0, income = 0;
/** Money per second on the screen: like income, but it follows the last seconds. */
let pace = 0, paceAt = 0;
const goal = () => prizeGoal(income);
let yaw = 0, pitch = 0.2;
const me = V(0, EYE, BIG / 2 + 7.4), push = V();
const keys = new Set<string>();
const pointer = new THREE.Vector2();
let down = false, locked = false, turning = false;
/** What the player has done, for the achievements. */
const counts = freshCounts(), won = new Set<string>();
let cat = false, stolen = 0;
/** Seconds left of every bonus. They work at the same time. */
const boosts: Record<Boost, number> = { gold: 0, rush: 0, storm: 0, frenzy: 0, clot: 0, power: 0 };
/** Meals Santa has had, the gifts he gave by kind, and how long the present stays calm. */
let santaLevel = 0, gifts = GIFTS.map(() => 0), calm = 0, rage = 0, ripAgain = 0;
const angry = () => phase === "play" && left <= ANGRY.from && calm <= 0;
/** How many times a dollar counts right now. */
const richness = () => (boosts.gold > 0 ? BOOST : 1) * (has("king") ? 2 : 1) * (boosts.clot > 0 ? 0.5 : 1) * (angry() ? ANGRY.pays : 1) * gifted(gifts, 0) * richer(own);
/** `run` is how far this swipe has gone to one side. It starts again when you turn back. */
let pull: { wall: Wall; x: number; y: number; run: number; /** Paper torn in this swipe. */ got: number; dir: THREE.Vector2; ribbon?: Ribbon; point: THREE.Vector3 } | null = null;
/** How the present looks at a tool, once the first shock is over. */
const FEAR: Partial<Record<(typeof TOOLS)[number]["id"], Mood>> = { scissors: "grin", saw: "scared", cane: "grin", bauble: "beg", deer: "beg", snow: "grin", fire: "scared", rocket: "scared", penguin: "beg", train: "scared", wand: "beg", sleigh: "beg", moon: "scared", globe: "scared" };
let held = 0, dread = 0, hurt: Mood = "ouch", hurtAt = 0;
let speed = 0, shake = 0, squash = 0, pain = 0, pop = 0, idle = 0, /** Seconds since you last worked. */ lazy = 0, ripped = false, kick = 0;
let hop: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
const size = () => sizeAt(left);
walls.forEach((w) => w.fresh(BIG));

// ---------------------------------------------------------------- talking
const said: Record<string, number> = {};
let chatAt = 0, words = "", letters = 0, hush = 0, mouth = 0, syllable = 0, mile = 0;
const waiting: string[] = [];
/** Lines that start with a star belong to the narrator. */
let teller = false;
const told = new Set<string>();
/** Remarks you already heard, and how long the narrator has been silent. */
const heard = new Set<string>();
let quietFor = 0, knew: Life | null = null, knewAge = 0, lookIn = 0;
function speak(text: string) {
  teller = text[0] === "*";
  words = teller ? text.slice(1) : text;
  letters = 0;
  hush = 2.4;
  if (teller) quietFor = 0;
  if (teller) narrate(words);
  else hushNarrator();
  if (!teller) $("#bubble").textContent = words;
}
/** The narrator waits until the present has finished talking. */
function tell(key: keyof typeof STORY) {
  if (told.has(key)) return;
  told.add(key);
  waiting.push(`*${STORY[key]}`);
}
const announce = (text: string) => (waiting.length = 0, speak(text));
function say(group: keyof typeof LINES, important = false) {
  // Small talk is rare, so you can look at the present and not at text.
  if (!important && (hush > 0 || waiting.length || clock < chatAt)) return;
  chatAt = clock + 13;
  const i = said[group] ?? 0, list = LINES[group];
  if (i >= list.length && !["side", "idle", "robbed", "better", "upgrade"].includes(group)) return;
  said[group] = i + 1;
  if (important) announce(list[i % list.length]);
  else waiting.push(list[i % list.length]);
}
function talk(dt: number) {
  if (letters < words.length) {
    letters += dt * (teller ? narratorPace() : 26);
    syllable -= dt;
    const c = words[Math.min(words.length - 1, Math.floor(letters))];
    if (!teller && syllable < 0 && /[a-z0-9]/i.test(c)) {
      syllable = 0.08;
      const loud = c === c.toUpperCase() && /[A-Z]/.test(c), f = (loud ? 640 : 460) + (c.toLowerCase().charCodeAt(0) % 9) * 24 + (BIG - size()) * 16;
      tone(f, f * rand(0.86, 1.22), 0.085, loud ? 0.13 : 0.085, "triangle", 0.1);
      tone(f * 2, f * 1.9, 0.05, 0.02, "square");
      mouth = 1;
    }
  } else if ((hush -= dt) < 0) {
    if (waiting.length) speak(waiting.shift()!);
    else words = "";
  }
  mouth = Math.max(0, mouth - dt * 11);
}

// ---------------------------------------------------------------- ripping
const ray = new THREE.Raycaster(), plane = new THREE.Plane(), middle = new THREE.Vector2();
const aim = () => ray.setFromCamera(locked ? middle : pointer, camera);
/** Whether you point at something this many metres big. A fingertip is wide, so on a phone 44 pixels next to it still count. */
const onIt = (at: THREE.Vector3, metres: number) => ray.ray.distanceToPoint(at) < Math.max(metres, touch ? (at.distanceTo(camera.position) * Math.tan((camera.fov * Math.PI) / 360) * 88) / innerHeight : 0);
const look = () => { aim(); return ray.intersectObjects(walls.map((w) => w.mesh), false)[0]; };
const normalOf = (w: Wall) => V(Math.sin((w.i * Math.PI) / 2), 0, Math.cos((w.i * Math.PI) / 2));
const onWall = (w: Wall, x: number, y: number) => w.mesh.localToWorld(V(x - 0.5, y - 0.5, 0));
/** Metres from you to a side, however high you aim. */
const gapTo = (w: Wall) => { const n = normalOf(w); return (me.x - present.position.x) * n.x + (me.z - present.position.z) * n.z - size() / 2; };
const reaches = (w: Wall) => gapTo(w) <= (phase === "last" ? 4 : TOOLS[tool].range);
function grab() {
  if (hop || (phase !== "play" && phase !== "last") || TOOLS[tool].wait) return false;
  const hit = look();
  if (!hit || !reaches(hit.object.userData.wall)) return false;
  // A second press lets the old strip go first. Else it would hang in the air forever.
  if (pull) letGo();
  pull = { wall: hit.object.userData.wall, x: hit.uv!.x, y: hit.uv!.y, run: 0, got: 0, dir: new THREE.Vector2(), point: hit.point.clone() };
  puff(1500, 0.05, 0.1);
  return true;
}
function letGo() {
  if (pull?.ribbon) {
    pull.ribbon.held = false;
    pull.ribbon.old.forEach((o, i) => { o.y -= 0.02 + i * 0.002; });
    puff(1100, 0.12, 0.12);
  }
  pull = null;
}
/** Who rips right now, for the trophies. */
let by: By = "by_hands";
/** Layers per second you would rip if the paper did not brace itself, over the last seconds. `torn` is this frame.
 *  shortcut: it starts at zero after a reload, so the first few seconds are a little faster. Save it if somebody reloads for that. */
let rate = 0, torn = 0;
function earn(power: number, pays: number) {
  if (phase !== "play") return 0;
  const ripped = TOTAL - left, hard = tough(ripped);
  torn += power / hard;
  const n = Math.min(left - 1, (power / hard) * braced(rate, ripped)), money = n * hard * pays * richness();
  left -= n;
  cash += money;
  flow += money;
  counts[by] += n;
  counts.money += money;
  let next: (typeof MILESTONES)[number] | undefined;
  while (mile < MILESTONES.length && left <= MILESTONES[mile][0]) next = MILESTONES[mile++];
  if (next) {
    // Skip lines that a strong tool has already passed.
    (waiting.length = 0, waiting.push(next[1]));
    if (next[2]) plan(next[2]);
    if (left <= ANGRY.from) tell("half");
  }
  if (left <= 1) toLast();
  return money;
}
/** A trick that is about to happen. The present crouches and shakes first, so a jump is never a surprise. */
let soon: { kind: Trick; t: number } | null = null;
function plan(kind: Trick) {
  soon = { kind, t: kind === "hop" ? 1.9 : 0.9 };
}
function trick(kind: Trick) {
  if (phase !== "play" || boss) return;
  const s = size(), mid = present.position.clone().setY(s * 0.8), toMe = me.clone().sub(mid).setY(0).normalize();
  surprise = rand(70, 115);
  if (kind === "hop") counts.hops++;
  if (kind === "sneeze") counts.sneezes++;
  if (kind === "hop") {
    letGo();
    const spots = [[0, 0], [-8, 2], [8, 2], [0, -8.5], [-7, -7], [7, -7], [0, 8]].map(([x, z]) => V(x, 0, z)).filter((p) => p.distanceTo(present.position) > 5 && Math.hypot(p.x - me.x, p.z - me.z) > s / 2 + 5);
    hop = { from: present.position.clone(), to: spots[Math.floor(Math.random() * spots.length)] ?? V(), t: 0 };
    tone(260, 720, 0.3, 0.25, "triangle", 0.3);
  } else if (kind === "bribe") {
    const money = Math.round((goal() * 0.12) / 10) * 10;
    cash += money;
    gained(money, "BRIBE");
    for (let i = 0; i < 46; i++) sparks.add(mid, toMe.clone().multiplyScalar(rand(4, 11)).add(V(rand(-3, 3), rand(3, 8), rand(-3, 3))), "#ffd05a", rand(0.3, 0.6), rand(1, 2));
    [988, 1319, 1568, 1976].forEach((f, i) => setTimeout(() => bell(f, 0.12), i * 70));
  } else {
    push.copy(toMe).multiplyScalar(13);
    shake = 1.2;
    pain = 1;
    squash = 1;
    boom(0.8);
    puff(1800, 0.8, 0.9, 300, 0.5);
    for (let i = 0; i < 130; i++) { const c = gift.papers[i % gift.papers.length].colors; scrap(mid.clone().add(V(rand(-1, 1), rand(-2, 0.5), rand(-1, 1)).multiplyScalar(s / 3)), toMe.clone().multiplyScalar(rand(7, 17)).add(V(rand(-5, 5), rand(1, 7), rand(-5, 5))), rand(0.12, 0.4), c[i % c.length]); }
  }
}
const seen = new Set<string>();
let showAt = 0, sheetAt = 0;
/** What a special paper does when its side is finished. */
function finale(w: Wall, fx: Wall["top"]["fx"], t = using()) {
  // At the end many sides finish every second, so the show is not allowed to pile up.
  if (fx === "none" || clock < showAt) return;
  showAt = clock + 0.5;
  const s = size(), n = normalOf(w), all = (many: number, colors: string[], big: number, life: number) => { for (let i = 0; i < many; i++) sparks.add(onWall(w, Math.random(), Math.random()), n.clone().multiplyScalar(rand(0.5, 5)).add(V(rand(-2, 2), rand(-1, 4), rand(-2, 2))), colors[i % colors.length], rand(0.3, 1) * big, rand(0.6, 1) * life); };
  if (fx === "glitter") (all(60, ["#ffd9e4", "#ff7aa0", "#ffd36b"], 0.35, 2), [2093, 2637, 3136, 3951].forEach((f, i) => setTimeout(() => bell(f, 0.04), i * 45)));
  if (fx === "aurora") (all(46, ["#6ff0c0", "#b98cff", "#7fd4ff"], 0.8, 2.2), [523, 784, 1175].forEach((f, i) => setTimeout(() => bell(f, 0.09), i * 120)));
  if (fx === "rainbow") (all(80, ["#ff6b6b", "#ffd36b", "#7dff9a", "#6bd0ff", "#c58bff"], 0.7, 1.8), jingle());
  if (fx === "ice") { for (let i = 0; i < 40; i++) scrap(onWall(w, Math.random(), Math.random()), n.clone().multiplyScalar(rand(1, 7)).add(V(rand(-3, 3), rand(0, 5), rand(-3, 3))), rand(0.08, 0.3), i % 3 ? "#cdeefb" : "#ffffff"); [3200, 2700, 3900, 2300].forEach((f, i) => setTimeout(() => tone(f, f * 0.8, 0.16, 0.05, "triangle", 0.7), i * 40)); }
  if (fx === "lights") (all(40, ["#ffcf5e", "#ff5a4a", "#5fd08a", "#6db8ff"], 0.6, 1.4), boosts.power = Math.max(boosts.power, 8));
  // Late in the game many sides fall every second, so a gingerbread side only brings the next cookie closer.
  if (fx === "ginger" && cookieAge < 0 && cookieIn < 35 && !boss) bake(true);
  if (fx === "cracker") {
    all(70, FIRE, 0.7, 1.2);
    boom(0.7);
    shake = 1;
    // The holes grow a moment later, so one bang never starts the next one in the same step.
    setTimeout(() => {
      if (phase !== "play") return;
      for (const o of walls) if (o !== w) for (let i = 0; i < 3; i++) { const x = rand(0.15, 0.85), y = rand(0.2, 0.85); earn(layersFor(o.tear(x, y, x, y, Math.min(0.6, 2.6 / s)), t), o.top.pays); if (phase !== "play") return; sparks.add(onWall(o, x, y).addScaledVector(normalOf(o), 0.5), V(), "#ffb45e", 3, 0.3); if (i === 2 && o.side.part >= 1) finishSide(o, t); }
      puff(500, 0.3, 0.5, 120, 0.5);
    }, 180);
  }
}
/** A swipe this long, in parts of a side, rolls the sheet off in one piece when it tears the last of it. */
const PEEL = 0.6;
function finishSide(w: Wall, t = using(), part = 1, way = 0) {
  const s = size(), n = normalOf(w), colors = w.top.colors;
  const whole = !way, prize = Math.random() < part, money = earn(sideBonus(t) * part, w.top.pays);
  if (phase !== "play") return;
  gained(money, whole ? "SIDE DONE" : "ONE PIECE!");
  if (way && counts.peels === 1) toast("ONE PIECE!", "The whole sheet of this side");
  if (whole && !counts.peels && counts.sides === 1) toast("Fill the circle", "When it is full, the layer in front of you comes off");
  counts.sides++;
  if (way) counts.peels++;
  (offWall = w, offTill = clock + (boosts.frenzy > 0 ? 0.25 : 0.45));
  if (w.top.name && prize) counts.special++;
  if (boosts.frenzy > 0) ripAgain = clock + 0.3;
  for (let i = 0; i < 42; i++) scrap(onWall(w, Math.random(), Math.random()), n.clone().multiplyScalar(rand(1, 6)).add(V(rand(-2, 2), rand(0, 5), rand(-2, 2))), rand(0.12, 0.45) * Math.min(1, s / 3), colors[i % colors.length]);
  sheets.sort((a, b) => b.t - a.t)[0].drop(w, s, way);
  const done = w.top.fx;
  w.depth++;
  w.fresh(s);
  if (pull?.wall === w) letGo();
  squash = 1;
  shake = Math.max(shake, 0.45);
  pain = 1;
  pop = 1;
  puff(800, 0.35, 0.3, 260, 0.4);
  if (clock > sheetAt) (sheetAt = clock + 0.3, sample("sheet", 0.5));
  tone(120, 45, 0.3, 0.3);
  [660, 880, 1320].forEach((f, i) => setTimeout(() => bell(f, 0.09), i * 60));
  // The name of a paper shows the first time only.
  if (w.top.name && !seen.has(w.top.name)) (seen.add(w.top.name), toast(w.top.name, w.top.about));
  say(w.top.kind === "foil" ? "gold" : "side");
  if (prize) finale(w, done, t);
}
/** The edge that a hand tool leaves: ripped by fingers, zigzag from scissors, spikes from the saw. */
let notch = 1;
function jag(id: string, w: Wall, x: number, y: number, dx: number, dy: number, wide: number) {
  const l = Math.hypot(dx, dy) || 1, nick = (side: number, far: number, thick: number) => w.tear(x, y, x - (dy / l) * side * wide * far, y + (dx / l) * side * wide * far, wide * thick);
  notch = -notch;
  if (id === "hands") return Math.random() < 0.4 ? nick(notch, rand(0.42, 0.62), rand(0.14, 0.3)) : 0;
  if (id === "scissors") return nick(notch, 0.58, 0.1);
  return nick(1, rand(0.55, 0.72), 0.09) + nick(-1, rand(0.55, 0.72), 0.09);
}
function rip(dt: number) {
  speed = 0;
  const p = pull;
  if (!p) return;
  if (!reaches(p.wall)) return letGo();
  const last = phase === "last", t = using(), w = p.wall, s = size(), n = normalOf(w), width = last ? 0.3 : boosts.frenzy > 0 ? s * 3 : t.width;
  // Your aim is already on the next face: the tear runs to the corner and then around it, still in one piece.
  const over = look(), beside = over?.object.userData.wall as Wall | undefined, turnTo = !last && beside && beside !== w ? (beside.i === (w.i + 1) % 4 ? 1 : beside.i === (w.i + 3) % 4 ? -1 : 0) : 0;
  if (turnTo && reaches(beside!) && (turnTo > 0 ? p.x > 0.97 : p.x < 0.03)) return void ((p.wall = beside!), (p.x = turnTo > 0 ? 0 : 1), (p.run = 0));
  plane.setFromNormalAndCoplanarPoint(n, onWall(w, 0.5, 0.5));
  const to = turnTo ? onWall(w, turnTo > 0 ? 1 : 0, over!.uv!.y) : ray.ray.intersectPlane(plane, V());
  if (to) {
    const l = w.mesh.worldToLocal(to), x = clamp(l.x + 0.5, 0, 1), y = clamp(l.y + 0.5, 0, 1);
    // The tear follows your aim with a small delay, like stiff paper.
    let dx = (x - p.x) * Math.min(1, dt * 11), dy = (y - p.y) * Math.min(1, dt * 11);
    const far = Math.hypot(dx, dy) * s, cap = Math.min(1, ((last ? 1 : t.speed) * dt) / (far || 1));
    dx *= cap;
    dy *= cap;
    const metres = Math.hypot(dx, dy) * s;
    if (metres > 0.002) {
      const cut = w.tear(p.x, p.y, p.x + dx, p.y + dy, width / s), fresh = cut && cut + jag(t.id, w, p.x, p.y, dx, dy, width / s);
      share([w.i, p.x, p.y, p.x + dx, p.y + dy, width / s]);
      if (dx * p.run < 0 && Math.abs(dx) > 0.002) p.run = 0;
      p.run += dx;
      p.x += dx;
      p.y += dy;
      p.dir.lerp(new THREE.Vector2(dx, dy).normalize(), 0.3);
      speed = metres / dt;
      idle = lazy = 0;
      by = `by_${t.id}`;
      p.got += fresh;
      earn(layersFor(fresh, t), w.top.pays);
      if (!ripped) (ripped = true, hint(), say("first", true), tell("first"));
      if (fresh) pain = Math.max(pain, 0.7);
      const right = V(n.z, 0, -n.x), c = w.top.colors;
      if (t.id === "saw") {
        shake = Math.max(shake, 0.14);
        for (let i = 0; i < 4 + Math.min(levels[tool], 10) / 2; i++) scrap(onWall(w, p.x, p.y).addScaledVector(right, rand(-1, 1) * t.width * 0.3), n.clone().multiplyScalar(rand(2, 8)).add(V(rand(-3, 3), rand(0, 5), rand(-3, 3))), rand(0.08, 0.26), c[i % c.length]);
      } else if (fresh || p.ribbon) {
        if (!p.ribbon) {
          const a = Math.atan2(p.dir.y, p.dir.x), across = right.clone().multiplyScalar(-Math.sin(a)).add(V(0, Math.cos(a), 0));
          ribbons.push((p.ribbon = new Ribbon(w.top, Math.min(width, s * 0.6) * 0.95, across, onWall(w, p.x, p.y))));
          if (ribbons.length > 26) ribbons.shift()!.remove();
        }
        if (fresh) p.ribbon.length += metres * 1.6;
        if (Math.random() < 0.3) scrap(onWall(w, p.x, p.y), n.clone().multiplyScalar(rand(1, 3)).add(V(rand(-1, 1), rand(0, 2), 0)), rand(0.05, 0.14), c[0]);
        if (p.ribbon.length > 14) { const { x, y, run, got } = p; letGo(); pull = { wall: w, x, y, run, got, dir: new THREE.Vector2(dx, dy).normalize(), point: V() }; }
      }
      if (w.top.fx === "ice") { if (Math.random() < 0.35) tone(rand(2200, 4200), rand(1500, 2400), 0.06, 0.05, "triangle", 0.5); }
      else if (w.top.fx === "glitter" || w.top.fx === "rainbow") { if (Math.random() < 0.5) sparks.add(onWall(w, p.x, p.y).addScaledVector(n, 0.1), n.clone().multiplyScalar(rand(0.5, 2)).add(V(rand(-1, 1), rand(-1, 1.5), 0)), c[1 + Math.floor(Math.random() * (c.length - 1))], rand(0.12, 0.35), 0.9); }
      else if (w.top.kind === "bubble" && Math.random() < 0.6) tone(rand(500, 1100), rand(140, 260), 0.045, 0.14);
      if (phase === "last") { if (w.side.part * DONE > 0.5) toOpen(); }
      else if (circle(w) >= 1) {
        finishSide(w, t, 1, Math.abs(p.run) > PEEL ? Math.sign(p.run) : 0);
        // The rest of the same swipe does not start on the next layer.
        ripAgain = Math.max(ripAgain, offTill);
      }
    }
  }
  if (pull) pull.point.copy(onWall(w, pull.x, pull.y)).addScaledVector(n, 0.04);
}

// ---------------------------------------------------------------- things you throw
type Kind = "cane" | "bauble" | "deer" | "snow" | "fire" | "rocket" | "penguin" | "train" | "wand" | "sleigh" | "moon" | "globe";
/** Something in the air. `end` is where it goes, `out` points away from there, `land` is what happens. */
type Shot = { kind: Kind; mesh: THREE.Object3D; from: THREE.Vector3; end: () => THREE.Vector3; out: () => THREE.Vector3; land: () => void; t: number; v: THREE.Vector3; hit: boolean; /** Who threw it, and where they looked. */ home: () => THREE.Vector3; yaw: number };
/** How each one flies and lands: from the hand, over the ground or out of the sky, then seconds in the air, size, scraps, noise, shake, sparks and flash. `gone` ones burst when they hit, the others bounce off. */
const FLIGHT: Record<Kind, { way: "hand" | "ground" | "sky"; gone?: boolean; trail?: string; build: () => THREE.Object3D; time: number; scale: number; scraps: number; noise: number; shake: number; sparks: number; flash: number }> = {
  cane: { way: "hand", build: flyingCane, time: 0.34, scale: 1, scraps: 20, noise: 0.28, shake: 0.22, sparks: 0, flash: 1.4 },
  bauble: { way: "hand", gone: true, build: flyingBauble, time: 0.46, scale: 1, scraps: 26, noise: 0.42, shake: 0.4, sparks: 22, flash: 3 },
  deer: { way: "ground", build: reindeer, time: 0.62, scale: 1.6, scraps: 34, noise: 0.45, shake: 0.5, sparks: 0, flash: 1.5 },
  snow: { way: "hand", gone: true, build: snowball, time: 0.26, scale: 1, scraps: 8, noise: 0, shake: 0.12, sparks: 6, flash: 0 },
  fire: { way: "hand", gone: true, trail: "#ff8a2a", build: fireball, time: 0.3, scale: 1, scraps: 9, noise: 0, shake: 0.12, sparks: 9, flash: 2 },
  rocket: { way: "hand", gone: true, trail: "#ffb45e", build: firework, time: 0.3, scale: 1.3, scraps: 24, noise: 0.6, shake: 0.45, sparks: 34, flash: 5 },
  penguin: { way: "hand", build: flyingPenguin, time: 0.42, scale: 0.6, scraps: 32, noise: 0.4, shake: 0.5, sparks: 0, flash: 1.6 },
  train: { way: "ground", build: toyTrain, time: 0.8, scale: 1.25, scraps: 70, noise: 0.9, shake: 1, sparks: 40, flash: 6 },
  wand: { way: "sky", gone: true, trail: "#ffd23c", build: fallingStar, time: 0.6, scale: 1.2, scraps: 60, noise: 0.8, shake: 0.9, sparks: 90, flash: 9 },
  sleigh: { way: "sky", build: sleigh, time: 0.85, scale: 1.5, scraps: 90, noise: 1, shake: 1.3, sparks: 80, flash: 9 },
  moon: { way: "sky", build: fallingMoon, time: 1, scale: 1.25, scraps: 110, noise: 1, shake: 1.6, sparks: 70, flash: 11 },
  globe: { way: "hand", gone: true, trail: "#a86bff", build: blackHole, time: 0.9, scale: 1, scraps: 130, noise: 1, shake: 1.5, sparks: 110, flash: 10 },
};
/** The sparks behind a thing you throw have the colours of its coat: candy, frost, gold, northern lights. */
const COATS = [["#ff4a4a", "#ffffff", "#ff8a8a"], ["#8fd4ff", "#ffffff", "#5aa8ff"], ["#ffc93a", "#ffe58a", "#ff9d1e"], ["#5affb0", "#b06aff", "#5ad0ff"]];
const shots: Shot[] = [], spare = new Map<Kind, THREE.Object3D[]>();
function fire() {
  const t = using();
  if (!t.wait || wait > 0 || hop || phase !== "play") return;
  const foe = aimBoss(), hit = foe ? undefined : look();
  if (!foe && (!hit || !reaches(hit.object.userData.wall))) return;
  wait = t.wait;
  counts.shots++;
  idle = lazy = 0;
  kick = 1;
  blastAge = 0;
  swaySpeed = 9;
  if (!ripped) (ripped = true, hint());
  const kind = t.id as Kind, hand = grip.localToWorld(kind === "rocket" ? V(-0.13, 0.25, -0.9) : kind === "cane" ? V(-0.05, 0.3, -0.3) : V(-0.1, 0.2, -0.75));
  const shot = launch(kind, levels[tool], me, yaw, hand);
  if (foe) {
    const out = () => (shot.home().sub(bossMiddle()).setY(0).normalize()), end = skinSpot();
    shots.push({ ...shot, end, out, land: () => {
      if (!boss) return;
      const pain = bossHit(boss.k, using(TOOLS.findIndex((k) => k.id === kind)), using(owned - 1));
      burst(kind, end(), out(), pain ? BITS[bossId()] : ["#ffffff", "#ffd05a"], 0.5);
      if (pain) strike(end(), out(), Math.min(1.7, 0.9 + FLIGHT[kind].shake * 0.6));
      hurtBoss(pain, end());
    } });
    friends?.link.shots.push([tool, 4, 0, 0]);
  } else {
    const w: Wall = hit!.object.userData.wall, { x, y } = hit!.uv!;
    shots.push({ ...shot, end: () => onWall(w, x, y), out: () => normalOf(w), land: () => blast(w, x, y, kind) });
    friends?.link.shots.push([tool, w.i, x, y]);
  }
  shotSound(kind);
}
/** Puts a thing in the air that you or a friend threw. */
function launch(kind: Kind, level: number, who: THREE.Vector3, turned: number, hand: THREE.Vector3) {
  const f = FLIGHT[kind], mesh = spare.get(kind)?.pop() ?? f.build(), side = V(Math.cos(turned), 0, -Math.sin(turned)), ahead = V(-Math.sin(turned), 0, -Math.cos(turned)), flip = Math.random() < 0.5 ? -1 : 1, at = who.clone();
  const from = f.way === "hand" ? hand.clone() : kind === "deer" ? at.clone().setY(0).addScaledVector(side, rand(2.6, 4) * flip).addScaledVector(ahead, -1.5) : kind === "train" ? at.clone().setY(0).addScaledVector(side, 9 * flip).addScaledVector(ahead, -7) : at.clone().addScaledVector(side, rand(-16, 16)).addScaledVector(ahead, -6).setY(kind === "moon" ? 34 : 24);
  (mesh.userData.coat ??= wear(mesh, kind, world.shine)).value = coatOf(level);
  mesh.position.copy(from);
  mesh.rotation.set(0, 0, 0);
  mesh.scale.setScalar((mesh.userData.big = f.scale * (1 + Math.min(level, 10) * 0.05)));
  scene.add(mesh);
  return { kind, mesh, from, t: 0, v: V(), hit: false, home: () => (who === me ? me.clone() : at.clone()), yaw: turned };
}
/** `far` makes the sounds of friends quieter. */
function shotSound(kind: Kind, far = 1) {
  if (kind === "rocket") (puff(1200, 0.35 * far, 0.5, 4200, 0.3), tone(500, 1900, 0.28, 0.08 * far, "sine", 0.3));
  else if (kind === "snow") (puff(500, 0.1 * far, 0.35, 160), tone(190, 90, 0.08, 0.16 * far, "triangle"));
  else if (kind === "cane") (puff(1500, 0.2 * far, 0.22, 700), tone(620, 980, 0.16, 0.06 * far, "sine", 0.2));
  else if (kind === "bauble") (puff(420, 0.22 * far, 0.18, 140), tone(260, 90, 0.12, 0.2 * far, "triangle"), bell(1568, 0.04 * far));
  else if (kind === "fire") (puff(700, 0.2 * far, 0.28, 2400), tone(110, 60, 0.14, 0.08 * far, "sawtooth"));
  else if (kind === "penguin") (tone(170, 70, 0.14, 0.22 * far, "triangle"), tone(720, 1240, 0.11, 0.07 * far, "square", 0.1), setTimeout(() => tone(980, 640, 0.13, 0.06 * far, "square", 0.1), 110));
  else if (kind === "wand") [1047, 1319, 1568, 2093, 2637].forEach((f, i) => setTimeout(() => bell(f, 0.07 * far), i * 45));
  else if (kind === "moon") (tone(70, 190, 0.9, 0.2 * far, "sine", 0.3), tone(140, 380, 0.9, 0.08 * far, "triangle", 0.3), puff(300, 0.3 * far, 0.9, 90));
  else if (kind === "globe") (tone(320, 36, 0.9, 0.2 * far, "sine", 0.4), tone(480, 54, 0.9, 0.08 * far, "sawtooth", 0.4), puff(2600, 0.2 * far, 0.8, 120));
  else if (kind === "train") for (const k of [0, 1]) setTimeout(() => { tone(660, 640, 0.22, 0.1 * far, "square", 0.4); tone(830, 806, 0.22, 0.08 * far, "square", 0.4); }, k * 270);
  else jingle();
}
/** What a friend throws flies here, too. Their computer sends the torn paper, so this one only looks good. */
function friendShot(f: Friend, [i, side, x, y]: [number, number, number, number]) {
  const kind = TOOLS[i]?.id as Kind;
  if (!FLIGHT[kind] || !f.mesh.visible || shots.length > 40 || (phase !== "play" && phase !== "last") || (side === 4 && !boss)) return;
  const w = walls[side], who = f.mesh.position.clone().setY(EYE), shot = launch(kind, f.to.lv, who, f.to.yaw, f.muzzle());
  const end = side === 4 ? skinSpot(who) : () => onWall(w, x, y), out = side === 4 ? () => who.clone().sub(bossMiddle()).setY(0).normalize() : () => normalOf(w);
  shots.push({ ...shot, end, out, land: () => (burst(kind, end(), out(), side === 4 ? ["#ffffff", "#ffd05a"] : w.top.colors, 0.35, 0.4), side === 4 && boss && !boss.away && bossHit(boss.k, TOOLS[i], TOOLS[i]) && strike(end(), out(), 0.5, 0.35)) });
  f.kick = 1;
  shotSound(kind, 0.35);
}
/** Paper, sparks, light and noise at the place of a hit. */
function burst(kind: Kind, at: THREE.Vector3, n: THREE.Vector3, colors: string[], many = 1, far = 1) {
  const f = FLIGHT[kind], wide = using(TOOLS.findIndex((k) => k.id === kind)).width * 0.3, color = FIRE[Math.floor(Math.random() * FIRE.length)];
  for (let i = 0; i < f.scraps * many; i++) scrap(at.clone().add(V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(wide)), n.clone().multiplyScalar(rand(2, 10)).add(V(rand(-5, 5), rand(0, 7), rand(-5, 5))), rand(0.12, 0.42), colors[i % colors.length]);
  for (let i = 0; i < f.sparks * far; i++) sparks.add(at, V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 10)).addScaledVector(n, 3), kind === "snow" ? "#eef4ff" : kind === "fire" ? FIRE[i % 3] : kind === "globe" ? ["#c79aff", "#7a4dff", "#ffb8f0"][i % 3] : kind === "rocket" ? color : FIRE[i % 6], rand(0.25, 0.7), rand(0.5, 1.2));
  if (f.flash) sparks.add(at.clone().addScaledVector(n, 0.5), V(), "#ffb45e", f.flash, 0.28);
  HIT[kind]?.(far);
  if (f.noise) boom(f.noise * far * 0.8);
  else (puff(900, 0.09 * far, 0.3, 240), tone(150, 70, 0.07, 0.12 * far));
  shake = Math.max(shake, f.shake * (far < 1 ? 0.3 : 1));
}
function blast(w: Wall, x: number, y: number, kind: Kind) {
  const t = using(TOOLS.findIndex((k) => k.id === kind)), wide = Math.min(2.2, t.width / size());
  burst(kind, onWall(w, x, y), normalOf(w), w.top.colors);
  const spin = Math.random(), hole = (o: Wall, x: number, y: number, wide: number) => impact(kind, x, y, wide, spin).reduce((n, cut) => n + o.tear(...cut), 0);
  by = `by_${kind}`;
  share([w.i, x, y, spin, 0, wide, TOOLS.findIndex((k) => k.id === kind)]);
  earn(layersFor(hole(w, x, y, wide), t), w.top.pays);
  pain = 1;
  squash = Math.max(squash, kind === "snow" || kind === "fire" ? 0.35 : 0.7);
  if (phase !== "play") return;
  if (bare1(w)) finishSide(w);
  // The biggest ones also tear the sides next to the one they hit.
  if (t.sides) for (const k of [1, 3]) {
    const o = walls[(w.i + k) % 4];
    earn(layersFor(hole(o, 0.5, 0.5, wide * t.sides!), t), o.top.pays);
    if (phase === "play" && bare1(o)) finishSide(o);
  }
}
function stepShots(dt: number) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const b = shots[i], n = b.out(), end = b.end(), { time, way, trail, gone } = FLIGHT[b.kind], ground = way === "ground";
    b.t += dt;
    if (!b.hit) {
      const t = Math.min(1, b.t / time), p = b.mesh.position, was = p.clone();
      if (ground) {
        p.lerpVectors(b.from, end.clone().addScaledVector(n, 0.8), t);
        p.y = (b.kind === "deer" ? Math.abs(Math.sin(t * 9)) * 0.35 * (1 - t) : 0) + Math.max(0, end.y - 1.4) * ease((t - 0.55) / 0.45);
        // It starts small next to you and grows on the way, so it never hides the present.
        if (b.kind === "deer") (gallop(b.mesh, b.t), b.mesh.scale.setScalar(b.mesh.userData.big * (0.4 + 0.6 * Math.min(1, t * 1.6))));
        else sparks.add(p.clone().add(V(0, 2.6, 0)), V(rand(-0.5, 0.5), rand(1, 3), rand(-0.5, 0.5)), "#8d86a8", rand(0.6, 1.2), 0.7);
      } else p.lerpVectors(b.from, end, way === "sky" ? t * t * 0.4 + t * 0.6 : b.kind === "globe" ? t * t * (3 - 2 * t) : t);
      // The cane flies in a bow.
      if (b.kind === "cane") p.addScaledVector(V(Math.cos(b.yaw), 0.25, -Math.sin(b.yaw)), Math.sin(t * Math.PI) * 1.3);
      if (b.kind === "bauble") p.y += Math.sin(t * Math.PI) * 1.5;
      const dir = p.clone().sub(was);
      if (dir.lengthSq() > 1e-6) (b.mesh.up.set(0, 1, 0), b.mesh.lookAt(p.clone().add(dir)));
      if (b.kind === "cane") b.mesh.rotation.set(0, b.t * 26, 0);
      if (b.kind === "bauble") b.mesh.rotation.x = b.t * 14;
      if (b.kind === "wand") b.mesh.rotateZ(b.t * 9);
      if (b.kind === "moon") b.mesh.rotation.set(b.t * 1.5, b.t, 0);
      if (b.kind === "globe") (b.mesh.rotation.set(0.35, b.t * 5, 0), b.mesh.scale.setScalar(0.25 + ease(t) * 1.15));
      if (b.kind === "sleigh") b.mesh.children.forEach((d) => { if (d.name === "deer") gallop(d, b.t + d.position.x); });
      const coat = b.mesh.userData.coat.value as number, tail = coat ? COATS[coat - 1][Math.floor(rand(0, 3))] : trail ?? FIRE[Math.floor(rand(0, 6))];
      if (trail || coat || b.kind === "sleigh") sparks.add(p, V(rand(-1, 1), rand(-0.5, 1), rand(-1, 1)), tail, rand(0.3, 0.7), 0.5);
      if (t >= 1) {
        b.hit = true;
        b.v.copy(n).multiplyScalar(way === "sky" || b.kind === "train" ? 9 : 5).add(V(rand(-4, 4), way === "sky" ? 11 : b.kind === "train" ? 8 : 5, 0));
        b.land();
        if (gone) b.t = 99;
      }
    } else if (b.kind === "cane") {
      // It comes back to your hand like a boomerang.
      const back = b.home().add(V(0, -0.3, 0)).sub(b.mesh.position);
      b.mesh.position.addScaledVector(back, Math.min(1, dt * 11));
      b.mesh.rotation.y += dt * 26;
      if (back.length() < 1) b.t = 99;
    } else {
      // Afterwards everybody bounces off and vanishes. No reindeer is hurt.
      b.v.y -= 13 * dt;
      b.mesh.position.addScaledVector(b.v, dt);
      b.mesh.rotation.x -= dt * 5;
      if (b.mesh.position.y < 0) (b.mesh.position.y = 0, b.v.y *= -0.4);
      b.mesh.scale.multiplyScalar(1 - dt * 1.8);
    }
    if (b.t > time + 1.1) (scene.remove(b.mesh), spare.set(b.kind, [...(spare.get(b.kind) ?? []), b.mesh]), shots.splice(i, 1));
  }
}

// ---------------------------------------------------------------- the ending
const starShape = new THREE.Shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 5) * Math.PI + Math.PI / 2, r = i % 2 ? 0.45 : 1; return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r); }));
const star = new THREE.Mesh(new THREE.ExtrudeGeometry(starShape, { depth: 0.16, bevelSize: 0.1, bevelThickness: 0.16, bevelSegments: 3 }).center(), new THREE.MeshStandardMaterial({ color: "#ffcb45", emissive: "#ff9d1e", emissiveIntensity: 0.9, roughness: 0.3, metalness: 0.4, envMap: world.shine }));
const starGlow = new Glow(scene, [{ at: V(), color: "#ffc766", size: 5 }]);
star.visible = false;
scene.add(star);
const go = (p: Phase) => (phase = p, since = 0);
function toLast() {
  // Whoever gets here first takes everybody along.
  if (friends) friends.link.owe = TOTAL;
  left = 1;
  go("last");
  save();
  letGo();
  tool = 0;
  lines.length = 0;
  walls.forEach((w) => { w.depth = 0; w.fresh(2, gift.last, gift.papers[8]); });
  setMusic(0);
  speak(`*${STORY.last}`);
  waiting.push(ENDING.last);
  hint(touch ? "The last layer. Rub it slowly." : "The last layer. Walk up and rip it slowly.");
  for (let i = 0; i < 80; i++) scrap(present.position.clone().add(V(rand(-1, 1), rand(0, 2), rand(-1, 1))), V(rand(-6, 6), rand(2, 8), rand(-6, 6)), rand(0.12, 0.4), gift.papers[i % gift.papers.length].colors[0]);
  boom(0.7);
}
function toOpen() {
  sample("open", 0.9, 0.5);
  if (friends) friends.link.done = true;
  go("open");
  letGo();
  hint();
  lines.length = 0;
  // The big helpers leave, so nobody stands in front of the star.
  for (const e of team.filter((_, k) => HELPERS[k].id !== "elf").flat()) {
    e.mesh.visible = false;
    if (e instanceof SnowWorker) e.shot.visible = false;
    for (let i = 0; i < 14; i++) scrap(e.mesh.position.clone().setY(rand(0.3, 2.5)), V(rand(-2, 2), rand(1, 4), rand(-2, 2)), rand(0.1, 0.3), "#ffffff");
  }
  left = 0;
  puff(2600, 0.7, 0.6, 500, 0.6);
  [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => bell(f, 0.13), 300 + i * 170));
}
function ending(dt: number) {
  since += dt;
  const home = present.position, face = (to: THREE.Vector3, rate: number) => {
    const d = to.clone().sub(me), want = Math.atan2(-d.x, -d.z), turn = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
    yaw += turn * Math.min(1, dt * rate);
    pitch += (Math.atan2(d.y, Math.hypot(d.x, d.z)) - pitch) * Math.min(1, dt * rate);
  };
  const box = V(home.x, 0.4, home.z), high = V(home.x, 2.3, home.z);
  if (phase === "open") {
    const t = ease(since / 0.9);
    walls.forEach((w) => w.tilt(t));
    lidAway = ease(since / 1.1);
    star.visible = true;
    star.position.lerpVectors(box, high, ease((since - 0.4) / 2));
    star.scale.setScalar(0.42 * ease(since / 0.8));
    if (since < 2.5) face(star.position, 3);
    if (since > 0.7 && since - dt <= 0.7) announce(ENDING.open);
    if (since > 4.4) (go("star"), announce(ENDING.star), tell("star"));
  } else if (phase === "star") {
    const t = ease((since - 1.2) / 3.4);
    star.position.lerpVectors(high, STAR_SPOT, t);
    star.position.y += Math.sin(t * Math.PI) * 3.5;
    star.scale.setScalar(0.42 + t * 0.95);
    face(star.position, 3.5);
    if (t > 0 && t < 1) sparks.add(star.position, V(rand(-1, 1), rand(-1, 1), rand(-1, 1)), "#ffd98a", rand(0.3, 0.8), 1.4);
    if (since > 4.7) {
      go("lit");
      announce(ENDING.lit);
      boom(0.7);
      setMusic(4, true);
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => setTimeout(() => bell(f, 0.14), i * 90));
      for (let i = 0; i < 150; i++) sparks.add(STAR_SPOT, V(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 14)), FIRE[i % 6], rand(0.6, 1.5), rand(1.2, 2.6));
    }
  } else if (phase === "lit") {
    treeLight = ease(since / 1.6);
    if (since < 4.5) face(STAR_SPOT.clone().setY(8), 2);
    else face(high, 2);
    if (since > 6) (go("wrap"), announce(ENDING.ask), hint(touch ? "Hold your finger down to wrap it back up" : "Hold the mouse to wrap it back up"));
  } else if (phase === "wrap") {
    // The present grows, so it moves to the middle and you step back to see all of it.
    home.multiplyScalar(1 - Math.min(1, dt * 1.2));
    const away = me.clone().sub(home).setY(0), want = Math.max(4, size() * 0.5 + 3 + size() * 0.75);
    if (away.length() < want) me.addScaledVector(away.normalize(), Math.min(want - Math.hypot(me.x - home.x, me.z - home.z), dt * 14));
    face(V(home.x, Math.max(1, size() * 0.42), home.z), 3);
    if (down) {
      const was = wrapped;
      wrapped = Math.min(1, wrapped + dt / 7);
      left = Math.min(TOTAL, TOTAL ** wrapped);
      lidAway = 1 - ease(wrapped * 6);
      walls.forEach((w, i) => { w.tilt(1 - ease(wrapped * 6)); if (Math.floor(wrapped * 60 + i / 4) !== Math.floor(was * 60 + i / 4)) (w.depth += 3, w.fresh(size())); });
      speed = 3 + wrapped * 6;
      shake = Math.max(shake, wrapped * 0.2);
      if (Math.floor(wrapped * 46) !== Math.floor(was * 46)) tone(300 + wrapped * 900, 420 + wrapped * 1200, 0.09, 0.1, "triangle", 0.4);
      hint();
      if (wrapped >= 1) {
        go("done");
        left = TOTAL;
        announce(ENDING.done);
        tell("done");
        boom(0.9);
        squash = 1;
        [784, 988, 1175, 1568].forEach((f, i) => setTimeout(() => bell(f, 0.14), i * 110));
        for (let i = 0; i < 160; i++) sparks.add(home.clone().setY(6.5), V(rand(-1, 1), rand(0, 1), rand(-1, 1)).normalize().multiplyScalar(rand(3, 13)), FIRE[i % 6], rand(0.4, 1), rand(1, 2.4));
      }
    }
  } else if (phase === "done" && since > 10 && $("#end").hidden) {
    document.exitPointerLock?.();
    $("#time").textContent = `${Math.floor(played / 60)}:${String(Math.floor(played % 60)).padStart(2, "0")}`;
    $("#end").hidden = false;
    finished(played, !!room.code);
  }
  star.rotation.y = Math.sin(clock * 1.3) * 0.5;
  starGlow.points.position.copy(star.position);
}
let lidAway = 0;

// ---------------------------------------------------------------- screen
const buttons = TOOLS.map((t, i) => {
  const b = document.createElement("button");
  b.onclick = () => { if (performance.now() - dropped < 80) return; if (editing) return tapped(i); if (i === tool && i === late && !small()) swap(); else choose(i); back(); };
  b.innerHTML = `<img src="${ICONS[t.id]}" alt=""><b>${t.name}</b><small></small><kbd>${i + 1}</kbd><i></i>`;
  $("#tools").append(b);
  return b;
});
{
  const b = document.createElement("button");
  b.id = "edit";
  b.setAttribute("aria-label", "Change the slots");
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h14m-4-4 4 4-4 4M20 16H6m4-4-4 4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg><small>Swap</small><kbd>I</kbd>`;
  b.onclick = () => edit(!editing);
  $("#tools").prepend(b);
}
const small = () => wide < 700 || high < 480;
/** Which tool is where: the first eight places are keys 1 to 8. All the others share key 9, and R changes which one it holds. You drag them to other places in the bar itself. */
const FIXED = 8, KEYS = `${ALONE}-keys`;
const order = TOOLS.map((_, i) => i), place = (i: number) => order.indexOf(i);
try {
  const saved = (JSON.parse(localStorage.getItem(KEYS) ?? "[]") as string[]).map((id) => TOOLS.findIndex((t) => t.id === id));
  // Only a list with every tool exactly once is used.
  if (saved.length === TOOLS.length && new Set(saved).size === TOOLS.length && !saved.includes(-1)) order.splice(0, order.length, ...saved);
} catch { /* Keep the normal places. */ }
/** The tool that key 9 holds now, and every tool that shares it. */
let late = -1;
const shared = () => order.slice(FIXED).filter((i) => i < owned);
/** A phone shows the tool in your hand and its neighbours. */
const near3 = () => { const all = order.filter((i) => i < owned), a = Math.max(0, Math.min(all.indexOf(tool) - 1, all.length - 3)); return all.slice(a, a + 3); };
const inBar = (i: number) => i < owned && (small() ? near3().includes(i) : place(i) < FIXED || i === late);
/** The number of the next tool buys it. From the tenth on that is always 0, because 9 is shared. */
const buyKey = () => Math.min(owned + 1, 10);
/** Takes the shared tool, or the next one when it is already in your hand. */
function swap() {
  const all = shared();
  if (all.length) choose(tool === late ? all[(all.indexOf(late) + 1) % all.length] : late);
}
/** While you change the slots, the bar shows all your tools and the game waits. Drag one onto another and they change places. */
let editing = false;
function edit(on: boolean) {
  if (on === editing || (on && (!live || phase !== "play" || paused()))) return;
  editing = on;
  document.body.classList.toggle("editing", on);
  picked = -1;
  shownKey = "";
  if (!on) return back();
  letGo();
  down = false;
  document.exitPointerLock?.();
}
/** The tool that you poked first, when you tap two instead of dragging. */
let picked = -1;
/** When you dropped a tool. The click that follows a drag is not a tap. */
let dropped = -1e4;
/** Your tools always fill the first places. A new game can start with an order that has tools you do not own yet. */
function ownFirst() {
  if (!order.slice(0, owned).some((i) => i >= owned)) return;
  order.splice(0, order.length, ...order.filter((i) => i < owned), ...TOOLS.map((_, i) => i).filter((i) => i >= owned));
}
/** Key 9 never holds a tool that is not yours or that has another key. */
const keepLate = () => { const all = shared(); if (all.includes(tool) && !editing) late = tool; else if (!all.includes(late)) late = all.at(-1) ?? -1; };
function trade(a: number, b: number) {
  if (a === b) return;
  const i = place(a), j = place(b);
  [order[i], order[j]] = [b, a];
  // The place on key 9 stays where it is, only the tool in it changes.
  if (late === a) late = b; else if (late === b) late = a;
  // The next R or 9 must not bring back the old one.
  if (shared().includes(tool)) choose(late);
  try { localStorage.setItem(KEYS, JSON.stringify(order.map((i) => TOOLS[i].id))); } catch { /* Private windows cannot save. */ }
  tone(520, 780, 0.08, 0.1);
}
{
  const bar = $("#tools"), at = (e: MouseEvent) => buttons.findIndex((b, i) => i < owned && b.contains(document.elementFromPoint(e.clientX, e.clientY)));
  let ghost: HTMLImageElement | undefined, from = -1, start = [0, 0], still = false;
  bar.addEventListener("pointerdown", (e) => { from = at(e); start = [e.clientX, e.clientY]; });
  window.addEventListener("pointermove", (e) => {
    if (from < 0 || (!ghost && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 8)) return;
    if (!ghost) {
      // On a phone you can also drag right away.
      still = editing;
      edit(true);
      if (!editing) return void (from = -1);
      ghost = document.createElement("img");
      ghost.src = ICONS[TOOLS[from].id];
      ghost.className = "ghost";
      document.body.append(ghost);
      buttons[from].classList.add("picked");
    }
    ghost.style.translate = `${e.clientX}px ${e.clientY}px`;
    const to = at(e);
    buttons.forEach((b, i) => b.classList.toggle("over", i === to && i !== from));
  });
  const end = (e: PointerEvent) => {
    const was = from, dragged = !!ghost, to = at(e);
    from = -1;
    ghost?.remove();
    ghost = undefined;
    if (!dragged) return;
    dropped = performance.now();
    if (to >= 0 && e.type === "pointerup") trade(was, to);
    picked = -1;
    shownKey = "";
    if (!still) edit(false);
  };
  window.addEventListener("pointerup", end);
  window.addEventListener("pointercancel", end);
}
/** Tap one tool, then the other. This works with a keyboard, too. */
function tapped(i: number) {
  if (i >= owned) return;
  if (picked < 0) picked = i; else { trade(picked, i); picked = -1; }
  shownKey = "";
}
/** Every message goes through this one line at the top. Only two may wait, so it never talks for long. */
const lines: { text: string; small: string }[] = [];
let lineLeft = 0, shownLine = "", onLine: (typeof lines)[number] | undefined;
function toast(text: string, small = "") {
  recorder?.note("message", small ? `${text}: ${small}` : text);
  if (lines.some((l) => l.text === text)) return;
  if (lines.length > 2) lines.splice(1, 1);
  lines.push({ text, small });
}
/** Money you just got shows next to your money, and nowhere else. */
let gain = 0, gainAge = 9;
function gained(money: number, why: string) {
  recorder?.note("reward", `${why} $${Math.round(money)}`);
  gain = gainAge < 1.6 && gain > 0 === money > 0 ? gain + money : money;
  gainAge = 0;
}
function messages(dt: number) {
  if (lines[0] !== onLine) (onLine = lines[0], lineLeft = 2.8);
  else if (onLine && (lineLeft -= dt) < 0) lines.shift();
  // The narrator uses the same line when nothing else is on it.
  const l = lines[0] ?? (words && teller ? { text: "", small: words } : sitting && news ? { text: "", small: news } : undefined), key = l ? l.text || l.small : "";
  if (key !== shownLine) {
    shownLine = key;
    const e = $("#line");
    e.style.opacity = l ? "1" : "0";
    if (l) (e.firstElementChild!.textContent = l.text, e.lastElementChild!.textContent = l.small);
  }
  gainAge += dt;
  const g = $("#gain"), text = gainAge < (gain < 0 ? 2.6 : 1.6) && Math.abs(gain) >= 1 ? `${gain < 0 ? "-" : "+"}${dollars(Math.round(Math.abs(gain)))}` : "";
  g.classList.toggle("lost", gain < 0);
  if (g.textContent !== text) g.textContent = text;
}
// On small screens the messages sit under your numbers, however tall those are.
new ResizeObserver(() => document.body.style.setProperty("--under", `${$("#top").offsetTop + $("#top").offsetHeight + 12}px`)).observe($("#top"));
let hinted = "";
function hint(text = "") { hinted = text; }
function choose(i: number) {
  if (phase !== "play") return;
  if (i === owned) buy(`tool${i}`);
  else if (i < owned) (i !== tool && DRAW[TOOLS[i].id](), letGo(), (tool = i));
}
const mine = (): Mine => ({ friend: Math.max(0, ...[...(friends?.all.values() ?? [])].map((f) => f.owned)), owned, levels, team: team.map((l) => l.length), train, stands, ups, cat, ripped: TOTAL - left, won: won.size });
let items: Item[] = [];
/** Everything in the shop is bought here. */
function buy(id: string, many = 1) {
  const it = stock((own = mine())).find((x) => x.id === id);
  if (phase !== "play" || !it || it.locked) return false;
  if (cash < it.price) return counts.poor++, nope(), false;
  const lot = it.next && many > 1 ? bulk(it, many, cash) : { n: 1, price: it.price };
  cash -= lot.price;
  counts.bought += lot.n;
  if (lot.n >= 10) counts.bulk++;
  unspent = 0;
  for (let n = 0; n < lot.n; n++) take(own, id);
  till();
  if (lot.n > 4) coins(0.7);
  recorder?.note("buy", id);
  const better = /^tool(\d+)$/.exec(id), newTool = own.owned > owned, newCat = own.cat && !cat;
  let hired = false;
  owned = own.owned;
  cat = own.cat;
  HELPERS.forEach((h, k) => { while (team[k].length < own.team[k]) { addHelper(k); hired = true; } if (hired && team[k].length && `hire${k}` === id) (WORK[h.id](1.6), say(h.id), tell(h.id)); });
  if (newTool) {
    const t = TOOLS[owned - 1];
    letGo();
    tool = owned - 1;
    [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => bell(f, 0.14), k * 70));
    say(t.id as "scissors", true);
    tell(t.id as "scissors");
    if (t.wait) (hint(touch ? "Tap the present to send it in" : "Hold the mouse on the present"), setTimeout(hint, 5000));
    setMusic(Math.min(6, owned));
  } else if (newCat) {
    jingle();
    tone(700, 1100, 0.18, 0.1, "triangle", 0.2);
    setTimeout(() => tone(1050, 620, 0.32, 0.1, "triangle", 0.2), 170);
  } else if (hired) jingle();
  else if (better) (upgradeShow(Number(better[1])), say("better"));
  else ([659, 880, 1175].forEach((f, k) => setTimeout(() => bell(f, 0.09), k * 50)), say(id.startsWith("stand") ? "stand" : id.startsWith("train") ? "school" : "upgrade"));
  lookAgain();
  return true;
}
/** The tool comes up to your eyes, the new part lands on it, and it tells you what you got. `fitted` is how long ago that was. */
let fitted = 9, fresher: THREE.Object3D[] = [];
function upgradeShow(i: number) {
  const n = levels[i], part = PARTS[TOOLS[i].id][n - 1];
  if (tool !== i) (letGo(), (tool = i), (wait = 0));
  fresher = showParts(i, n);
  fresher.forEach((m) => m.scale.setScalar(0.001));
  fitted = 0;
  fittedTo = `${i} ${n}`;
// Many upgrades in a row only show the newest one.
  for (let k = lines.length - 1; k >= 0; k--) if (lines[k].small.includes(" as strong as new")) lines.splice(k, 1);
  if (onLine?.small.includes(" as strong as new")) lineLeft = 0;
  toast(part ?? `${TOOLS[i].name} level ${n}`, `${TOOLS[i].name} level ${n}: ${leveled(n).toFixed(1)} times as strong as new`);
  puff(900, 0.16, 0.2, 2600);
  setTimeout(() => { tone(180, 90, 0.12, 0.2, "square"); [523, 784, 1047, 1568].forEach((f, k) => setTimeout(() => bell(f, 0.12), k * 55)); }, 260);
}
function fitParts(dt: number) {
  if (fitted > 1.3) return;
  const was = fitted;
  fitted += dt;
  const k = clamp((fitted - 0.26) / 0.3, 0, 1), up = Math.sin(clamp(fitted / 1.15, 0, 1) * Math.PI) ** 0.7;
  // It grows past its size and settles.
  fresher.forEach((m) => m.scale.setScalar(Math.max(0.001, 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2)));
  if (was < 0.3 && fitted >= 0.3 && fresher[0]) { const at = fresher[0].getWorldPosition(V()); for (let i = 0; i < 26; i++) sparks.add(at, V(rand(-1, 1), rand(-0.6, 1), rand(-1, 1)).multiplyScalar(0.9), i % 3 ? "#ffd860" : "#ffffff", rand(0.02, 0.06), rand(0.3, 0.7)); }
  if (pull) return;
  grip.position.add(V(-0.07 * up, 0.06 * up, -0.14 * up));
  grip.rotation.x += up * 0.1;
  grip.rotation.y += up * 0.22;
  grip.rotation.z += Math.sin(clamp((fitted - 0.26) / 0.5, 0, 1) * Math.PI * 2) * 0.09;
}
/** Parts of the tool in your hand, after a change or when the game was loaded. */
let fittedTo = "";
const fitNow = () => { const key = `${tool} ${levels[tool]}`; if (key !== fittedTo) (fittedTo = key, showParts(tool, levels[tool])); };
/** Teaches the three things nobody finds alone: buy a tool, upgrade it, open the shop. Later it speaks up only when you leave money lying around for a while. */
type Lesson = { art: string; title: string; text: string; key: string; price: number; buy?: string };
let unspent = 0;
function coach(): Lesson | undefined {
  if (!live || phase !== "play" || !ripped || panel.open || sitting || petting || boss || hop) return;
  const next = TOOLS[owned] && { ...TOOLS[owned], price: toolPrice(own, owned) }, i = owned - 1, mineNow = TOOLS[i], up = levelPrice(i, levels[i]), raise = `+${Math.round((leveled(levels[i] + 1) / leveled(levels[i]) - 1) * 100)}% power${PARTS[mineNow.id][levels[i]] ? `, new part: ${PARTS[mineNow.id][levels[i]].toLowerCase()}` : ""}`;
  const tool1 = (text: string): Lesson => ({ art: next.id, title: cash >= next.price ? `Buy the ${next.name.toLowerCase()}!` : `Next: ${next.name}`, text: cash >= next.price ? text : "Rip paper to earn money", key: "E", price: next.price, buy: `tool${owned}` });
  if (owned === 1) return tool1("You can pay for them now");
  if (!levels.some((n, k) => k && n)) return { art: mineNow.id, title: cash >= up ? `Upgrade your ${mineNow.name.toLowerCase()}!` : `Next: better ${mineNow.name.toLowerCase()}`, text: cash >= up ? raise : "Every upgrade adds a new part", key: "E", price: up, buy: `tool${i}` };
  if (!counts.shopped) return items.some((it) => it.in > 1 && !it.locked && cash >= it.price) ? { art: "elf", title: "Open the shop", text: "Hire elves and build a garden that earns for you", key: "P", price: 0 } : undefined;
  if (unspent < 30) return;
  return next && cash >= next.price ? tool1("Three times as strong") : cash >= up ? { art: mineNow.id, title: `Upgrade your ${mineNow.name.toLowerCase()}!`, text: raise, key: "E", price: up, buy: `tool${i}` } : undefined;
}
let shownLesson = "";
function teach(dt: number) {
  const i = owned - 1;
  unspent = phase === "play" && (cash >= levelPrice(i, levels[i]) || (TOOLS[owned] && cash >= toolPrice(own, owned))) ? unspent + dt : 0;
  const c = coach(), can = !!c && cash >= c.price, box = $("#coach"), key = c ? `${c.title} ${c.text} ${can}` : "";
  if (key !== shownLesson) {
    shownLesson = key;
    // On a small screen the bar already shows the next tool with "Buy" on it.
    box.hidden = !c || (small() && c.buy === `tool${owned}`);
    if (c) {
      box.classList.toggle("can", can);
      box.querySelector("img")!.src = ART[c.art];
      box.querySelector("b")!.textContent = c.title;
      box.querySelector("em")!.textContent = c.text;
      box.querySelector("kbd")!.textContent = c.key;
      if (can) (bell(784, 0.08), setTimeout(() => bell(1175, 0.08), 90));
    }
  }
  if (c?.price) (box.querySelector("strong")!.textContent = `${dollars(Math.min(cash, c.price))} / ${dollars(c.price)}`, box.style.setProperty("--full", String(Math.min(1, cash / c.price))));
  else box.querySelector("strong")!.textContent = "";
}
$("#coach").onclick = () => { const c = coach(); if (c) c.buy ? buy(c.buy) : openShop(); if (!panel.open) back(); };
let advice: ReturnType<typeof pick>, couldTool = false;
/** The best thing, if you can pay for it now. */
const best = () => (advice && cash >= advice.price ? advice : undefined);
function lookAgain() {
  items = stock((own = mine()));
  advice = pick(items, cash, own);
  panel.update(items, cash, pace, advice && { it: advice, wait: Math.max(0, (advice.price - cash) / Math.max(0.01, income)) });
  const can = !!TOOLS[owned] && cash >= toolPrice(own, owned);
  if (can && !couldTool) panel.nudge();
  couldTool = can;
}
/** How loud something is from here. Helpers are never as loud as you. */
const near = (p: THREE.Vector3) => 0.5 * clamp(1.15 - p.distanceTo(me) / 20, 0.04, 1);
// Helpers work by themselves while you do something else.
const team: Worker[][] = HELPERS.map(() => []), WALLS: Record<string, number[]> = { elf: [0, 1, 2, 3, 0, 1], snowman: [0, 1, 0, 3], bear: [0, 2] };
function addHelper(k: number) {
  const e = hire(HELPERS[k].id, team[k].length);
  // They come in from the sides, never in front of your eyes.
  e.mesh.position.set(present.position.x + (team[k].length % 2 ? 15 : -15), 0, present.position.z + rand(2, 8));
  // You see only the first ones of each kind. The others work, too.
  e.mesh.traverse((o) => (o.castShadow = false));
  e.mesh.visible = team[k].length < (touch ? 2 : 3);
  if (e.mesh.visible) lighten(e.mesh);
  scene.add(e.mesh);
  if (e instanceof SnowWorker) scene.add(e.shot);
  team[k].push(e);
}
/** A soft round shadow under every helper and the boss. It costs almost nothing. */
const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), contact.material, 48), under = new THREE.Object3D();
blobs.frustumCulled = false;
scene.add(blobs);
function shade() {
  let n = 0;
  const put = (o: THREE.Object3D, wide: number) => {
    if (!o.visible || n >= 48) return;
    const p = o.position;
    under.position.set(p.x, 0.05 + n * 0.0006, p.z);
    under.scale.setScalar(wide / (1 + Math.max(0, p.y) * 0.25));
    under.updateMatrix();
    blobs.setMatrixAt(n++, under.matrix);
  };
  team.forEach((list, k) => list.forEach((e) => put(e.mesh, HELPERS[k].id === "bear" || HELPERS[k].id === "yeti" ? 3.4 : 1.7)));
  if (boss) put(boss.is.mesh, 5);
  friends?.all.forEach((f) => put(f.mesh, 1.7));
  blobs.count = n;
  blobs.instanceMatrix.needsUpdate = true;
}
function helpersWork(dt: number) {
  const busy = live && phase === "play" && !hop && !soon, top = using(owned - 1), s = size();
  team.forEach((list, k) => list.forEach((e, i) => {
    // The first helpers start on the front, the next ones go around the present.
    const { id } = HELPERS[k], w = walls[WALLS[id]?.[i] ?? (k * 3 + i * 2 + (i & 2 ? 1 : 0)) % 4], power = top.power * trained(own, k), t = { ...top, power, each: each(power, HELPERS[k].turn, HELPERS[k].area(s), s) }, n = normalOf(w), c = w.top.colors;
    for (const [x0, y0, x1, y1, width] of e.step(dt * (boosts.rush > 0 ? BOOST : 1) * (has("nut") ? 2.5 : 1) * gifted(gifts, 1) * (lazy < NAP.after ? 1 : NAP.speed), s * WALL, w.mesh, busy, clock)) {
      if (phase !== "play") return;
      by = `by_${HELPERS[k].id}`;
      const fresh = w.tear(x0, y0, x1, y1, Math.min(1.2, width / s)), at = onWall(w, x1, y1);
      if (fresh) earn(layersFor(fresh, t), w.top.pays);
      const one = x0 === x1 && y0 === y1, much = one ? (id === "flyer" ? 2 : 14) : Math.random() < 0.35 ? 1 : 0;
      for (let j = 0; j < much; j++) scrap(at, n.clone().multiplyScalar(rand(1, 5)).add(V(rand(-3, 3), rand(0, 4), rand(-3, 3))), rand(0.08, 0.26), j % 3 ? c[j % c.length] : "#ffffff");
      if (one) (id === "snowman" || id === "dragon" ? puff(500, 0.12, 0.08, 200) : id === "flyer" ? tone(rand(3000, 4200), 2400, 0.03, 0.05 * near(at), "triangle", 0.1) : WORK[id](near(at)));
      if (id === "gnome") for (let j = 0, from = e.mesh.position.clone().setY(e.mesh.position.y + 1.7); j < 16; j++) sparks.add(from.clone().lerp(at, j / 15).add(V(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2))), V(), "#7fe0ff", 0.45, 0.3);
      if (id === "dragon") for (let j = 0, from = e.mesh.position.clone().setY(e.mesh.position.y + 1); j < 12; j++) sparks.add(from.clone().lerp(at, j / 11), n.clone().multiplyScalar(-2), FIRE[j % 3], 0.5, 0.35);
      if (id === "yeti") for (let j = 0; j < 14; j++) sparks.add(at, n.clone().multiplyScalar(rand(1, 5)).add(V(rand(-4, 4), rand(-1, 4), rand(-4, 4))), "#ffffff", 0.35, 0.5);
    }
    if (e instanceof MagicWorker) {
      if (e.began && !e.way.hits) WORK[id](near(e.mesh.position));
      if (e.way.trail && Math.random() < dt * 40) sparks.add(e.mesh.position.clone().add(V(rand(-0.4, 0.4), rand(0, 1.2), rand(-0.4, 0.4))), V(0, -0.6, 0), e.way.trail, rand(0.12, 0.3), 0.8);
    } else if (Math.random() < dt * 0.12 && id !== "snowman") WORK[id](near(e.mesh.position));
    by = `by_${HELPERS[k].id}`;
    if (phase === "play" && bare1(w)) finishSide(w, t);
  }));
}

// The shop at the side: every tool, helper and stand, and it never sells out.
const ART: Record<string, string> = { ...ICONS, present: PICTURES["gift-happy"] };
const panel = new Panel($("#dock"), ART, buy, () => openShop());
function openShop() {
  if (!live || phase !== "play" || paused()) return;
  if (panel.open) return closeShop();
  letGo();
  down = false;
  counts.shopped++;
  lookAgain();
  panel.toggle(true);
  puff(500, 0.3, 0.16, 1800);
  document.exitPointerLock?.();
}
function closeShop() { panel.toggle(false); puff(1500, 0.18, 0.1, 400); back(); }

await findRoom();
const SAVE = saveOf(room.code);
// The first time in a room you start with the same things as the friend who opened it.
if (room.kit) try { if (localStorage.getItem(SAVE) === null) localStorage.setItem(SAVE, room.kit); } catch { /* Private windows cannot save. */ }
/** The game takes half an hour, so it remembers where you were. An empty save means a new game. */
const store = (text: string) => { try { localStorage.setItem(SAVE, text); } catch { /* Private windows cannot save. */ } };
const save = () => store(phase === "play" ? JSON.stringify({ left, cash: cash + stolen, chair, cat, counts, won: [...won], heard: [...heard], santaLevel, gifts, calm, bossIn: Math.max(40, bossIn), ids: TOOLS.map((t) => t.id), crew: HELPERS.map((h) => h.id), owned, tool, levels, train, stands, ups: [...ups], income, team: team.map((l) => l.length), played, mile, depth: walls.map((w) => w.depth) }) : "");
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE) || "null");
    if (!s || !(s.left > 1 && s.left < TOTAL - 5) || !Array.isArray(s.levels) || s.depth?.length !== 4) return false;
    const kept = moveTools(s.ids ?? OLD_TOOLS, s.owned, Math.min(s.tool, s.owned - 1), s.levels);
    if (!kept) return false;
    left = shownLeft = s.left; cash = shownCash = s.cash; owned = kept.owned; tool = kept.tool; played = s.played; mile = s.mile; chair = !!s.chair; cat = !!s.cat;
    for (const k of Object.keys(counts) as (keyof typeof counts)[]) counts[k] = Number(s.counts?.[k]) || 0;
    GOALS.forEach((g) => { if (s.won?.includes?.(g.id)) won.add(g.id); });
    if (Array.isArray(s.heard)) s.heard.forEach((id: string) => heard.add(id));
    levels.splice(0, levels.length, ...kept.levels);
    // Saves from before the magic helpers knew only three kinds.
    const crewIds: string[] = s.crew ?? ["elf", "snowman", "bear"], had = (list: unknown, k: number) => Number((list as number[] | undefined)?.[crewIds.indexOf(HELPERS[k].id)]) || 0;
    train.forEach((_, i) => (train[i] = had(s.train, i)));
    stands.forEach((_, i) => (stands[i] = Number(s.stands?.[i]) || 0));
    if (Array.isArray(s.ups)) s.ups.forEach((id: string) => ups.add(id));
    pace = income = Number(s.income) || 0;
    if (!s.stands || !s.ids?.includes("globe")) cash = shownCash = Math.max(cash, Math.round(backPay(TOTAL - left)));
    santaLevel = Math.min(SANTA, Number(s.santaLevel) || 0); gifts = GIFTS.map((_, i) => Number(s.gifts?.[i]) || 0); calm = Number(s.calm) || 0; bossIn = Number(s.bossIn) || BOSS.every;
    HELPERS.forEach((h, k) => { for (let i = 0; i < Math.min(h.max, had(s.team, k)); i++) addHelper(k); });
    told.add("first");
    TOOLS.slice(0, owned).forEach((t) => told.add(t.id));
    HELPERS.forEach((h, k) => { if (team[k].length) told.add(h.id); });
    if (left <= ANGRY.from) (told.add("half"), told.add("angry"));
    walls.forEach((w, i) => { w.depth = s.depth[i]; w.fresh(size()); });
    return true;
  } catch { return false; }
}
// ---------------------------------------------------------------- golden cookies
// Like in Cookie Clicker: one appears near you, waits a few seconds, and gives a short bonus to whoever catches it.
const golden = goldenCookie(), wrath = goldenCookie(true);
let cookie = golden, cookieAge = -1, cookieIn = 45;
golden.visible = wrath.visible = false;
scene.add(golden, wrath);
function bake(good = false) {
  cookie = !good && angry() && Math.random() < 0.5 ? wrath : golden;
  const a = yaw + rand(-0.75, 0.75), far = rand(5, 7.5), s = size() / 2 + 1, at = V(me.x - Math.sin(a) * far, rand(1.7, 2.8), me.z - Math.cos(a) * far), flat = Math.hypot(at.x, at.z);
  if (flat > YARD) (at.x *= YARD / flat, at.z *= YARD / flat);
  // Never inside the present: then it floats close to you instead.
  if (Math.abs(at.x - present.position.x) < s && Math.abs(at.z - present.position.z) < s) at.set(me.x - Math.sin(a) * 2.4, 2.1, me.z - Math.cos(a) * 2.4);
  cookie.position.copy(at);
  cookieAge = 0;
  cookie.visible = true;
  recorder?.note("message", cookie === wrath ? "red cookie" : "golden cookie");
  (cookie === wrath ? [784, 740, 698] : [1568, 2093, 2637]).forEach((f, i) => setTimeout(() => bell(f, 0.09), i * 90));
}
const gone = () => { cookieAge = -1; cookieIn = rand(70, 120) / gifted(gifts, 2) / sooner(own); cookie.visible = false; };
/** True when this click caught the cookie. */
function catchCookie() {
  if (cookieAge < 0 || phase !== "play") return false;
  aim();
  if (!onIt(cookie.position, 0.85)) return false;
  eat();
  return true;
}
/** The same bonus again makes it longer, a different one works next to it. */
const start = (kind: Boost) => { if (kind === "frenzy") counts.frenzies++; boosts[kind] = Math.min(90, boosts[kind] + LASTS[kind] * longer(own)); };
const cookieGlow = (at: THREE.Vector3, color: string, many: number) => { for (let i = 0; i < many; i++) sparks.add(at, V(rand(-5, 5), rand(-1, 6), rand(-5, 5)), color, rand(0.3, 0.6), rand(0.6, 1.4)); };
function eat() {
  const red = cookie === wrath;
  cookieGlow(cookie.position.clone(), red ? "#ff4a3c" : "#ffd05a", 40);
  gone();
  if (red) counts.red++;
  else counts.cookies++;
  if (red) {
    const bad = redPrize(Math.random(), goal());
    if (bad.kind === "sweet") (counts.jackpots++, cash += bad.cash, gained(bad.cash, "SWEET INSIDE"), toast("Sweet inside!", "It only looked angry"), jingle());
    else {
      start("clot"), toast("Sticky cookie", "Half money for a moment");
      shake = 0.7;
      [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, f * 0.94, 0.24, 0.12, "sawtooth", 0.3), i * 130));
    }
    return;
  }
  jingle();
  const prize = cookiePrize(Math.random(), team.some((l) => l.length), goal());
  if (prize.kind === "luck") return (cash += prize.cash, gained(prize.cash, "GOLDEN COOKIE"));
  start(prize.kind);
  if (prize.kind === "storm") (counts.storms++, toast("COOKIE STORM", "Hold the mouse and catch them all"));
  if (prize.kind === "frenzy") frenzy();
}
const frenzy = () => { toast("RIP FRENZY", "One swipe tears a whole side"); [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => bell(f, 0.1), i * 55)); };
// The storm: small cookies fall around you. Aim at them with the mouse held, or walk into them.
const rain: { mesh: THREE.Object3D; v: number }[] = [], jar: THREE.Object3D[] = [];
let rainIn = 0;
function pour(dt: number) {
  if (boosts.storm > 0 && phase === "play" && (rainIn -= dt) < 0) {
    rainIn = 0.17;
    const mesh = jar.pop() ?? goldenCookieCopy(), a = yaw + rand(-0.85, 0.85), far = rand(3, 8);
    mesh.position.set(me.x - Math.sin(a) * far, rand(6, 8), me.z - Math.cos(a) * far);
    mesh.scale.setScalar(0.72);
    scene.add(mesh);
    rain.push({ mesh, v: rand(2.4, 3.8) });
  }
  if (!rain.length) return;
  if (down) aim();
  for (let i = rain.length - 1; i >= 0; i--) {
    const { mesh, v } = rain[i], p = mesh.position;
    p.y -= v * dt;
    mesh.rotation.set(Math.sin(clock * 3 + i) * 0.5, Math.atan2(me.x - p.x, me.z - p.z) + Math.sin(clock * 4 + i) * 0.6, clock * 2 + i);
    const caught = (down && ray.ray.distanceToPoint(p) < 0.75) || p.distanceTo(me) < 1.5;
    if (caught) {
      const money = Math.max(1, Math.round(goal() * 0.012));
      cash += money;
      counts.rain++;
      gained(money, "RAIN COOKIE");
      cookieGlow(p, "#ffd05a", 7);
      bell(rand(1500, 2600), 0.06);
    }
    if (caught || p.y < 0.2 || phase !== "play") (scene.remove(mesh), jar.push(mesh), rain.splice(i, 1));
  }
}
/** Copies share the shape and the paint, so forty cookies cost little. */
const goldenCookieCopy = () => { const c = golden.clone(); c.visible = true; return c; };
/** Development writes real play to playlogs/ on this computer. On Verse8 the anonymous diary gets it, to check the balance. */
const recorder = diary?.on ? new Recorder(SAVE, (line) => diary!.write(line), 5) : import.meta.env.DEV ? new Recorder(SAVE) : null;
let helped = 0;
/** Everything that is worth a line in the log when it changes. */
const facts = () => ({ phase, tool: TOOLS[tool].id, wheel: panel.open, tools: owned, levels: levels.join(), train: train.join(), stands: stands.join(), ups: ups.size, team: team.map((l) => l.length).join(), kitten: cat, chair, sitting, boost: (Object.keys(boosts) as Boost[]).filter((k) => boosts[k] > 0).join(), cookie: cookie.visible, boss: boss ? boss.is.name : "", angry: angry(), santa: santaLevel, krampus: imp.visible, goals: won.size, cookies: counts.cookies, red: counts.red, storms: counts.storms, rain: counts.rain, frenzies: counts.frenzies, perfect: counts.perfect, burnt: counts.burnt, beaten: counts.beaten, videos: counts.videos, bosses: counts.bosses, coal: counts.coal, cocoa: counts.cocoa, pets: petting, board: board.open, sleigh: ride >= 0, drops: counts.drops, together: !!room.code });
let shownBoost = "", shownAura = "", idleSeat = 0;
function cookies(dt: number) {
  const names: Record<Boost, string> = { gold: `x${BOOST} money`, rush: `x${BOOST} helpers`, storm: "Cookie storm", frenzy: "Rip frenzy", clot: "Half money", power: "x2 ripping" };
  let text = "";
  for (const k of Object.keys(boosts) as Boost[]) if (boosts[k] > 0) { boosts[k] -= dt; if (phase === "play") text += `<b class="${k}">${names[k]} ${Math.ceil(Math.max(0, boosts[k]))}</b>`; }
  if (aura.t > 0 && phase === "play") {
    aura.t -= dt;
    const { gift } = BOSSES.find((b) => b.id === aura.id)!;
    text = `<b class="aura" style="color:${gift.color}">${gift.name} ${Math.ceil(Math.max(0, aura.t))}</b>${text}`;
    // It burns around the tool in your hand.
    if (Math.random() < dt * 26) sparks.add(grip.localToWorld(V(rand(-0.25, 0.1), rand(-0.05, 0.3), rand(-0.9, -0.3))), V(rand(-0.4, 0.4), rand(0.4, 1.4), rand(-0.4, 0.4)), gift.color, rand(0.03, 0.09), 0.6);
  }
  if (shownAura && aura.t <= 0) fade();
  const glow = aura.t > 0 && phase === "play" ? aura.id : "";
  if (glow !== shownAura) (shownAura = glow, $("#lens").style.setProperty("--aura", glow ? BOSSES.find((b) => b.id === glow)!.gift.color : "transparent"));
  if (text !== shownBoost) $("#boost").innerHTML = shownBoost = text;
  pour(dt);
  if (phase !== "play") { if (cookie.visible) gone(); return; }
  if (cookieAge < 0) { if (ripped && !hop && !soon && !boss && (cookieIn -= dt * (angry() ? 1.4 : 1)) < 0) bake(); return; }
  cookieAge += dt;
  if (cookieAge > 13) { if (cookie === golden) counts.missed++; return void gone(); }
  if (!sitting && cookieAge > 0.6 && Math.hypot(me.x - cookie.position.x, me.z - cookie.position.z) < 1.2) return eat();
  cookie.scale.setScalar(clamp(cookieAge * 3, 0, 1) * clamp((13 - cookieAge) / 2, 0, 1) * (1 + Math.sin(clock * 5) * 0.06));
  cookie.lookAt(me.x, cookie.position.y, me.z);
  cookie.rotateY(Math.sin(clock * 2) * 0.5);
  cookie.position.y += Math.cos(clock * 2.4) * dt * 0.3;
  if (Math.random() < dt * 14) sparks.add(cookie.position.clone().add(V(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5))), V(0, rand(0.2, 0.9), 0), "#ffd05a", rand(0.12, 0.3), 0.8);
}

// ---------------------------------------------------------------- Krampus, the kitten, achievements and news
const imp = impModel, puss = kitten(), HOME = V(-20, 0, -9);
let impSits = false, impIn = 150, impHits = 0, impHurt = 0, impAway = 0;
imp.visible = puss.visible = false;
imp.scale.setScalar(0.68);
puss.scale.setScalar(0.42);
scene.add(imp, puss);
/** Pushes a spot out of the present and the fire. */
function clear(p: THREE.Vector3, room: number) {
  const s = size() / 2 + room, bx = p.x - present.position.x, bz = p.z - present.position.z;
  if (Math.abs(bx) < s && Math.abs(bz) < s) { if (Math.abs(bx) > Math.abs(bz)) p.x = present.position.x + Math.sign(bx) * s; else p.z = present.position.z + Math.sign(bz || 1) * s; }
  const fx = p.x - FIRE_SPOT.x, fz = p.z - FIRE_SPOT.z, far = Math.hypot(fx, fz) || 1;
  if (far < 2) (p.x = FIRE_SPOT.x + (fx / far) * 2, p.z = FIRE_SPOT.z + (fz / far) * 2);
  return p;
}
/** Krampus comes out of the woods, sits down near you and fills his sack. */
function sneak() {
  const a = yaw + (Math.random() < 0.5 ? -1 : 1) * rand(1.2, 1.9);
  imp.position.set(me.x - Math.sin(a) * 16, 0, me.z - Math.cos(a) * 16);
  const flat = Math.hypot(imp.position.x, imp.position.z);
  if (flat > 26) imp.position.multiplyScalar(26 / flat);
  imp.visible = true;
  impSits = false;
  impHits = impAway = impHurt = stolen = 0;
  recorder?.note("message", "Krampus comes");
  [220, 208, 196, 147].forEach((f, i) => setTimeout(() => tone(f, f * 0.97, 0.25, 0.12, "sawtooth", 0.3), i * 150));
}
const impMiddle = () => imp.position.clone().setY(0.85);
function hitThief() {
  if (!imp.visible || impAway || phase !== "play") return false;
  aim();
  if (!onIt(impMiddle(), 1.05)) return false;
  impHits++;
  impHurt = 0.45;
  kick = 1;
  shake = Math.max(shake, 0.2);
  boom(0.25);
  tone(900, 300, 0.18, 0.12, "square", 0.2);
  for (let i = 0; i < 16; i++) sparks.add(impMiddle(), V(rand(-4, 4), rand(2, 6), rand(-4, 4)), "#ffd05a", rand(0.25, 0.5), rand(0.5, 1.1));
  if (impHits >= THIEF.hits) payBack();
  return true;
}
/** He drops everything, with interest, and runs home. */
function payBack() {
  const money = Math.round(stolen * THIEF.back) + Math.round(goal() * 0.02);
  cash += money;
  counts.stolen += Math.round(stolen);
  stolen = 0;
  impAway = 0.01;
  counts.beaten++;
  jingle();
  gained(money, "KRAMPUS DROPS IT ALL");
}
function thief(dt: number) {
  if (phase !== "play") { if (imp.visible) (imp.visible = false, cash += stolen, stolen = 0); return; }
  if (!imp.visible) { if (ripped && cash > 200 && !hop && !soon && cookieAge < 0 && !boss && bossIn > 0 && (impIn -= dt * (angry() ? 2 : 1)) < 0) sneak(); return; }
  impHurt = Math.max(0, impHurt - dt);
  // He sits down between you and the open garden, never inside the present or the fire.
  const to = impAway ? HOME : clear(V(me.x - Math.sin(yaw + 0.22) * 4.6, 0, me.z - Math.cos(yaw + 0.22) * 4.6), 1.4), gap = to.clone().sub(imp.position).setY(0), far = gap.length();
  // Once he sits he stays, until you walk or turn away.
  impSits = far < (impSits ? 5 : 0.8);
  const walking = !impHurt && (impAway > 0 || !impSits);
  if (walking) imp.position.addScaledVector(gap.normalize(), dt * (impAway ? 9 : 5));
  clear(imp.position, 1.4);
  const look = walking && impAway ? gap : me.clone().sub(imp.position);
  imp.rotation.y = Math.atan2(look.x, look.z);
  if (impAway) { if ((impAway += dt) > 4 || far < 1) (imp.visible = false, impIn = rand(140, 210)); }
  else if (!walking && !impHurt) {
    const take = steal(cash, stolen, dt);
    cash -= take;
    stolen += take;
    if (take && Math.random() < dt * 5) (sparks.add(impMiddle().add(V(rand(-1, 1), rand(0.4, 1.2), rand(-1, 1))), V(0, -1.4, 0), "#ffd05a", 0.3, 0.5), bell(rand(1500, 2200), 0.02));
  }
  moveKrampus(imp, clock, impHurt ? "hurt" : walking ? "walk" : "steal", Math.min(1, (stolen / (cash + stolen + 1)) * 3));
}
let run = 0, joy = 0, petting = false, kneel = 0, purrIn = 0;
const pussHead = () => puss.localToWorld(V(-0.12, 2.02, 0.42));
/** You look at the kitten and it is close enough to touch. */
function seesKitten() {
  if (!cat || !puss.visible || sitting || boss || phase !== "play" || me.distanceTo(puss.position) > 5) return false;
  aim();
  return onIt(puss.position.clone().setY(0.35), 0.6);
}
const heartPicture = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = c.height = 64;
  g.fillStyle = "#ff6f91"; g.strokeStyle = "#fff3df"; g.lineWidth = 5; g.lineJoin = "round";
  g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(-4, 32, 8, 4, 32, 20); g.bezierCurveTo(56, 4, 68, 32, 32, 56); g.stroke(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const heartMap = heartPicture(), hearts = Array.from({ length: 7 }, () => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartMap, transparent: true, depthWrite: false })); h.visible = false; h.userData.age = 9; scene.add(h); return h; });
/** Hold the mouse with bare hands: you kneel down, stroke its head, and it purrs. */
function stroke(dt: number) {
  if (petting && (!down || !cat || sitting || boss || tool || phase !== "play")) petting = false;
  kneel += ((petting ? 1 : 0) - kneel) * Math.min(1, dt * 6);
  for (const h of hearts) { const a = (h.userData.age += dt); h.visible = a < 1.5; h.position.y += dt * 0.45; h.position.x += Math.sin(a * 5 + h.id) * dt * 0.12; h.material.opacity = clamp((1.5 - a) * 2, 0, 1); h.scale.setScalar(0.13 * ease(a * 4)); }
  if (!petting) return;
  idle = 0;
  counts.pets += dt;
  // Your eyes follow the kitten.
  const d = pussHead().sub(camera.position), turn = Math.atan2(-d.x, -d.z) - yaw;
  yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 5);
  pitch += (Math.atan2(d.y, Math.hypot(d.x, d.z)) - 0.08 - pitch) * Math.min(1, dt * 5);
  // A purr is a low rumble, stronger when it breathes out.
  if ((purrIn -= dt) < 0) {
    purrIn = 0.045;
    tone(rand(52, 60), 48, 0.05, 0.1 + Math.sin(clock * 5) * 0.05, "triangle");
    if (Math.random() < 0.09) { const h = hearts.reduce((a, b) => (a.userData.age > b.userData.age ? a : b)); h.userData.age = 0; h.position.copy(pussHead()).add(V(rand(-0.25, 0.25), 0.12, rand(-0.25, 0.25))); }
    if (Math.random() < 0.006) (tone(760, 1050, 0.16, 0.07, "triangle", 0.2), setTimeout(() => tone(1000, 690, 0.24, 0.07, "triangle", 0.2), 150));
  }
}
/** The kitten follows you and sits down when you stop. */
function pet(dt: number) {
  if (!cat) return;
  if (!puss.visible) (puss.visible = true, puss.position.set(me.x - 3, 0, me.z + 1));
  stroke(dt);
  // For a cuddle it comes right to your knees.
  const a = petting ? Math.atan2(me.x - puss.position.x, me.z - puss.position.z) : yaw + 0.62, near = petting ? 1.15 : 3.4, to = clear(V(me.x - Math.sin(a) * near, 0, me.z - Math.cos(a) * near), 0.8);
  const gap = to.sub(puss.position), far = gap.length(), go = far > (petting ? 0.12 : run > 0.2 ? 0.5 : 2.4);
  run += ((go ? 1 : 0) - run) * Math.min(1, dt * 7);
  joy = Math.max(0, joy - dt * 0.6);
  if (go) puss.position.addScaledVector(gap.normalize(), Math.min(far, dt * 7));
  const look = go ? gap : me.clone().sub(puss.position), turn = Math.atan2(look.x, look.z) - puss.rotation.y;
  puss.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 8);
  moveKitten(puss, clock, run, petting ? 0 : joy);
  // It pushes its head into your hand.
  const head = puss.children[0].children[0];
  head.rotation.x -= kneel * 0.3;
  head.rotation.z += Math.sin(clock * 3.4) * 0.3 * kneel;
}
let checkIn = 0, newsIn = 6, news = "", wonName = "", wonAge = 9, shownTrophy = "";
const progress = () => ({ ...counts, ripped: TOTAL - left, owned, levels, team: team.map((l) => l.length), train, stands, ups: ups.size, cat: +cat, chair: +chair, santa: santaLevel, played, won: won.size });
const MOON = V(0.5, 0.42, -0.75).normalize();
/** Small things that nobody tells you about. */
function secrets(dt: number) {
  if (camera.getWorldDirection(V()).dot(MOON) > 0.985) counts.moon += dt;
  if (Math.hypot(me.x - 15, me.z + 18) < 3.6) counts.snowman = 1;
  if (down) counts.still = 0;
  else counts.still += dt;
  if (cash < 1 && owned > 1) counts.broke = 1;
}
{ const d = new Date(); if (d.getMonth() === 11 && (d.getDate() === 24 || d.getDate() === 25)) counts.eve = 1; }

// The trophy board. The game stands still while you read.
const board = $<HTMLDialogElement>("#board");
function openBoard() {
  if (!live || board.open) return;
  panel.toggle(false);
  document.exitPointerLock?.();
  letGo();
  down = false;
  keys.clear();
  const now = progress(), list = board.querySelector("div")!;
  board.querySelector("h2")!.textContent = `${won.size} of ${GOALS.length} trophies`;
  board.querySelector("p")!.textContent = `They give you ${Math.round(won.size * perTrophy(own) * 1000) / 10}% more money and ${Math.round(won.size * 3) / 10}% stronger tools.${cat ? "" : " A kitten makes them count more."}`;
  list.replaceChildren(...GROUPS.map((group) => {
    const mine = GOALS.filter((g) => g.group === group), box = document.createElement("section");
    box.innerHTML = `<h3>${group} <small>${mine.filter((g) => won.has(g.id)).length} / ${mine.length}</small></h3><ul>${mine.map((g) => {
      const done = won.has(g.id), hidden = group === "Secrets" && !done, part = done ? 1 : hidden ? 0 : Math.min(1, g.get(now) / g.need);
      return `<li class="${done ? "won" : ""}">${ART[g.art] ? `<img src="${ART[g.art]}" alt="">` : `<i>${g.art === "secret" ? "?" : "★"}</i>`}<span><b>${hidden ? "Secret" : g.name}</b>${hidden ? "Find it yourself" : g.how}${done || hidden ? "" : `<u style="--p:${part}"></u>`}</span></li>`;
    }).join("")}</ul>`;
    return box;
  }));
  board.showModal();
  list.scrollTop = 0;
}
board.onclose = () => back();
/** Esc frees the mouse, so it also opens the settings. The game stands still behind it. */
const settings = $<HTMLDialogElement>("#settings"), howto = $<HTMLDialogElement>("#card");
const together = $<HTMLDialogElement>("#together"), story = $<HTMLDialogElement>("#story"), tilt = $<HTMLDialogElement>("#turn");
const paused = () => editing || tilt.open || story.open || board.open || settings.open || howto.open || together.open;
function openSettings() {
  if (paused()) return;
  document.exitPointerLock?.();
  letGo();
  down = false;
  keys.clear();
  settings.showModal();
}
settings.onclose = () => { if (!howto.open && !together.open) back(); };
$("#gear").onclick = openSettings;
$("#trophies").onclick = openBoard;

// ---------------------------------------------------------------- playing together
let friends: { link: Link; all: Map<number, Friend> } | undefined, knownLeft = left;
/** Shows your friends where you tear. */
const share = (c: Cut) => { if (friends?.link.ready) friends.link.cuts.push(c); };
function meet(id: number) {
  if (!friends || friends.all.has(id)) return;
  const f = new Friend(id, spare4, world.shine);
  friends.all.set(id, f);
  scene.add(f.mesh);
}
function part(id: number) {
  const f = friends?.all.get(id);
  if (f) (scene.remove(f.mesh), friends!.all.delete(id), lookAgain());
}
/** Notes what you ripped since the last time. Always before the number changes from outside, or your rips get lost. */
function settle() {
  if (friends && (phase === "play" || phase === "last")) friends.link.owe += Math.max(0, knownLeft - left);
  knownLeft = left;
}
/** The room knows how many layers are left. */
function agree(n: number) {
  if (phase !== "play") return;
  left = Math.max(1, Math.min(TOTAL, n));
  if (left <= 1) toLast();
  knownLeft = left;
}
function finishTogether() {
  if (phase === "play") toLast();
  if (phase === "last") toOpen();
}
function friendDid(m: At) {
  meet(m.id);
  const f = friends?.all.get(m.id);
  if (!f) return;
  f.seen = true;
  f.heard = performance.now();
  settle();
  Object.assign(f.to, { x: m.x, z: m.z, yaw: m.yaw, hold: m.hold, tool: m.tool ?? 0, lv: m.lv ?? 0 });
  if ((m.owned ?? 1) !== f.owned) ((f.owned = m.owned ?? 1), lookAgain());
  m.shots?.forEach((s) => friendShot(f, s));
  if (m.boss) hearFight(m.boss);
  if (m.hit && boss && !boss.away && leads()) ((boss.life -= m.hit), (boss.hurt = Math.min(0.35, boss.hurt + 0.1)), boss.life <= 0 && beatBoss());
  if (m.n) agree(left - m.n);
  if (phase === "play" || phase === "last") for (const [i, x0, y0, x1, y1, width, shape] of m.cuts) {
    const w = walls[i];
    if (shape && TOOLS[shape]) impact(TOOLS[shape].id, x0, y0, width, x1).forEach((cut) => w.tear(...cut));
    else w.tear(x0, y0, x1, y1, width);
    for (let k = 0; k < 2; k++) scrap(shape ? onWall(w, x0, y0) : onWall(w, x1, y1), normalOf(w).multiplyScalar(rand(1, 4)).add(V(rand(-2, 2), rand(0, 3), rand(-2, 2))), rand(0.06, 0.2), w.top.colors[k % w.top.colors.length]);
    // They get the reward for a side they finish. Here it only shows the next paper.
    if (phase === "play" && w.side.part >= 1) { if (pull?.wall === w) letGo(); w.depth++; w.fresh(size()); puff(800, 0.2, 0.2, 260); }
  }
  if (m.done) finishTogether();
}
function playTogether(dt: number) {
  if (!live || !room.code) return;
  if (!friends) {
    knownLeft = left;
    friends = { all: new Map(), link: new Link(room.code, {
      hi: (n, done, who, id) => {
        // Everybody starts at the same place. Without a step to the side you stand in the head of a friend.
        if (me.x === 0) me.x = [0, 2, -2, 4][id] ?? 0;
        [...friends!.all.keys()].forEach(part);
        who.forEach(meet);
        settle();
        agree(n - friends!.link.owe);
        if (done) return finishTogether();
        toast(who.length ? `Together with ${who.map((i) => NAMES[i]).join(", ")}` : "The room is open", who.length ? "One present, one boss. Everybody keeps their own money and tools" : `Your friends join with the code ${room.code}`);
      },
      join: (id) => { meet(id); toast(`${NAMES[id]} joined`, "Now you rip together"); [660, 880, 1175].forEach((n, i) => setTimeout(() => bell(n, 0.1), i * 80)); },
      leave: (id) => { part(id); toast(`${NAMES[id]} left`); },
      at: friendDid,
      lost: (why) => { [...friends!.all.keys()].forEach(part); toast(why); },
    }) };
  }
  settle();
  friends.link.send(performance.now(), { x: me.x - present.position.x, z: me.z - present.position.z, yaw, hold: down && !turning && !sitting, tool, lv: levels[tool], owned }, fightNow());
  friends.all.forEach((f) => { f.step(dt, clock, present.position); if (Math.hypot(f.mesh.position.x - me.x, f.mesh.position.z - me.z) < 0.8) f.mesh.visible = false; });
}
{
  const say = (text: string) => { $("#roomnote").textContent = text; }, code = $<HTMLInputElement>("#roomcode");
  const show = () => { settings.close(); document.exitPointerLock?.(); letGo(); down = false; keys.clear(); if (!together.open) together.showModal(); };
  for (const b of document.querySelectorAll<HTMLElement>(".together")) (b.hidden = !SERVER, b.onclick = show);
  together.onclose = back;
  $("#alone").hidden = !!room.code;
  $("#inroom").hidden = !room.code;
  $("#roomname").textContent = room.code;
  $("#makeroom").onclick = async () => {
    if (live) save();
    say("Opening a room...");
    try {
      const own = localStorage.getItem(ALONE) ?? "", made = await makeRoom(own);
      localStorage.setItem(`${ALONE}-room-${made}`, own);
      sessionStorage.setItem("invite", "1");
      visit(made);
    } catch { say("The room server did not answer. Try again in a moment."); }
  };
  $<HTMLFormElement>("#joinroom").onsubmit = (e) => { e.preventDefault(); const c = code.value.trim().toUpperCase(); if (/^[A-HJ-NP-Z2-9]{6}$/.test(c)) visit(c); else say("A code has 6 letters and numbers."); };
  // Inside another page, like Verse8, a link would open the game without that page. There friends join with the code.
  const framed = window !== window.top;
  if (framed) $("#copyroom").textContent = "Copy the code";
  $("#copyroom").onclick = async () => { try { await navigator.clipboard.writeText(framed ? room.code : /^(localhost|127\.)/.test(location.hostname) ? `${SERVER}/?room=${room.code}` : location.href); say(framed ? "Copied. Your friends press Play together and type it." : "Copied. Send it to your friends."); } catch { say(`Tell your friends the code ${room.code}.`); } };
  $("#leaveroom").onclick = () => visit("");
  let invite = !!room.problem;
  try { invite ||= !!sessionStorage.getItem("invite"); sessionStorage.removeItem("invite"); } catch { /* Then it opens closed. */ }
  if (room.problem) say(room.problem);
  if (invite) show();
}
/** The narrator watches you and says something about it, but never over the present and never in a fight. */
function wonder(dt: number) {
  if (!words) quietFor += dt;
  if (phase !== "play" || (lookIn -= dt) > 0) return;
  lookIn = 0.5;
  const now: Life = { ...progress(), cash };
  // He remembers something that just happened for 20 seconds, until there is a quiet moment to talk about it.
  if (!knew || (knewAge += 0.5) > 20) (knew = now, knewAge = 0);
  if (words || waiting.length || lines.length || boss || boosts.storm > 0) return;
  const r = remark(now, knew, quietFor, heard);
  if (!r) return;
  (knew = now, knewAge = 0);
  heard.add(r.id);
  waiting.push(`*${r.text}`);
}
/** Looks for new achievements twice a second, and changes the headline. */
function goals(dt: number) {
  if ((newsIn -= dt) < 0) {
    newsIn = 15;
    news = headline(TOTAL - left, news, Math.random());
  }
  if ((wonAge += dt) > 3 && wonName) wonName = "";
  const label = wonName || `${won.size} / ${GOALS.length}`, b = $("#trophies");
  if (label !== shownTrophy) (shownTrophy = label, b.lastElementChild!.textContent = label, b.classList.toggle("new", !!wonName));
  if ((checkIn -= dt) > 0 || phase !== "play") return;
  checkIn = 0.5;
  const now = progress(), next = GOALS.find((g) => !won.has(g.id) && reached(g, now));
  if (!next) return;
  // One at a time, so each name can be read. It shows on the trophy button, never in the middle of the screen.
  checkIn = 2.4;
  won.add(next.id);
  recorder?.note("message", `trophy ${next.name}`);
  joy = 1;
  wonName = next.name;
  wonAge = 0;
  [784, 1047, 1319].forEach((f, i) => setTimeout(() => bell(f, 0.07), i * 80));
}

// ---------------------------------------------------------------- the mini boss
/** The bosses take a moment to sculpt, so they are made one after the other while you look at the menu. */
const crew: Boss[] = [], bossAt = (k: number) => { if (!crew[k]) { const b = (crew[k] = monsters[BOSSES[k].id as keyof typeof monsters]()); b.mesh.visible = false; scene.add(b.mesh); } return crew[k]; };
/** Making a boss takes a moment, so only the next one is made, long before it comes. */
const makeNext = (k: number) => { if (!crew[k]) { const b = bossAt(k); lighten(b.mesh); renderer.compileAsync(b.mesh, camera, scene).catch(() => {}); } };
let boss: { k: number; is: Boss; max: number; walk: THREE.Vector3; beaten: boolean; life: number; t: number; hurt: number; coalIn: number; home: THREE.Vector3; away: number; hit: boolean; swing: number; close: number; purse: number; /** Seconds until the next bite of a blade, how long he stands frozen after a hit, and his own clock. */ bite: number; still: number; beat: number; cried: number; fell: boolean } | null = null, bossIn: number = BOSS.every, coming = -1;
const met = BOSSES.map(() => 0);
/** The tool you should take for this boss, when you hold another one. */
const needed = () => { const weak = boss && !boss.away ? BOSSES[boss.k].weak : undefined, i = weak ? TOOLS.findIndex((t) => t.id === weak) : -1; return i !== tool && i < owned ? i : -1; };
/** Friends whose game is running. A hidden tab falls silent. */
const awake = () => [...(friends?.all.values() ?? [])].filter((f) => performance.now() - f.heard < 5000);
/** One player leads the fight for the whole room: the first one who is awake. */
const leads = () => !friends?.link.ready || awake().every((f) => f.id > friends!.link.id);
const bossMiddle = () => (boss ? boss.is.mesh.position.clone().setY(boss.is.tall * 0.5) : present.position.clone().setY(2));
const bossId = () => BOSSES[boss!.k].id as "king";
/** What flies off him when you hit him. */
const BITS = { king: ["#7a4a30", "#5c3522", "#c3231f"], tree: ["#237a3b", "#34994e", "#94582f"], tangle: ["#24683c", "#ffd23c", "#38a3ff"], golem: ["#5f4d53", "#3f333b", "#ff7a2a"], frosty: ["#eef2ff", "#ffffff", "#8fd6ff"], nut: ["#cf2a22", "#ffd05a", "#f7efdf"] };
/** The place on his skin where you aim. It walks along with him. His middle is inside him, and nobody would see a hit there. */
function skinSpot(who = me) {
  if (!boss) return bossMiddle;
  if (who === me) aim();
  const tall = boss.is.tall, ways = [0.3, 0.5, 0.72].map((k) => { const m = bossMiddle().setY(tall * k); return { m, at: ray.ray.closestPointToPoint(m, V()) }; }).sort((a, b) => a.at.distanceTo(a.m) - b.at.distanceTo(b.m))[0];
  const high = who === me ? clamp(ways.at.y, tall * 0.2, tall * 0.85) : tall * rand(0.35, 0.7), aside = who === me ? clamp(ways.at.clone().sub(ways.m).dot(V(Math.cos(yaw), 0, -Math.sin(yaw))), -0.7, 0.7) : rand(-0.5, 0.5), from = who.clone();
  return () => { const at = bossMiddle(), to = from.clone().sub(at).setY(0).normalize(); return at.setY(high).addScaledVector(to, 1.45).addScaledVector(V(to.z, 0, -to.x), aside); };
}
let hitAt = -9;
/** Everything you see and hear when something really hurts him. `out` points from him to you. */
function strike(at: THREE.Vector3, out: THREE.Vector3, force: number, loud = 1) {
  if (!boss) return;
  const { mesh, rig } = boss.is, a = mesh.rotation.y, x = -out.x, z = -out.z, bits = BITS[bossId()];
  rig.jolt(x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a), force);
  SMACK[bossId()](loud * Math.min(1, 0.45 + force * 0.5));
  for (let i = 0; i < 5 + force * 12; i++) scrap(at, out.clone().multiplyScalar(rand(1, 6)).add(V(rand(-4, 4), rand(1, 7), rand(-4, 4))), rand(0.08, 0.3), bits[i % bits.length]);
  for (let i = 0; i < 3 + force * 7; i++) sparks.add(at, out.clone().multiplyScalar(rand(1, 5)).add(V(rand(-5, 5), rand(-1, 6), rand(-5, 5))), i % 2 ? "#fff3c0" : "#ffb03a", rand(0.15, 0.4), rand(0.2, 0.5));
  if (force > 0.5) (sparks.add(at, V(), "#fff0c8", 2 + force * 1.6, 0.14), mesh.position.addScaledVector(out, -0.12 * force));
  if (loud < 1) return;
  // He stands still for a blink, so your eye can see the hit.
  boss.still = Math.max(boss.still, force > 0.5 ? 0.05 + force * 0.03 : 0);
  shake = Math.max(shake, force * 0.5);
  hitAt = clock;
  if (clock > boss.cried) (boss.cried = clock + 0.45, HURT[bossId()](1.8));
}
/** True when you point at the boss. He is much taller than wide, so three balls stand for his body. */
function aimBoss() {
  if (!boss || boss.away) return false;
  aim();
  return [0.22, 0.5, 0.8].some((k) => ray.ray.distanceToPoint(bossMiddle().setY(boss!.is.tall * k)) < 1.6);
}
function callBoss(k = coming, spot?: THREE.Vector3, full = bossLife(1 + awake().length)) {
  if (!BOSSES[k]) return;
  const a = Math.atan2(me.x - present.position.x, me.z - present.position.z), s = size() / 2;
  // He stands on your side of the garden, next to the present.
  const flip = Math.random() < 0.5 ? -1 : 1, home = V(present.position.x + Math.sin(a + flip * 0.75) * (s * 1.42 + 3.5), 0, present.position.z + Math.cos(a + flip * 0.75) * (s * 1.42 + 3.5));
  if (Math.hypot(home.x, home.z) > 19) home.multiplyScalar(19 / Math.hypot(home.x, home.z));
  if (spot) home.copy(spot);
  met[k]++;
  boss = { k, is: bossAt(k), beaten: false, max: full, life: full, t: BOSS.stay, hurt: 0, coalIn: 3, home: clear(home, 2.6), walk: home.clone(), away: 0, hit: false, swing: 0, close: 0, purse: 0, bite: 0, still: 0, beat: clock, cried: 0, fell: false };
  boss.is.mesh.rotation.set(0, 0, 0);
  boss.is.mesh.scale.setScalar(1);
  boss.is.mesh.position.copy(boss.home).setY(26);
  boss.is.mesh.visible = true;
  if (cookie.visible) gone();
  say(`boss_${BOSSES[k].id}` as "boss", true);
  tell(`boss_${BOSSES[k].id}` as "bear");
  setTimeout(ROAR[BOSSES[k].id as "king"], 900);
  [147, 139, 131, 98].forEach((f, i) => setTimeout(() => tone(f, f * 0.96, 0.42, 0.2, "sawtooth", 0.5), i * 230));
}
function hurtBoss(seconds: number, at = bossMiddle()) {
  if (!boss || boss.away) return;
  if (!seconds) return clank(at);
  boss.hurt = Math.min(0.35, boss.hurt + seconds + 0.1);
  // At two thirds and at one third of his life he goes down on his knees.
  const part = (l: number) => Math.ceil((l / boss!.max) * 3 - 1e-6);
  if (boss.life > seconds && part(boss.life - seconds) < part(boss.life)) (boss.is.rig.stagger(), ROAR[bossId()](0.8), boom(0.5), (shake = Math.max(shake, 0.9)), (boss.coalIn = Math.max(boss.coalIn, 1.6)));
  if (!leads()) {
    // Only the leader decides when he is beaten.
    friends!.link.hit += seconds;
    boss.life = Math.max(0.05, boss.life - seconds);
    return;
  }
  boss.life -= seconds;
  if (boss.life <= 0) beatBoss();
}
/** The wrong tool: it bounces off with a sound of metal. */
let clanked = 0;
function clank(at: THREE.Vector3) {
  if (clock < clanked) return;
  clanked = clock + 0.3;
  tone(1400, 1100, 0.07, 0.2, "square", 0.1);
  tone(2300, 2100, 0.16, 0.14, "triangle", 0.3);
  for (let i = 0; i < 8; i++) sparks.add(at, V(rand(-4, 4), rand(0, 5), rand(-4, 4)), "#dfe8ff", rand(0.1, 0.25), 0.4);
}
function beatBoss() {
  if (!boss || boss.away) return;
  boss.beaten = true;
  boss.life = 0;
  // He also drops everything he knocked out of your pockets.
  const money = Math.round((goal() * BOSS.prize) / 10) * 10 + boss.purse, at = bossMiddle();
  coins(1.4);
  boss.away = 0.01;
  counts.bosses++;
  if (!boss.hit) counts.clean++;
  cash += money;
  gained(money, "BOSS BEATEN");
  const { id, gift } = BOSSES[boss.k];
  Object.assign(aura, { id, t: GIFT_LASTS * longer(own) });
  toast(gift.name, gift.about);
  say(`gift_${id}` as "won", true);
  tell(`gift_${id}` as "first");
  POWER[id as keyof typeof POWER]();
  boom(1);
  shake = 1.2;
  for (let i = 0; i < 130; i++) sparks.add(at, V(rand(-1, 1), rand(-0.3, 1), rand(-1, 1)).normalize().multiplyScalar(rand(4, 14)), i % 2 ? "#ffd05a" : FIRE[i % 6], rand(0.4, 0.9), rand(0.8, 2));
  [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => setTimeout(() => bell(f, 0.13), i * 80));
}
const coal = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: "#1d1824", roughness: 0.6, emissive: "#ff4a12", emissiveIntensity: 0.35, flatShading: true }));
const mark = new THREE.Mesh(new THREE.RingGeometry(1.35, 1.65, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ff3a22", transparent: true, opacity: 0.8, depthWrite: false }));
let coalAge = -1, coalFrom = V(), coalTo = V();
coal.visible = mark.visible = false;
scene.add(coal, mark);
/** He throws coal at the place where you stand. The red ring shows where it lands, so walk. */
function stepCoal(dt: number) {
  if (coalAge < 0) return;
  const t = (coalAge += dt) / 1.25;
  coal.position.lerpVectors(coalFrom, coalTo, t).y += Math.sin(Math.min(1, t) * Math.PI) * 4.5;
  coal.rotation.set(clock * 7, clock * 5, 0);
  mark.scale.setScalar(1.35 - t * 0.35);
  sparks.add(coal.position, V(rand(-1, 1), rand(0, 2), rand(-1, 1)), "#ff7a2a", rand(0.3, 0.6), 0.5);
  if (t < 1) return;
  coalAge = -1;
  coal.visible = mark.visible = false;
  boom(0.6);
  for (let i = 0; i < 26; i++) sparks.add(coalTo, V(rand(-6, 6), rand(1, 7), rand(-6, 6)), i % 2 ? "#ff7a2a" : "#6a6078", rand(0.3, 0.7), rand(0.5, 1));
  const away = me.clone().sub(coalTo).setY(0);
  if (away.length() > 1.9) return;
  counts.coal++;
  robbed(BOSS.coal, away);
}
/** He hit you. Coins fly out of your pockets, and he keeps them until you beat him. */
function robbed(part: number, away: THREE.Vector3) {
  const lost = Math.floor(cash * part), front = me.clone().add(V(-Math.sin(yaw) * 1.6, -0.5, -Math.cos(yaw) * 1.6));
  cash -= lost;
  counts.robbed++;
  if (lost) gained(-lost, "BOSS HIT YOU");
  if (boss) (boss.hit = true, boss.purse += lost);
  ouch();
  say("robbed");
  for (let i = 0; i < 34; i++) sparks.add(front, V(rand(-4, 4), rand(2, 7), rand(-4, 4)), i % 4 ? "#ffd05a" : "#fff3b0", rand(0.12, 0.3), rand(0.7, 1.4));
  push.copy(away.lengthSq() > 0.01 ? away.clone().normalize() : V(Math.sin(yaw), 0, Math.cos(yaw))).multiplyScalar(11);
  shake = 1.6;
}
/** What the leader tells the room, about six times a second while he is here. */
const fightNow = (): Fight | undefined => (phase !== "play" || !leads() ? undefined : !boss ? [0, coming, 0, 0, bossIn, 0, 0] : [boss.beaten ? 2 : boss.away ? 3 : 1, boss.k, boss.life, boss.max, boss.t, boss.is.mesh.position.x - present.position.x, boss.is.mesh.position.z - present.position.z]);
function hearFight([state, k, life, max, t, x, z]: Fight) {
  if (phase !== "play" || leads()) return;
  if (!state) return void ((bossIn = t), (coming = k), boss && !boss.away && (boss.away = 0.01));
  const at = V(present.position.x + x, 0, present.position.z + z);
  if (!boss) { if (state !== 1) return; callBoss(k, at, max); }
  if (!boss || boss.away) return;
  boss.max = max;
  boss.t = t;
  boss.walk.copy(at);
  boss.life = Math.max(0.05, life - friends!.link.hit);
  if (state === 2) beatBoss();
  else if (state === 3) fleeBoss();
}
function fleeBoss() {
  if (!boss || boss.away) return;
  counts.fled++;
  const taken = Math.floor(cash * BOSS.takes);
  cash -= taken;
  boss.away = 0.01;
  toast(`${boss.is.name} got away`, `He took ${dollars(taken)}`);
}
let shownBoss = "", /** Above 0 while your blade is in him. */ biting = 0;
function fight(dt: number) {
  biting = Math.max(0, biting - dt);
  const bar = $("#boss");
  if (phase !== "play") { if (boss) (boss.is.mesh.visible = false, boss = null); if (!bar.hidden) bar.hidden = true; coal.visible = mark.visible = false; coalAge = -1; return; }
  stepCoal(dt);
  // He waits until everybody owns the tool that hurts him, and never comes while you rest or Krampus is here.
  const next = leads() && bossIn > BOSS.warn ? (coming = nextBoss(met, Math.min(owned, ...awake().map((f) => f.owned)))) : coming;
  if (next >= 0 && bossIn < BOSS.warn + 20) makeNext(next);
  if (!boss && ripped && next >= 0 && (!leads() || (!sitting && !imp.visible && !hop))) {
    const was = bossIn;
    bossIn -= dt;
    if (was > BOSS.warn && bossIn <= BOSS.warn) [98, 98].forEach((f, i) => setTimeout(() => tone(f, f, 0.5, 0.2, "sawtooth", 0.6), i * 600));
    if (bossIn < 4 && Math.floor(was) !== Math.floor(bossIn) && bossIn > 0) tone(880, 880, 0.1, 0.12, "square", 0.3);
    if (bossIn <= 0 && leads()) callBoss();
  }
  const who = boss?.k ?? next, text = boss ? (boss.away ? "" : `${boss.is.name}|${Math.ceil(boss.t)} s|${Math.max(0, Math.round((boss.life / boss.max) * 100))}`) : bossIn <= BOSS.warn && next >= 0 ? `${BOSSES[next].name} is coming|${Math.ceil(Math.max(0, bossIn))} s|${Math.round((bossIn / BOSS.warn) * 100)}` : "";
  if (text !== shownBoss) {
    shownBoss = text;
    bar.hidden = !text;
    const [name, time, part] = text.split("|");
    if (text) (bar.querySelector("b")!.textContent = name, bar.querySelector("span")!.textContent = time, bar.querySelector("em")!.textContent = BOSSES[who].how, bar.querySelector("img")!.src = ART[BOSSES[who].weak ?? "cane"], bar.querySelector("i")!.style.transform = `scaleX(${+part / 100})`, bar.classList.toggle("soon", !boss));
  }
  if (!boss) return;
  const { mesh, move } = boss.is, p = mesh.position;
  if (boss.away) {
    boss.away += dt;
    if (boss.beaten) {
      // He falls on his back, lies there for a moment, and turns into sparks.
      const t = Math.min(1, boss.away / 0.62), down = t * t, gone = clamp((boss.away - 1.25) / 0.35, 0, 1);
      if (t === 1 && !boss.fell) (boss.fell = true, FALL(), shake = 1.4, Array.from({ length: 46 }, (_, i) => sparks.add(p, V(Math.sin(i) * rand(3, 8), rand(1, 4), Math.cos(i) * rand(3, 8)), "#c9c3e6", rand(0.5, 1), 0.9)));
      mesh.rotation.x = -1.42 * down + (t === 1 ? Math.max(0, Math.sin((boss.away - 0.62) * 14)) * 0.09 * Math.exp((0.62 - boss.away) * 7) : 0);
      p.y = down * 0.75;
      mesh.scale.setScalar(Math.max(0.001, 1 - gone));
      if (gone && Math.random() < dt * 60) sparks.add(p.clone().add(V(rand(-2, 2), rand(0, 1.5), rand(-2, 2))), V(0, rand(2, 6), 0), "#ffd05a", rand(0.3, 0.8), 0.9);
      move((boss.beat += dt), "steal", 0.05, 0, down);
    } else {
      // Bored: he jumps out of the garden.
      p.y += dt * (4 + boss.away * 26);
      mesh.rotation.y += dt * 12;
      move((boss.beat += dt), "hurt", boss.life / boss.max);
    }
    if (boss.away > 1.6) (mesh.visible = false, boss = null, bossIn = BOSS.every, coming = -1);
    return;
  }
  if (p.y > 0) {
    p.y = Math.max(0, p.y - dt * 30);
    if (!p.y) (boom(1), shake = 1.3, Array.from({ length: 50 }, (_, i) => sparks.add(p, V(Math.sin(i) * rand(4, 9), rand(1, 5), Math.cos(i) * rand(4, 9)), "#c9c3e6", rand(0.5, 1), 0.9)));
    mesh.rotation.y = Math.atan2(me.x - p.x, me.z - p.z);
    return;
  }
  boss.t -= dt;
  boss.hurt = Math.max(0, boss.hurt - dt);
  boss.still = Math.max(0, boss.still - dt);
  const held = boss.still > 0 || boss.is.rig.reeling;
  // He walks from side to side, so you have to follow him with your aim. If only a blade hurts him, he comes to the nearest player.
  const weak = TOOLS.find((t) => t.id === BOSSES[boss!.k].weak), near = weak && !weak.wait ? [me, ...awake().map((f) => f.mesh.position)].sort((a, b) => a.distanceTo(p) - b.distanceTo(p))[0] : undefined;
  const side = V(me.z - boss.home.z, 0, boss.home.x - me.x).normalize(), want = !leads() ? boss.walk.clone() : near ? clear(near.clone().setY(0).add(p.clone().sub(near).setY(0).normalize().multiplyScalar(4.9)), 2.4) : clear(boss.home.clone().addScaledVector(side, Math.sin(clock * 0.9) * 2.4), 2.4), gap = want.sub(p).setY(0), walking = gap.length() > 0.25;
  if (walking && !held) p.addScaledVector(gap.clone().normalize(), Math.min(gap.length(), dt * (leads() ? 2.2 : 3 + gap.length())));
  mesh.rotation.y = Math.atan2(me.x - p.x, me.z - p.z);
  boss.swing = Math.max(0, boss.swing - dt * 1.7);
  if (!boss.still) boss.beat += dt;
  move(boss.beat, boss.hurt ? "hurt" : walking && !held ? "walk" : "steal", boss.life / boss.max, boss.swing);
  // Stay next to him and he hits you with his hand. First he swings, so you can step back.
  const reach = Math.hypot(me.x - p.x, me.z - p.z);
  if (walking && !held && Math.floor(clock * 2.4) !== Math.floor((clock - dt) * 2.4)) STOMP[BOSSES[boss.k].id as "king"](clamp(1.2 - reach / 18, 0.05, 1));
  if (boss.close > 0 && (boss.close -= dt) <= 0) { if (reach < 4.4) robbed(BOSS.slap, me.clone().sub(p).setY(0)); boss.close = -2.6; }
  else if (boss.close < 0) boss.close = Math.min(0, boss.close + dt);
  else if (!boss.close && reach < 3.5 && !sitting) (boss.close = 0.42, boss.swing = 1, swish());
  // Hands, scissors and the chainsaw work too when you stand close.
  if (down && !sitting && !TOOLS[tool].wait && aimBoss() && Math.hypot(me.x - p.x, me.z - p.z) < 6) {
    const seconds = bossHit(boss.k, using(tool), using(owned - 1), dt), id = TOOLS[tool].id, spot = skinSpot()();
    biting = seconds ? 0.18 : 0;
    if (!seconds) hurtBoss(0, spot);
    else {
      // The blade bites again and again, and you feel every bite.
      if ((boss.bite -= dt) <= 0) {
        boss.bite = id === "saw" ? 0.11 : id === "scissors" ? 0.24 : 0.28;
        kick = id === "saw" ? 0.35 : 1;
        CHOP[id]?.();
        strike(spot, me.clone().sub(p).setY(0).normalize(), id === "saw" ? 0.3 : 0.6);
      }
      hurtBoss(seconds, spot);
    }
  }
  if (boss.away) return;
  if (!sitting && (boss.coalIn -= dt) < 0) {
    boss.coalIn = angry() ? 2.6 : 3.4;
    boss.swing = 1;
    swish(0.7);
    if (Math.random() < 0.4) ROAR[BOSSES[boss.k].id as "king"](0.35);
    coalAge = 0;
    coalFrom = p.clone().setY(4.6);
    coalTo = me.clone().setY(0.2);
    coal.visible = mark.visible = true;
    mark.position.copy(coalTo).setY(0.09);
    tone(300, 120, 0.3, 0.12, "sawtooth", 0.2);
  }
  if (boss.t <= 0 && leads()) fleeBoss();
}

// ---------------------------------------------------------------- Santa flies over
const express = sleigh(), parcel = dropBox(), RIDE = 11;
let ride = -1, rideIn = 60, rideYaw = 0, dropAge = -1, dropFrom = V(), dropTo = V();
const rideFrom = V();
express.scale.setScalar(1.5);
express.visible = parcel.visible = false;
scene.add(express, parcel);
function callSanta() {
  ride = 0;
  rideYaw = yaw;
  rideFrom.copy(me).setY(0);
  express.visible = true;
  jingle();
  recorder?.note("message", "Santa flies over");
}
/** He flies a big half circle around you, so he passes the sky on both sides of the present. */
const rideAt = (t: number) => { const a = rideYaw + 2.1 - (t / RIDE) * 4.2; return V(rideFrom.x - Math.sin(a) * 25, 13.5 + Math.sin(t * 1.3) * 0.7, rideFrom.z - Math.cos(a) * 25); };
/** True when this click, or walking there, opened the present from the sky. */
function openDrop(click = false) {
  if (dropAge < 0 || phase !== "play") return false;
  const p = parcel.position;
  if (click) { aim(); if (!onIt(p.clone().setY(p.y + 0.5), 1) || me.distanceTo(p) > (touch ? 60 : 16)) return false; }
  else if (Math.hypot(me.x - p.x, me.z - p.z) > 1.8 || p.y > 1.2) return false;
  cookieGlow(p.clone().setY(p.y + 0.6), "#ffd05a", 46);
  for (let i = 0; i < 24; i++) scrap(p.clone().setY(p.y + 0.6), V(rand(-4, 4), rand(2, 8), rand(-4, 4)), rand(0.12, 0.3), i % 2 ? "#2f8a57" : "#f4b52f");
  dropAge = -1;
  parcel.visible = false;
  counts.drops++;
  boom(0.3);
  jingle();
  const kind = dropPrize(Math.random(), team.some((l) => l.length));
  start(kind);
  if (kind === "storm") counts.storms++;
  const text: Record<typeof kind, [string, string]> = { power: ["Santa's power", "Everything rips twice as much"], gold: ["Golden hour", `All paper pays ${BOOST} times more`], frenzy: ["RIP FRENZY", "One swipe tears a whole side"], storm: ["COOKIE STORM", "Hold the mouse and catch them all"], rush: ["Sugar rush", `Helpers work ${BOOST} times faster`] };
  toast(...text[kind]);
  return true;
}
function flyOver(dt: number) {
  if (phase !== "play") { express.visible = parcel.visible = false; ride = dropAge = -1; return; }
  if (ride < 0) { if (ripped && !boss && bossIn > BOSS.warn && !sitting && dropAge < 0 && (rideIn -= dt) < 0) callSanta(); }
  else {
    const was = ride, p = rideAt((ride += dt));
    express.position.copy(p);
    express.up.set(0, 1, 0);
    express.lookAt(rideAt(ride + 0.1));
    express.rotateZ(-0.16);
    express.children.forEach((d) => { if (d.name === "deer") gallop(d, clock * 0.8 + d.position.x); });
    for (let i = 0; i < 2; i++) sparks.add(p.clone().add(V(rand(-1, 1), rand(-0.6, 0.4), rand(-1, 1))), V(rand(-0.5, 0.5), rand(-1.4, -0.3), rand(-0.5, 0.5)), FIRE[Math.floor(rand(0, 6))], rand(0.4, 0.9), rand(0.8, 1.6));
    if (Math.floor(ride / 0.9) !== Math.floor(was / 0.9)) tone(4200 + rand(0, 900), 4100, 0.14, 0.04, "sine", 0.7);
    if (was < 2.3 && ride >= 2.3) (laugh(), toast("HO HO HO!", "Santa drops a present for you"));
    // The present falls when he is well in view, and glides to a free spot near you.
    if (was < 3.4 && ride >= 3.4) {
      const turn = Math.atan2(me.x - p.x, me.z - p.z) - yaw, a = yaw + Math.sign(Math.sin(turn)) * 0.6, to = clear(V(me.x - Math.sin(a) * 5, 0, me.z - Math.cos(a) * 5), 1.5), flat = Math.hypot(to.x, to.z);
      if (flat > YARD - 1.5) to.multiplyScalar((YARD - 1.5) / flat);
      dropFrom = p.clone();
      dropTo = to;
      dropAge = 0;
      parcel.visible = true;
      tone(900, 300, 0.5, 0.08, "sine", 0.4);
    }
    if (ride > RIDE) (ride = -1, rideIn = rand(110, 160), express.visible = false);
  }
  if (dropAge < 0) return;
  dropAge += dt;
  const t = Math.min(1, dropAge / 4.5), chute = parcel.children[1];
  parcel.position.lerpVectors(dropFrom, dropTo, ease(Math.min(1, t * 1.25))).setY(dropFrom.y * (1 - t));
  parcel.rotation.set(0, clock * 0.5, Math.sin(clock * 2.2) * 0.14 * (1 - t));
  // After the landing the parachute sinks down and is gone.
  const open = clamp(1 - (dropAge - 4.5) * 1.6, 0.001, 1);
  chute.visible = open > 0.01;
  chute.scale.set(1 + (1 - open) * 0.5, open, 1 + (1 - open) * 0.5);
  if (t >= 1 && dropAge - dt < 4.5) (puff(500, 0.2, 0.3, 150), tone(130, 60, 0.15, 0.2));
  if (Math.random() < dt * 18) sparks.add(parcel.position.clone().add(V(rand(-0.6, 0.6), rand(0.2, 1), rand(-0.6, 0.6))), V(0, rand(0.8, 2.4), 0), "#ffd05a", rand(0.15, 0.4), 1.2);
  if (!sitting) openDrop();
  // It waits for you, but not forever.
  if (dropAge > 60) (dropAge = -1, parcel.visible = false);
}

// ---------------------------------------------------------------- the angry present
/** Cocoa calms the present for some minutes. You buy it from Santa. */
function cocoa() {
  const price = cocoaPrice(goal());
  if (!angry() || !nearSanta()) return;
  if (cash < price) return void tone(200, 160, 0.15, 0.1, "square");
  cash -= price;
  calm = ANGRY.calm;
  counts.cocoa++;
  jingle();
  say("calm", true);
}
function temper(dt: number) {
  const was = calm;
  calm = Math.max(0, calm - dt);
  if (angry() && (!told.has("angry") || was > 0)) (say("angry", true), said.angry = 0, tell("angry"), boom(0.8), shake = 1);
  rage += ((angry() ? 1 : 0) - rage) * Math.min(1, dt * 0.8);
}

// ---------------------------------------------------------------- Santa by the fire
const claus = clausModel;
let clausSize = 0, clausJoy = 0;
claus.position.copy(SANTA_SPOT);
claus.rotation.y = Math.atan2(-SANTA_SPOT.x * 0.3 + FIRE_SPOT.x * 0.3 - SANTA_SPOT.x * 0.2, FIRE_SPOT.z * 0.3 - SANTA_SPOT.z * 0.5);
scene.add(claus);
const nearSanta = () => phase === "play" && !sitting && Math.hypot(me.x - SANTA_SPOT.x, me.z - SANTA_SPOT.z) < 3.8;
function feed() {
  const price = santaPrice(santaLevel);
  if (!nearSanta() || santaLevel >= SANTA) return;
  if (cash < price) return void tone(200, 160, 0.15, 0.1, "square");
  cash -= price;
  santaLevel++;
  const k = Math.floor(Math.random() * GIFTS.length);
  gifts[k]++;
  clausJoy = 1;
  toast(santaLevel === SANTA ? "Final Claus!" : `Santa gives you: ${GIFTS[k].name}`, `Forever: ${GIFTS[k].about}`);
  [196, 165, 147].forEach((f, i) => setTimeout(() => { tone(f, f * 0.82, 0.2, 0.22, "triangle", 0.3); puff(400, 0.12, 0.12, 200); }, i * 230));
  jingle();
}
function santaLives(dt: number) {
  // A thin boy first, a giant at the end. His belly grows faster than he does.
  clausSize += (santaLevel / SANTA - clausSize) * Math.min(1, dt * 3);
  clausJoy = Math.max(0, clausJoy - dt * 0.7);
  const tall = 0.62 + clausSize * 1.05, laugh = Math.sin(clock * 22) * clausJoy * 0.05, breath = Math.sin(clock * 1.7) * 0.012;
  claus.scale.set(tall * (0.82 + clausSize * 0.42 + laugh), tall * (1 + breath - laugh), tall * (0.85 + clausSize * 0.35 + laugh));
  claus.rotation.z = Math.sin(clock * 0.8) * 0.02;
}

// ---------------------------------------------------------------- the chair by the fire
const CHAIR = 250;
let chair = false, sitting = false;
const chill = new Chill(camera, (f) => tone(f, f, 0.14, 0.025, "triangle"));
/** Marshmallows pay a little, the best ones the most. */
function taste(how: "raw" | "soft" | "perfect" | "burnt") {
  const money = Math.max(1, Math.round(goal() * { raw: 0, soft: 0.002, perfect: 0.008, burnt: 0 }[how]));
  for (let i = 0; i < 5; i++) setTimeout(() => puff(rand(900, 1700), 0.05, 0.14), i * 110);
  if (how === "perfect" || how === "burnt") counts[how]++;
  if (how === "raw") return toast("Still cold");
  if (how === "burnt") return (puff(300, 0.5, 0.2, 90), toast("Burnt to charcoal"));
  cash += money;
  gained(money, how === "perfect" ? "PERFECT MARSHMALLOW" : "NICE AND WARM");
  if (how === "perfect") toast("Perfect marshmallow!");
  if (how === "perfect") jingle();
}
const nearChair = () => phase === "play" && !sitting && Math.hypot(me.x - SEAT.x, me.z - SEAT.z) < 3.4;
function sit() {
  if (sitting) return stand();
  if (!nearChair()) return;
  if (!chair) {
    if (cash < CHAIR) return void tone(200, 160, 0.15, 0.1, "square");
    cash -= CHAIR;
    chair = true;
    jingle();
  }
  letGo();
  sitting = true;
  yaw = SEAT_YAW;
  pitch = 0.02;
  push.set(0, 0, 0);
  puff(500, 0.3, 0.2, 200);
  chill.sit(true);
  document.body.classList.add("chill");
}
function stand() {
  sitting = false;
  chill.sit(false);
  // You get up on the open side, between the chair and the present.
  me.set(SEAT.x + Math.cos(SEAT_YAW) * 1.3, EYE, SEAT.z - Math.sin(SEAT_YAW) * 1.3);
  document.body.classList.remove("chill");
}
const show = (n: number) => Math.ceil(n).toLocaleString("en-US");
/** Everything on the screen that words must not cover. Measured a few times a second, because measuring is slow. */
let busyAt = 0, busyBoxes: DOMRect[] = [];
let spot = 0;
let bubbleText: string | null = null, bubbleSize = [0, 0];
/** Finds a free place around the face of the present: right, left, below or above it. When words are everywhere there, it goes next to the middle of the screen. */
function placeBubble(b: HTMLElement, x: number, y: number, face: number): [number, number] {
  if (clock < busyAt - 1 || clock > busyAt) {
    busyAt = clock + 0.25;
    busyBoxes = [...document.querySelectorAll<HTMLElement>("#top, #mid > *, #tools, #stick, #tip, #shop, #panel:not([inert]), #trophies, #gear, #attack")].filter((e) => e.offsetWidth && getComputedStyle(e).opacity !== "0" && getComputedStyle(e).visibility !== "hidden").map((e) => e.getBoundingClientRect());
  }
  if (b.textContent !== bubbleText || busyAt === clock + 0.25) (bubbleText = b.textContent, bubbleSize = [b.offsetWidth, b.offsetHeight]);
  const [w, h] = bubbleSize, places = [[x + face, y - h / 2], [x - face - w, y - h / 2], [x - w / 2, y + face], [x - w / 2, y - face - h], [wide * 0.62, high * 0.3], [wide * 0.38 - w, high * 0.42]];
  const fit = places.map(([px, py]): [number, number] => [clamp(px, 10, wide - w - 10), clamp(py, 10, high - h - 10)]);
  const cost = fit.map(([px, py], i) => {
    const cover = busyBoxes.reduce((n, r) => n + Math.max(0, Math.min(px + w, r.right + 8) - Math.max(px, r.left - 8)) * Math.max(0, Math.min(py + h, r.bottom + 8) - Math.max(py, r.top - 8)), 0);
    // It stays where it is unless another place is really better.
    return cover * 40 + Math.hypot(px - places[i][0], py - places[i][1]) * h + (i === spot ? 0 : 400) + (i > 3 ? 6000 : i);
  });
  spot = cost.indexOf(Math.min(...cost));
  return fit[spot];
}
let shownKey = "", shownTip = "-";
function screen(dt: number) {
  shownLeft += (left - shownLeft) * Math.min(1, dt * 14);
  if (Math.abs(shownLeft - left) < 0.6) shownLeft = left;
  shownCash += (cash - shownCash) * Math.min(1, dt * 14);
  const text = show(shownLeft);
  if (text !== $("#left").textContent) $("#left").textContent = text;
  $("#left").style.transform = `scale(${1 + pop * 0.07})`;
  $("#cash").textContent = dollars(shownCash + 0.01);
  // Twice a second, so you can read it.
  if (clock < paceAt - 1 || clock > paceAt) (paceAt = clock + 0.5, $("#pace").textContent = `+${dollars(pace)}/s`);
  const upgrade = cash >= levelPrice(tool, levels[tool]), next = best(), many = items.filter((it) => !it.locked && cash >= it.price).length;
  // The bar under the next tool fills with your money.
  const saved = owned < TOOLS.length ? Math.floor(Math.min(1, cash / toolPrice(own, owned)) * 50) / 50 : 0;
  ownFirst();
  keepLate();
  const key = `${counts.shopped > 0} ${tool} ${owned} ${many} ${saved} ${phase === "play"} ${ripped} ${levels} ${late} ${small()} ${needed()} ${own.friend}`;
  if (key !== shownKey) {
    shownKey = key;
    $("#tools").style.display = phase === "play" ? "" : "none";
    $("#shop").style.display = $("#trophies").style.display = phase === "play" && ripped ? "" : "none";
    $("#shop").classList.toggle("can", many > 0);
    $("#shop").classList.toggle("first", many > 0 && !counts.shopped);
    $("#shop i").textContent = many ? String(many) : "";
    $<HTMLImageElement>("#attack img").src = ICONS[TOOLS[tool].id];
    $("#edit").hidden = owned < 2;
    const need = needed();
    buttons.forEach((b, i) => {
      const can = i === owned && saved >= 1;
      b.className = editing ? (i === picked ? "picked" : "") : i === tool ? "on" : i === need ? "need" : i < owned ? "" : can ? "can" : "locked";
      // The tool that hurts the boss always has a place.
      b.hidden = editing ? i >= owned : !inBar(i) && i !== owned && i !== need;
      // The next one to buy is always the last. Its own number buys it.
      b.style.order = String(i === owned ? 99 : i === late ? FIXED : place(i) + (place(i) < FIXED ? 0 : 1));
      b.querySelector("kbd")!.textContent = i === owned ? String(buyKey() % 10) : editing && place(i) >= FIXED ? (i === late ? "9" : "R") : inBar(i) || editing ? (place(i) < FIXED ? String(place(i) + 1) : shared().length > 1 ? "9 · R" : "9") : i === need ? "F" : "";
      b.querySelector("small")!.textContent = editing ? "" : i === tool ? TOOLS[i].name : i < owned ? "" : can ? "Buy" : dollars(toolPrice(own, i));
      b.querySelector("i")!.textContent = i < owned && levels[i] ? `Lv ${levels[i]}` : "";
      b.style.setProperty("--full", i === owned ? String(saved) : "0");
    });
  }
  const dot = $("#dot"), wall = pull?.wall ?? ((locked || touch) && !sitting && !panel.open && (phase === "play" || phase === "last") ? (look()?.object.userData.wall as Wall | undefined) : undefined), far = !!wall && !reaches(wall);
  dot.classList.toggle("far", far);
  dot.style.display = (locked || pull || (touch && live && (phase === "play" || phase === "last"))) && !panel.open && !sitting ? "" : "none";
  dot.classList.toggle("hit", clock - hitAt < 0.1);
  $("#boss").classList.toggle("hit", clock - hitAt < 0.1);
  dot.style.setProperty("--p", `${Math.min(100, circle(wall) * 100)}%`);
  dot.style.left = locked ? "50%" : `${(pointer.x * 0.5 + 0.5) * wide}px`;
  dot.style.top = locked ? "50%" : `${(0.5 - pointer.y * 0.5) * high}px`;
  // The next thing you can buy, with its key. The mouse can stay in the game.
  const price = santaPrice(santaLevel), money = dollars, key2 = (k: string, text: string, ok = true) => touch ? (k === "Hold" ? `<span>Hold: ${text.toLowerCase()}</span>` : `<button data-key="${k}" class="${ok ? "" : "no"}">${text}</button>`) : `<span class="${ok ? "" : "no"}"><kbd>${k}</kbd>${text}</span>`;
  const byFire = nearSanta() && !boss ? (santaLevel < SANTA ? key2("R", `Feed Santa ${money(price)}`, cash >= price) : "") + (angry() ? key2("C", `Cocoa for the present ${money(cocoaPrice(goal()))}`, cash >= cocoaPrice(goal())) : "") : nearChair() && !boss ? key2("F", chair ? "Sit by the fire" : `Buy the fire chair $${CHAIR}`, chair || cash >= CHAIR) : "";
  // One line above the tools: the most useful thing you can do right now.
  const tip = editing ? `Drag to swap. ${touch ? "Tap the snow" : "Press I"} when done` : panel.open || shownLesson ? "" : imp.visible && !impAway && stolen > 0 ? `Krampus steals your money. ${touch ? "Tap" : "Click"} him ${THIEF.hits - impHits} times` : boss && !boss.away ? (coalAge >= 0 && me.distanceTo(coalTo) < 2.8 ? "Coal! Leave the red ring" : needed() >= 0 ? (key2("F", `Take the ${TOOLS[needed()].name.toLowerCase()}. ${BOSSES[boss.k].how}`)) : TOOLS[tool].wait ? "Shoot the boss" : BOSSES[boss.k].weak ? `Go close and hold ${touch ? "your finger on it" : "the mouse"}` : touch ? "Tap a tool you can throw" : "Scroll to a tool you can throw") : petting ? "" : seesKitten() ? (tool ? key2(touch ? "Hand" : "1", "Use your hand to pet the kitten") : key2("Hold", "Pet the kitten")) : sitting ? (idleSeat > 9 ? "" : key2("Hold", "Roast") + key2("Q", "Phone") + key2("Scroll", touch ? "Next" : "Next video") + key2("W", "Stand up")) : byFire || (hinted ? hinted : touch || (phase !== "play" && !far) || (!ripped && !far) ? "" : far ? key2("W", "Too far, walk closer") : locked ? (next && !counts.shopped ? key2("P", "Open the shop, you can buy something") : (upgrade && next?.id !== `tool${tool}` ? key2("Q", `Upgrade ${TOOLS[tool].name.toLowerCase()} ${dollars(levelPrice(tool, levels[tool]))}`) : "") + (next ? key2("E", `${next.id === `tool${tool}` ? "Upgrade " : next.level ? "Level up: " : ""}${next.name} ${dollars(next.price)}`) : "")) : "Click the present to go on");
  if (tip !== shownTip) (shownTip = tip, $("#tip").innerHTML = tip, $("#tip").style.display = tip ? "" : "none");
  // After the last layer all words go to the bottom, so the star, the tree and the present stay free.
  document.body.classList.toggle("finale", phase !== "play" && phase !== "last");
  const bubble = $("#bubble"), at = gift.card.getWorldPosition(V()).add(V(0, -size() * 0.2, 0)).project(camera), front = at.z < 1 && Math.abs(at.x) < 1.3 && Math.abs(at.y) < 1.5;
  const face = clamp((size() * 0.24 * high) / Math.max(1, me.distanceTo(present.position)), 40, 260), [bx, by] = placeBubble(bubble, front ? (at.x * 0.5 + 0.5) * wide : wide / 2, front ? (0.5 - at.y * 0.5) * high : 60, front ? face : 0);
  bubble.style.transform = `translate(${bx}px, ${by}px)`;
  bubble.style.opacity = words && !teller && !boss ? "1" : "0";
  messages(dt);
}

// ---------------------------------------------------------------- every frame
let tricks = 0, saveIn = 5, shopIn = 0;
let shadowAt = 0, swing = 0, swingSpeed = 0, side = 0, mood: Mood = "happy";
let nightIn = 8;
// Every button on the page clicks. The shop has its own sounds for buying.
addEventListener("pointerdown", (e) => { const b = (e.target as HTMLElement).closest?.("button"); if (b && !b.closest("#panel")) click(); });
function step(dt: number) {
  playTogether(dt);
  if (live && paused()) dt = 0;
  clock += dt;
  coatClock.value = clock;
  gift.time.value = clock;
  own = mine();
  if (live && dt && phase === "play") {
    rate += (torn / dt - rate) * (1 - Math.exp(-dt / PACE.over));
    torn = 0;
    // The garden earns by itself, and money bonuses count for it, too.
    const got = (perSecond(own) / richer(own)) * richness() * dt;
    cash += got;
    counts.money += got;
    flow += got;
    pace += (flow / dt - pace) * Math.min(1, dt / 6);
    income += (flow / dt - income) * Math.min(1, dt / 40);
    flow = 0;
  }
  if ((shopIn -= dt) < 0) (shopIn = 0.2, lookAgain());
  const s = size(), home = present.position;
  wait -= dt;
  if (soon && (soon.t -= dt) < 0) { const { kind } = soon; soon = null; trick(kind); }
  if (hop) {
    hop.t += dt / 0.75;
    home.lerpVectors(hop.from, hop.to, ease(hop.t)).setY(Math.sin(Math.min(1, hop.t) * Math.PI) * 3.2);
    if (hop.t >= 1) {
      hop = null;
      squash = 1.2;
      shake = 0.9;
      boom(0.8);
      for (let i = 0; i < 40; i++) { const a = rand(0, 6.283); sparks.add(home.clone().add(V(Math.sin(a) * s * 0.6, 0.1, Math.cos(a) * s * 0.6)), V(Math.sin(a) * 6, rand(1, 4), Math.cos(a) * 6), "#8f86b8", rand(0.4, 0.9), 0.8); }
    }
  }
  if (live) {
    if (dt && (nightIn -= dt) < 0) (nightIn = rand(9, 22), NIGHT[Math.floor(Math.random() * NIGHT.length)]());
    if (phase === "play" || phase === "last") played += dt;
    steer(dt);
    const on = (a: string, b: string) => (keys.has(a) || keys.has(b) ? 1 : 0);
    const f = on("KeyW", "ArrowUp") - on("KeyS", "ArrowDown") - stick.y, r = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft") + stick.x, gap = Math.hypot(me.x - home.x, me.z - home.z);
    const walk = V(-Math.sin(yaw) * f + Math.cos(yaw) * r, 0, -Math.cos(yaw) * f - Math.sin(yaw) * r);
    if (sitting && (walk.lengthSq() || phase !== "play")) stand();
    if (walk.lengthSq()) {
      if (stick.x || stick.y) roams = true;
      walk.clampLength(0, 1);
      me.addScaledVector(walk, dt * 6);
      counts.walked += dt * 6 * walk.length();
      counts.still = 0;
      if (Math.floor(clock * 2.8) !== Math.floor((clock - dt) * 2.8)) footstep();
    }
    // On a phone you keep a good distance by yourself, until you use the stick. Then only holding the paper brings you close.
    if (touch && !sitting && (!roams || (down && !turning && !petting))) { const want = s / 2 + Math.min(phase === "last" ? 2.4 : TOOLS[tool].range - 1, s * 0.65 + 2.8), k = Math.min(1, dt * 1.5) * (roams ? Math.max(0, 1 - want / (gap || 1)) : 1 - want / (gap || 1)); me.x -= (me.x - home.x) * k; me.z -= (me.z - home.z) * k; }
    me.addScaledVector(push, dt);
    push.multiplyScalar(1 - Math.min(1, dt * 3));
    const edge = s / 2 + 0.95, bx = me.x - home.x, bz = me.z - home.z;
    if (!hop && Math.abs(bx) < edge && Math.abs(bz) < edge) {
      if (Math.abs(bx) > Math.abs(bz)) me.x = home.x + Math.sign(bx) * edge;
      else me.z = home.z + Math.sign(bz || 1) * edge;
    }
    // The fire is hot.
    const fx = me.x - FIRE_SPOT.x, fz = me.z - FIRE_SPOT.z, heat = Math.hypot(fx, fz);
    if (heat < 1.5) (me.x = FIRE_SPOT.x + (fx / (heat || 1)) * 1.5, me.z = FIRE_SPOT.z + (fz / (heat || 1)) * 1.5);
    // Santa and the boss are solid too.
    for (const [p, r] of [[SANTA_SPOT, 0.9 + clausSize * 0.8], [boss && !boss.away ? boss.is.mesh.position : null, 2.2]] as [THREE.Vector3 | null, number][]) if (p) { const x = me.x - p.x, z = me.z - p.z, d = Math.hypot(x, z) || 1; if (d < r) (me.x = p.x + (x / d) * r, me.z = p.z + (z / d) * r); }
    // It crackles, louder when you are close.
    if (!loop("camp", 0.5 * clamp(1 - heat / 15, 0, 1) ** 2) && heat < 11 && Math.random() < dt * 9) puff(rand(900, 3400), rand(0.015, 0.05), (1 - heat / 11) ** 2 * rand(0.05, 0.3));
    const flat = Math.hypot(me.x, me.z);
    if (flat > YARD) (me.x *= YARD / flat, me.z *= YARD / flat);
    me.y = EYE + (walk.lengthSq() ? Math.abs(Math.sin(clock * 8.8)) * 0.07 : 0) - kneel * 0.5;
    if (sitting) me.set(SEAT.x, 1.42 + Math.sin(clock * 1.3) * 0.012, SEAT.z);
    present.updateMatrixWorld();
    camera.position.copy(me);
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld();
    if (thumb >= 0) aimThumb(); else if (poked) poke(); else if (touch && !sitting && finger < 0) pointer.set(0, 0);
    if (down && !turning && !sitting && !petting) { if (TOOLS[tool].wait) fire(); else if (!pull && clock > ripAgain && !aimBoss()) grab(); }
    rip(dt);
    const before = left;
    helpersWork(dt);
    helped += before - left;
    shade();
    cookies(dt);
    thief(dt);
    fight(dt);
    temper(dt);
    flyOver(dt);
    santaLives(dt);
    pet(dt);
    goals(dt);
    wonder(dt);
    idleSeat = sitting ? idleSeat + dt : 0;
    if (sitting) counts.sat += dt;
    if (phase === "play") secrets(dt);
    const eaten = chill.step(dt, clock, sitting && down);
    if (eaten) taste(eaten);
    ending(dt);
    talk(dt);
    idle += dt;
    lazy += dt;
    if (idle > 30 && ripped && phase === "play") (idle = 0, say("idle"));
    if (phase === "play" && ripped && !hop && !boss && (surprise -= dt) < 0) {
      const kind = (["hop", "sneeze", "bribe"] as Trick[])[tricks++ % 3];
      surprise = 90;
      announce(LINES[kind][Math.floor(Math.random() * LINES[kind].length)]);
      plan(kind);
    }
    if ((saveIn -= dt) < 0) (saveIn = 5, save(), upload());
    recorder?.tick(played, { left, cash, tool: TOOLS[tool].id, hold: down && !sitting, wheel: panel.open, helped, stolen, x: me.x, z: me.z, yaw, pitch }, facts());
    shake = Math.max(0, shake - dt * 1.9);
    // Every throw kicks your view up a little.
    camera.rotation.set(pitch + (TOOLS[tool].wait ? kick * kick * 0.022 : 0) + Math.sin(clock * 71) * shake * 0.02, yaw, Math.sin(clock * 57) * shake * 0.02);
    // The first second flies from the menu to your eyes.
    if (enter < 1) {
      enter = Math.min(1, enter + dt / 1.1);
      camera.position.lerpVectors(from.at, camera.position, ease(enter));
      camera.quaternion.slerpQuaternions(from.turn, camera.quaternion, ease(enter));
      camera.updateMatrixWorld();
    }
  } else lobby.step(dt, clock, s, camera, gift.card);
  ripping(clamp(speed / 9, 0, 1), TOOLS[tool].id === "saw" ? 600 : pull?.wall.top.kind === "bubble" ? 900 : 1500);
  const sawing = TOOLS[tool].id === "saw" && live && phase === "play";
  if (!loop("saw", sawing ? (pull ? 0.32 : 0.07) : 0) && sawing && Math.floor(clock * 22) !== Math.floor((clock - dt) * 22)) tone(pull ? 96 + speed * 3 : 58, pull ? 80 : 48, 0.06, pull ? 0.06 : 0.025, "sawtooth");

  // The present: breathing, flinching, and a tag that swings on its string.
  squash = Math.max(0, squash - dt * 2.4);
  pain = Math.max(0, pain - dt * 1.6);
  pop = Math.max(0, pop - dt * 3.5);
  const crouch = soon?.kind === "hop" ? Math.min(1, (1.9 - soon.t) * 1.2) : 0;
  const wob = Math.sin(squash * 18) * squash * 0.07 + Math.sin(clock * 1.8) * 0.004 - crouch * 0.09;
  present.scale.set(s * (1 - wob), s * WALL * (1 + wob), s * (1 - wob));
  present.rotation.z = crouch ? Math.sin(clock * 34) * 0.012 * crouch : speed ? Math.sin(clock * 38) * 0.003 : 0;
  const seen = live ? me : camera.position, to = Math.round(Math.atan2(seen.x - home.x, seen.z - home.z) / (Math.PI / 2)) * (Math.PI / 2);
  side += Math.atan2(Math.sin(to - side), Math.cos(to - side)) * Math.min(1, dt * 5);
  const rim = 0.567 / Math.max(Math.abs(Math.sin(side)), Math.abs(Math.cos(side)));
  gift.tag.position.set(Math.sin(side) * rim, 0.155, Math.cos(side) * rim);
  gift.tag.rotation.y = side;
  gift.tag.scale.setScalar(0.8 + (1 - s / BIG) * 0.65);
  swingSpeed += (-swing * 42 - swingSpeed * 2.2 + (speed ? Math.sin(clock * 31) * 14 : 0) + Math.sin(clock * 1.4) * 0.35) * dt;
  if (squash > 0.98) swingSpeed += 3.2 * (Math.random() < 0.5 ? -1 : 1);
  swing = clamp(swing + swingSpeed * dt, -0.7, 0.7);
  gift.card.rotation.z = swing;
  lid(dt);
  // A new tool frightens it. A chainsaw in your hands never stops being frightening.
  if (tool !== held) (held = tool, dread = tool ? 3 : 0);
  dread = Math.max(0, dread - dt);
  if (pain > 0.95 && clock - hurtAt > 0.7) (hurtAt = clock, hurt = tool > 2 ? (["ouch", "cry", "dizzy", "scream", "ko"] as const)[Math.floor(Math.random() * 5)] : "ouch");
  const fear = dread > 2.2 ? "shock" : dread > 0 ? FEAR[TOOLS[tool].id] : TOOLS[tool].id === "saw" && !pull ? (Math.sin(clock * 0.7) > 0.3 ? "grin" : "scared") : undefined;
  if (fear && pain < 0.45) gift.card.rotation.z += Math.sin(clock * 47) * 0.03;
  const feel: Mood = !live ? lobby.mood : pain > 0.45 ? hurt : boss && !boss.away ? (Math.sin(clock * 0.9) > 0 ? "evil" : "rage") : panel.open ? "glare" : fear ?? (mouth > 0.4 ? "talk" : phase === "last" ? "hope" : phase === "play" && left < 270_000 && !angry() ? "sad" : angry() ? "angry" : Math.sin(clock * 0.9) > 0.988 ? "shut" : "happy");
  if (feel !== mood) gift.setMood((mood = feel));
  walls.forEach((w) => (w.uniforms.uSize.value = s));
  pool.position.set(home.x, 0.035, home.z);
  pool.scale.setScalar(s * 2.7 + 2);
  contact.position.set(home.x, 0.045, home.z);
  contact.scale.setScalar(s * 1.75 * (1 - home.y * 0.12));

  // Your hand and the tool.
  models.forEach((g, i) => (g.visible = live && !sitting && i === tool && !["open", "star", "lit", "wrap", "done"].includes(phase)));
  const reach = pull ? 0.12 : biting ? 0.2 : 0;
  kick = Math.max(0, kick - dt * 5);
  grip.position.lerp(V((camera.aspect < 0.8 ? 0.19 : 0.37) - reach, -0.34 + reach + Math.sin(clock * 8.8) * (keys.size && !pull ? 0.012 : Math.sin(clock * 1.5) * 0.002), -0.74 - reach + kick * 0.16), Math.min(1, dt * 14));
  grip.rotation.set(kick * 0.25, 0, 0);
  liveTool(dt);
  fitNow();
  fitParts(dt);
  if (kneel > 0.02 && !tool) {
    // The hand goes to its head and strokes from front to back.
    const s = Math.sin(clock * 3.4), to = camera.worldToLocal(pussHead().add(V(0, 0.07, 0))).add(V(0.05 + s * 0.045, 0.05 + Math.abs(s) * 0.012, 0.13));
    grip.position.lerp(to, kneel);
    grip.rotation.set(-0.5 * kneel, 0.25 * kneel, s * 0.12 * kneel);
  }
  if (tool === 0) {
    const tug = pull ? Math.sin(clock * 13) * Math.min(1, speed / 5) : Math.sin(clock * 1.4) * 0.15;
    bare.rotation.set(0.2 + tug * 0.12, 0.3, 0.34);
  }
  const snip = tool === 1 && (speed || biting) ? Math.abs(Math.sin(clock * 16)) * 0.42 : 0.16;
  if (tool === 1 && (speed || biting) && Math.floor((clock * 16) / Math.PI) !== Math.floor(((clock - dt) * 16) / Math.PI)) sample("scissors", 0.25);
  blades.forEach((b, i) => (b.rotation.y = (i ? -1 : 1) * snip));
  if (models[tool].visible) moveFingers(dt, snip);
  if (tool === 1 && speed && Math.floor((clock * 16) / Math.PI) !== Math.floor(((clock - dt) * 16) / Math.PI)) puff(3200, 0.035, 0.1);
  camera.updateMatrixWorld();
  const hand = grip.getWorldPosition(V());
  // The old strips are gone before the ending, so nothing stands between you and the star.
  const over = phase !== "play" && phase !== "last";
  if (over) while (ribbons.length && ribbons[0].width < 0.04) ribbons.shift()!.remove();
  ribbons.forEach((r) => { if (over) r.width *= Math.max(0, 1 - dt * 2.5); if (over || r.held || (r.age < 20 && r.at.some((p, i) => p.distanceToSquared(r.old[i]) > 1e-5))) r.step(Math.min(dt, 0.033), pull?.point, hand); });
  sheets.forEach((p) => p.step(dt));
  stepShots(dt);
  stepScraps(dt, phase === "wrap" && down ? wrapped : phase === "done" ? 1 : 0);
  sparks.step(dt);

  const tall = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  world.update(clock, tall, camera.position, treeLight, rage);
  sparks.set(clock, tall);
  starGlow.set(clock, tall, star.visible ? 1 : 0, star.scale.x);
  if ((shadowAt -= dt) < 0) {
    shadowAt = hop ? 0 : touch ? 0.4 : 0.2;
    // Drawing the shadows costs as much as half a picture, so it happens only when the present has changed.
    const key = live ? `${s.toFixed(1)} ${home.x.toFixed(1)} ${home.y.toFixed(1)} ${home.z.toFixed(1)} ${phase} ${lidAway.toFixed(1)}` : "";
    if (!key || key !== shadowKey) (shadowKey = key, renderer.shadowMap.needsUpdate = true);
  }
  if ((tidyAt -= dt) < 0) (tidyAt = 0.5, tidy(2));
  if (live) (teach(dt), screen(dt));
  renderer.render(scene, camera);
}
let shadowKey = "", tidyAt = 0;
const tidied = new WeakSet<THREE.BufferGeometry>();
/** Makes new things light for the graphics card, a few at a time. */
function tidy(most: number) {
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    // Only the garden and the present throw real shadows. Those can stay as they are.
    if (live && m.castShadow && !(m as unknown as THREE.InstancedMesh).isInstancedMesh && !within(m, present)) m.castShadow = false;
    if (most > 0 && !tidied.has(m.geometry)) (tidied.add(m.geometry), weld(m.geometry) && most--);
  });
}
const lighten = (top: THREE.Object3D) => top.traverse((o) => { const g = (o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry; if (g && !tidied.has(g)) (tidied.add(g), weld(g)); });
const within = (o: THREE.Object3D | null, top: THREE.Object3D): boolean => !!o && (o === top || within(o.parent, top));
/** The lid hops a little on loud words, and flies off at the end. */
function lid(_dt: number) {
  gift.lid.position.set(lidAway * 1.7, 1 + pain * 0.015 + Math.sin(lidAway * Math.PI) * 1.6 - lidAway * 0.98, lidAway * -0.9);
  gift.lid.rotation.set(0, lidAway * 0.7, lidAway * -0.12);
}

// ---------------------------------------------------------------- controls
const point = (e: PointerEvent) => pointer.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
let sensitivity = 1, lastMove = 0;
/** The finger that rips, and a second one that looks around. Both remember where they were. */
let finger = -1, looker = -1;
/** The thumb on the attack button. The button stays in its place: holding it attacks, and dragging from it turns the view, like dragging anywhere else. */
let thumb = -1, walker = -1, homing = false;
/** When you last turned the view yourself, and whether you did it since you pressed the button. */
let turnedAt = -9, aimed = false;
/** On a phone you play with a stick and a button, or you touch the paper itself. The attack can be under either hand. */
let lefty = false;
/** How far the stick is pushed, from -1 to 1. */
const stick = { x: 0, y: 0 };
function aimThumb() {
  const seen = (at: THREE.Vector3) => { const p = at.project(camera); return p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95 ? p : undefined; };
  const thief = imp.visible && !impAway && phase === "play", foe = (boss && !boss.away && seen(bossMiddle())) || (thief && seen(impMiddle()));
  // The aim stays in the middle of the screen. Only when you hold the button and do nothing else, it rubs over the paper by itself.
  const still = clock - turnedAt > 0.6 && !stick.x && !stick.y, x = foe ? foe.x : still ? (Math.sin(clock * 4.3) * 0.5) / Math.max(1, camera.aspect) : 0, y = foe ? foe.y : still ? Math.sin(clock * 1.1) * 0.5 : 0;
  pointer.set(pointer.x + (x - pointer.x) * 0.35, pointer.y + (y - pointer.y) * 0.35);
  if (foe || aimed) homing = false; else if ((boss && !boss.away) || thief || !look()) homing = true;
}
/** When you only hold the button and there is nothing in front of you, the view finds the target by itself. */
function steer(dt: number) {
  if (thumb < 0 || !homing) return;
  const to = boss && !boss.away ? bossMiddle() : imp.visible && !impAway && phase === "play" ? impMiddle() : present.position.clone().setY(size() * 0.4), x = me.x - to.x, z = me.z - to.z, k = Math.min(1, dt * 7);
  const off = Math.atan2(Math.sin(Math.atan2(x, z) - yaw), Math.cos(Math.atan2(x, z) - yaw)), up = clamp(Math.atan2(to.y - me.y, Math.hypot(x, z)), -0.6, 0.8) - pitch;
  yaw += off * k;
  pitch += up * k;
  if (Math.abs(off) + Math.abs(up) < 0.06) homing = false;
}
/** Where and when a finger came down, to know a tap from a drag. */
const began = new Map<number, [x: number, y: number, at: number]>();
/** A short tap does one hit right there: a small rip, or one throw. */
let poked: { x: number; y: number; at: number } | undefined;
function poke() {
  const k = (clock - poked!.at) / 0.35;
  pointer.set(poked!.x + ((Math.min(1, k) - 0.5) * 0.4) / Math.max(1, camera.aspect), poked!.y);
  if (k >= 1) (poked = undefined, down = turning = false, letGo());
}
const was = new Map<number, [number, number]>();
const turn = (dx: number, dy: number, k: number) => (yaw -= dx * k * sensitivity, pitch = clamp(pitch - dy * k * sensitivity, -1.2, 1.35));
/** A finger turns the view the way it moves: right looks right, up looks up. */
const drag = (dx: number, dy: number) => { if (dx || dy) (turn(dx, dy, 0.007), turnedAt = clock, aimed = true); };
/** Browsers sometimes report one huge jump out of nowhere. A real fast move speeds up first. */
function mouseLook(dx: number, dy: number) {
  const move = Math.hypot(dx, dy), jump = move > 500 && lastMove < 100;
  lastMove = move;
  if (!jump) turn(dx, dy, 0.0014);
}
/** Asks for the mouse without the speed-up of the system, so the same hand move always turns the same. Not every browser can do that. */
const lock = (raw = true) => {
  try {
    (canvas.requestPointerLock(raw ? { unadjustedMovement: true } : undefined) as Promise<void> | undefined)?.catch?.((e: DOMException) => { if (raw && e.name === "NotSupportedError") lock(false); });
  } catch { /* The game also works with a free cursor. */ }
};
/** After a click on a button the mouse goes straight back to the game. */
function back() { (document.activeElement as HTMLElement | null)?.blur(); if (!touch && live) lock(); }
window.addEventListener("wheel", (e) => { if (panel.open && (e.target as Element).closest?.("#panel")) return; if (sitting) { if (chill.next(e.deltaY > 0 ? 1 : -1)) counts.videos++; return; } if (live && phase === "play" && owned > 1) { const all = order.filter((i) => i < owned); choose(all[(all.indexOf(tool) + (e.deltaY > 0 ? 1 : owned - 1)) % owned]); }; }, { passive: true });
document.addEventListener("pointerlockchange", () => { locked = document.pointerLockElement === canvas; document.body.classList.toggle("locked", locked); if (!locked) (down = false, letGo()); if (locked && panel.open) panel.toggle(false); if (!locked && live && !editing && !panel.open && document.hasFocus() && (phase === "play" || phase === "last")) openSettings(); });
canvas.addEventListener("pointerdown", (e) => {
  if (!live) return;
  if (editing) return edit(false);
  if (touch && !panel.open && !sitting && (phase === "play" || phase === "last")) return touched(e);
  if (touch && finger >= 0 && finger !== e.pointerId) return void ((looker = e.pointerId), was.set(looker, [e.clientX, e.clientY]));
  finger = e.pointerId;
  was.set(finger, [e.clientX, e.clientY]);
  // The right button opens the shop, too.
  if (e.button === 2) return openShop();
  if (panel.open) return closeShop();
  if (!locked) point(e);
  if (!locked && !touch) lock();
  press();
});
function press() {
  if (hitThief() || catchCookie() || openDrop(true)) return;
  down = true;
  if (!tool && seesKitten()) return void (petting = true, turning = false, joy = 0);
  // Without a locked mouse, dragging anything but the present turns the view.
  turning = !locked && phase !== "wrap" && !sitting && !look();
  if (!turning && !sitting && !TOOLS[tool].wait) grab();
  if (phase === "play" && !sitting && !aimBoss()) { const hit = look(); if (!hit) counts.air++; else if (!reaches(hit.object.userData.wall)) counts.far++; }
}
/** Where the middle of the held stick is. */
const base = new Map<number, [number, number]>();
const pad = $("#stick"), gun = $("#attack");
/** The stick jumps under the thumb wherever it lands, so you never have to look for it. */
function plant(e: PointerEvent) {
  pad.style.translate = "";
  const r = pad.getBoundingClientRect(), half = r.width / 2, x = clamp(e.clientX, half * 0.8, innerWidth - half * 0.8), y = clamp(e.clientY, half * 0.8, innerHeight - half * 0.8);
  pad.style.translate = `${x - r.left - half}px ${y - r.top - half}px`;
  pad.classList.add("held");
  was.set(e.pointerId, [e.clientX, e.clientY]);
  base.set(e.pointerId, [x, y]);
}
function pushed(e: PointerEvent) {
  const [x0, y0] = base.get(e.pointerId)!, far = 52, x = (e.clientX - x0) / far, y = (e.clientY - y0) / far, l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1;
  // A small dead spot in the middle, so a resting thumb does nothing.
  Object.assign(stick, l < 0.18 ? { x: 0, y: 0 } : { x: x * k, y: y * k });
  (pad.firstElementChild as HTMLElement).style.translate = `${x * k * far * 0.7}px ${y * k * far * 0.7}px`;
}
function lift() {
  stick.x = stick.y = 0;
  pad.style.translate = (pad.firstElementChild as HTMLElement).style.translate = "";
  pad.classList.remove("held");
}
/** Whether a finger is on the attack button. A bit next to it counts, too. */
const onGun = (e: PointerEvent) => { const r = gun.getBoundingClientRect(); return r.width > 0 && Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width * 0.62; };
/** One half of the screen walks. On the other half the button attacks, and everything around it turns the view. */
function touched(e: PointerEvent) {
  const id = e.pointerId, attack = e.clientX > innerWidth / 2 !== lefty;
  if (!onGun(e)) {
    // Things that fly past are caught with a tap everywhere, also while another finger holds the button.
    const { x, y } = pointer;
    point(e);
    if (hitThief() || catchCookie() || openDrop(true)) return void pointer.set(x, y);
    if (finger >= 0) pointer.set(x, y);
    else began.set(id, [e.clientX, e.clientY, performance.now()]);
  }
  if (finger < 0 && !tool && seesKitten()) return void ((finger = id), was.set(id, [e.clientX, e.clientY]), press());
  if (thumb < 0 && finger < 0 && onGun(e)) {
    finger = thumb = id;
    was.set(id, [e.clientX, e.clientY]);
    gun.classList.add("held");
    pointer.set(0, 0);
    poked = undefined;
    aimed = false;
    aimThumb();
    press();
    // Also when the press caught a cookie, the button goes on ripping.
    down = true;
    turning = false;
  } else if (attack) { if (looker < 0) (looker = id, was.set(id, [e.clientX, e.clientY])); }
  else if (walker < 0) (walker = id, plant(e));
}
window.addEventListener("pointermove", (e) => {
  if (!live) return;
  if (locked) return void mouseLook(e.movementX, e.movementY);
  if (e.pointerId === walker) return pushed(e);
  // Not every phone tells how far a finger moved, so the game counts it.
  const [x, y] = was.get(e.pointerId) ?? [e.clientX, e.clientY];
  if (was.has(e.pointerId)) was.set(e.pointerId, [e.clientX, e.clientY]);
  if (e.pointerId === looker || e.pointerId === thumb) return drag(e.clientX - x, e.clientY - y);
  if (touch && e.pointerId !== finger) return;
  point(e);
  if (down && turning) touch ? drag(e.clientX - x, e.clientY - y) : turn(x - e.clientX, y - e.clientY, 0.005);
});
for (const n of ["pointerup", "pointercancel", "blur"] as const) window.addEventListener(n, (e) => {
  const id = (e as PointerEvent).pointerId;
  was.delete(id);
  const [x0, y0, at] = began.get(id) ?? [0, 0, 0], tap = n === "pointerup" && at && finger < 0 && (id === looker || id === walker) && performance.now() - at < 300 && Math.hypot((e as PointerEvent).clientX - x0, (e as PointerEvent).clientY - y0) < 14;
  began.delete(id);
  if (tap) (point(e as PointerEvent), (poked = { x: pointer.x, y: pointer.y, at: clock }), press(), (turning = false));
  if (id === looker) return void (looker = -1);
  if (id === walker || n === "blur") (walker = -1, lift());
  if (id === thumb || n === "blur") gun.classList.remove("held");
  // Lifting the finger from the stick or a button does not stop the ripping.
  if (n !== "blur" && touch && id !== finger) return;
  finger = thumb = -1;
  down = turning = false;
  letGo();
  if (n === "blur") (keys.clear(), looker = -1, was.clear(), began.clear(), poked = undefined);
});
let roams = false;
/** On a phone the tips are buttons. They do what the key does. */
$("#tip").onclick = (e) => {
  const key = (e.target as HTMLElement).dataset.key;
  if (!key) return;
  if (key === "Hand") return choose(0);
  if (key === "W") return stand();
  if (key === "Scroll") return void (chill.next(1) && counts.videos++);
  for (const n of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(n, { code: `Key${key}` }));
};
window.addEventListener("contextmenu", (e) => e.preventDefault());
window.addEventListener("keydown", (e) => {
  // You type a room code there.
  if (together.open || (e.target as HTMLElement).id === "myname") return;
  keys.add(e.code);
  if (live && e.code === "Tab") e.preventDefault();
  if (e.repeat) return;
  if (live && (e.code === "Tab" || e.code === "KeyP")) return openShop();
  if (panel.open && e.code === "Escape") return closeShop();
  const n = Number(e.code.replace("Digit", ""));
  if (live && e.code.startsWith("Digit")) { if ((n || 10) === buyKey()) { if (owned < TOOLS.length) choose(owned); } else if (n === 9) swap(); else if (n && order[n - 1] < owned) choose(order[n - 1]); }
  if (live && e.code === "KeyF") needed() >= 0 ? choose(needed()) : sit();
  if (live && e.code === "KeyE" && !e.repeat) { const c = coach(), it = c?.buy ?? best()?.id; if (it) buy(it); }
  if (live && e.code === "KeyI") return edit(!editing);
  if (editing && e.code === "Escape") return edit(false);
  if (live && e.code === "KeyT") return board.open ? board.close() : openBoard();
  if (live && paused()) return;
  if (live && e.code === "KeyR") nearSanta() && !boss ? feed() : swap();
  if (live && e.code === "KeyC") cocoa();
  if (live && e.code === "KeyQ") { if (sitting) chill.phoneOut = !chill.phoneOut; else if (!e.repeat) buy(`tool${tool}`); }
  if (e.code === "KeyM") quiet();
});
window.addEventListener("keyup", (e) => { keys.delete(e.code); });
/** A slider in the settings: it shows its value, saves it and uses it at once. */
function slider(name: string, use: (v: number) => void) {
  const input = $<HTMLInputElement>(`#${name} input`), key = `${ALONE}-${name}`;
  const set = () => { $(`#${name} output`).textContent = `${Math.round(+input.value * 100)}%`; input.style.setProperty("--p", `${((+input.value - +input.min) / (+input.max - +input.min)) * 100}%`); use(+input.value); };
  try { input.value = localStorage.getItem(key) ?? input.value; } catch { /* Keep the normal value. */ }
  input.oninput = () => { set(); try { localStorage.setItem(key, input.value); } catch { /* Private windows cannot save. */ } };
  set();
  return input;
}
const volume = slider("volume", (v) => { setVolume(v); setNarratorVolume(v); });
slider("sensitivity", (v) => { sensitivity = v; });
const quiet = () => { counts.quiet = 1; volume.value = +volume.value ? "0" : "0.6"; volume.dispatchEvent(new Event("input")); };
$("#again").onclick = () => location.reload();
/** Left-handed players rip with the left thumb and walk with the right one. */
{
  const key = `${ALONE}-lefty`, [left, right] = document.querySelectorAll<HTMLInputElement>("#lefty input");
  const use = (on: boolean) => {
    lefty = on;
    (on ? left : right).checked = true;
    document.body.classList.toggle("lefty", on);
    roams = false;
    if (touch) $("#how").textContent = `Hold the red button to rip, and drag to aim. Drag anywhere around it to look. Your ${on ? "right" : "left"} thumb walks. It saves by itself.`;
  };
  left.onchange = right.onchange = () => { use(left.checked); try { localStorage.setItem(key, String(+left.checked)); } catch { /* Private windows cannot save. */ } };
  let saved = "0";
  try { saved = localStorage.getItem(key) ?? "0"; } catch { /* Keep the normal value. */ }
  use(saved === "1");
}
hint();
if (load()) (ripped = true, $("#fresh").hidden = !!room.code);
$("#fresh").onclick = (e) => {
  const b = e.currentTarget as HTMLElement;
  if (!b.dataset.sure) return void ((b.dataset.sure = "1"), (b.textContent = "Lose everything? Click again"));
  store(""); recorder?.forget(); upload(true).finally(() => location.reload());
};
const lobby = new Lobby(scene), from = { at: V(), turn: new THREE.Quaternion() };
let enter = 1;
/** Leaves the menu. `told` means that the intro has just said hello. */
export function begin(told = false) {
  if (live) return;
  startSound();
  setMusic(Math.min(6, owned));
  from.at.copy(camera.position);
  from.turn.copy(camera.quaternion);
  enter = 0;
  lobby.leave(camera);
  live = true;
  document.body.classList.add("live");
  $("#menu").hidden = true;
  if (!touch) lock();
  if (ripped) return speak(`*${BACK[Math.floor(Math.random() * BACK.length)]}`);
  hint(touch ? "Hold the red button and drag to rip" : "Hold the mouse on the paper and drag to rip");
  if (!told) speak(`*${STORY.start}`);
  waiting.push(LINES.intro[0]);
}
/** Prepares the first picture while the menu already works. */
export async function prepare() {
  await rest();
  lobby.fill([bossAt(0), bossAt(1)]);
  // The menu waits a little here, so no later frame has to.
  for (let i = 0; i < 12; i++) (tidy(12), await rest());
  // The graphics card prepares every material at the same time, before the first frame needs them.
  await renderer.compileAsync(scene, camera).catch(() => {});
  renderer.setAnimationLoop(frame);
  return { begin };
}

let last = performance.now(), frames = 0, spent = 0;
function frame(now: number) {
  // Slow computers get a softer picture instead of a slow game. Long gaps are a hidden tab, not a slow frame.
  if (now - last < 200) (frames++, spent += now - last);
  if (frames === 40) {
    // Every new size stops the game for a moment: one big step is better than many small ones.
    const ms = spent / frames, was = renderer.getPixelRatio(), soft = Math.max(touch ? 0.7 : 0.75, was * clamp(Math.sqrt(17 / ms), 0.6, 0.9));
    if (ms > 20 && soft < was - 0.01) renderer.setPixelRatio(soft);
    frames = spent = 0;
  }
  step(clamp((now - last) / 1000, 0.001, 0.05));
  last = now;
}
if (recorder && !diary) {
  // Every key and mouse button, down and up.
  for (const n of ["keydown", "keyup"] as const) window.addEventListener(n, (e) => { if (!e.repeat) recorder.note(n, e.code); });
  for (const n of ["pointerdown", "pointerup"] as const) window.addEventListener(n, (e) => recorder.note(n, e.button));
}
window.addEventListener("pagehide", () => { if (live) (save(), upload(true), recorder?.leave()); });
document.addEventListener("visibilitychange", () => { if (live && document.hidden) (save(), upload(true)); });
if (import.meta.hot) {
  // A code change reloads the page. This puts you back where you stood, without the menu.
  import.meta.hot.on("vite:beforeFullReload", () => { if (live && phase === "play") sessionStorage.setItem("stay", JSON.stringify([me.x, me.z, yaw, pitch, present.position.x, present.position.z])); });
  const stay = sessionStorage.getItem("stay");
  sessionStorage.removeItem("stay");
  if (stay && ripped) {
    const [x, z, y, p, px, pz] = JSON.parse(stay);
    me.set(x, EYE, z); yaw = y; pitch = p; present.position.set(px, 0, pz);
    lobby.leave(camera);
    live = true;
    document.body.classList.add("live");
    $("#menu").hidden = true;
    // The browser allows sound and mouse look only after a click.
    window.addEventListener("pointerdown", () => { startSound(); setMusic(Math.min(6, owned)); }, { once: true });
  }
}
if (import.meta.env.DEV) Object.assign(window, { G: {
  step, renderer, choose, trick,
  press: (x: number, y: number) => (pointer.set(x, y), (down = true), (turning = false), grab()),
  move: (x: number, y: number) => pointer.set(x, y),
  release: () => ((down = false), letGo()),
  look: (y: number, p: number) => ((yaw = y), (pitch = p)),
  view: () => [yaw, pitch],
  go: (x: number, z: number) => me.set(x, EYE, z),
  save, buy, plan, panel, openShop, shop: () => items, rate: () => ({ income, garden: perSecond(own), hard: tough(TOTAL - left), power: using().power }),
  pat: () => (down = petting = true), kitty: () => ({ at: puss.position.toArray(), sees: seesKitten(), petting, kneel }),
  wrap: (i: number) => walls.forEach((w) => { w.depth = i + gift.papers.length * 3 - w.i * 3; w.fresh(size()); }), finish: (i = 0) => finishSide(walls[i]), remarks: () => ({ heard: [...heard], quietFor, words, teller }), callSanta, openDrop, strips: ribbons, sheets, walls, toLast, toOpen, sky: () => ({ cookie: cookieAge < 0 ? undefined : cookie.position.toArray(), thief: impMiddle().toArray(), hits: impHits, ride, at: express.position.toArray(), drop: dropAge, box: parcel.position.toArray() }), openBoard, wins: () => [...won], counts, bake, sneak, hitThief, start, frenzy, feed, cocoa, callBoss, hurtBoss, strikeBoss: (k: number) => { const out = me.clone().sub(bossMiddle()).setY(0).normalize(); strike(bossMiddle().addScaledVector(out, 1.45), out, k); }, eat, toast,
  /** Moves a clock of the game, to test what comes later. */
  fightNow, leads, friends: () => [...(friends?.all.values() ?? [])], shots: () => shots.length, meetBoss: (k: number) => ((coming = k), (bossIn = 0.5)),
  time: (k: "boss" | "cookie" | "krampus", t: number) => (k === "boss" ? (bossIn = t) : k === "cookie" ? (cookieIn = t) : (impIn = t)),
  /** A friend without a room, to film playing together. */
  ally: (id: number) => { const f = new Friend(id, spare4, world.shine); f.seen = true; scene.add(f.mesh); return f; }, allyShot: friendShot, allyCut: (tool: number, side: number, x: number, y: number) => { const w = walls[side]; impact(TOOLS[tool].id, x, y, 0.3, Math.random()).forEach((cut) => w.tear(...cut)); },
  aura, beatBoss, team, gift, scene, camera, lobby, more: () => ({ boosts: { ...boosts }, boss: boss && { name: boss.is.name, life: +boss.life.toFixed(1), t: +boss.t.toFixed(1), at: bossMiddle().toArray(), away: boss.away }, bossIn, santaLevel, gifts, calm, rage, angry: angry(), gain, rain: rain.length, yaw, pitch, me: me.toArray(), line: shownLine }),
  give: (n: number) => (cash += n),
  set: (n: number) => (left = n),
  /** Where the middle of the side facing you is on screen. */
  target: () => { const d = me.clone().sub(present.position), a = Math.round(Math.atan2(d.x, d.z) / (Math.PI / 2)); return walls[(a + 4) % 4].mesh.getWorldPosition(V()).project(camera).toArray(); },
  stats: () => ({ phase, left: Math.ceil(left), cash: Math.floor(cash), tool: TOOLS[tool].id, owned, played: +played.toFixed(1), at: present.position.toArray().map((n) => +n.toFixed(1)), depth: walls.map((w) => w.depth), words }),
} });
