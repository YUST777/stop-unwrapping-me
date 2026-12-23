import * as THREE from "three";
import { CUP, TRIGGER, WRAP } from "./hand";
import { type At, BARK, BRIGHT, DARK, GREEN, SNOW, WOOD, aimed, band, barrel, bits, gripped, holding, make, once, pipe, plate, scaled, screw, sheet, solid, under } from "./tools";
import { ball, cone, join, part, seeded, soft, softDisc, tube, turned, woolly } from "./world";

/** The six later weapons, built after their sheet: side view, pointing left, 100 pixels are one unit. */
type On = ReturnType<typeof sheet>;
type Geo = THREE.BufferGeometry;
const RED = "#d3221c", QUARTER = Math.PI / 2, BRICKS = ["#b9432c", "#c85138", "#a83a26", "#c0482f"], ROPE = "#dcb77a", BLUE = "#4a97de";
const shining = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
const glass = () => new THREE.MeshStandardMaterial({ color: "#dff1ff", transparent: true, opacity: 0.17, roughness: 0.04, metalness: 0.1, depthWrite: false });
const named = <T extends THREE.Object3D>(name: string, o: T) => { o.name = name; return o; };
/** A soft light around something that glows. */
const halo = (color: string, size: number, at: At, opacity = 0.6) => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softDisc([[0, "#ffffff"], [0.3, "#ffffff80"], [1, "#ffffff00"]]), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.position.set(...at);
  s.scale.setScalar(size);
  return named("halo", s);
};
/** The pistol grip with its golden foot and the trigger. All four guns share it. */
const pistol = (on: On, x: number, y: number, k = 1) => {
  const at = (line: [number, number][]) => line.map(([a, b]): [number, number] => [x + a * k, y + b * k]);
  return {
    wood: join(plate(on, WOOD, 0.36 * k, at([[-34, -46], [-2, -52], [17, -20], [28, 28], [-22, 34], [-20, 2]]), 9, 0, 0.07), ...[-1, 1].flatMap((s) => [-6, 5].map((a) => part(soft(0.012, 0.5 * k, 0.018, 0.005, 1), "#6d3c22", on(x + a * k, y, s * 0.18 * k), 1, [-0.24, 0, 0])))),
    gold: [plate(on, BRIGHT, 0.46 * k, at([[-27, 27], [30, 19], [32, 41], [-26, 50]]), 5, 0, 0.05), part(new THREE.TorusGeometry(0.2 * k, 0.045 * k, 8, 26), BRIGHT, on(x - 52 * k, y - 22 * k), 1, [0, QUARTER, 0]), pipe(DARK, 0.04 * k, on(x - 48 * k, y - 44 * k), on(x - 46 * k, y - 28 * k), on(x - 54 * k, y - 16 * k))],
  };
};
/** Rivets around a ring. */
const rivets = (on: On, px: number, y: number, r: number, n = 12) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, p = on(px, y); return part(ball, "#ffd873", [Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]], 0.04); });
/** A golden line that goes up and down around a barrel. */
const zigzag = (on: On, y: number, r: number, from: number, to: number, n = 9) => { const c = new THREE.CatmullRomCurve3(Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * Math.PI * 2, p = on(i % 2 ? to : from, y); return new THREE.Vector3(Math.cos(a) * r, p[1] + Math.sin(a) * r, p[2]); }), true, "catmullrom", 0.25); return part(new THREE.TubeGeometry(c, n * 14, 0.035, 7, true), BRIGHT, [0, 0, 0], 1, [0, 0, 0], 0.2); };
const flakeOn = (at: At, r: number, side: number) => [0, 1, 2].map((i) => part(soft(0.03, r * 2, 0.05, 0.012, 1), SNOW, at, 1, [i * 1.047, 0, 0], 0)).concat(Array.from({ length: 6 }, (_, i) => part(soft(0.03, 0.04, r * 0.6, 0.01, 1), SNOW, [at[0] + side * 0.004, at[1] + Math.cos(i * 1.047) * r * 0.62, at[2] + Math.sin(i * 1.047) * r * 0.62], 1, [i * 1.047, 0, 0], 0)));
/** A fat five-pointed star with a ridge on every arm. It looks along z. */
const starShape = (r: number, color: string) => {
  const s = new THREE.Shape(), n = 5;
  for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, q = i % 2 ? r * 0.56 : r; s[i ? "lineTo" : "moveTo"](Math.sin(a) * q, Math.cos(a) * q); }
  return part(new THREE.ExtrudeGeometry(s, { depth: r * 0.2, bevelSize: r * 0.13, bevelOffset: -r * 0.08, bevelThickness: r * 0.16, bevelSegments: 4 }).translate(0, 0, -r * 0.1), color, [0, 0, 0], 1, [0, 0, 0], 0.25);
};
const glowing = (m: THREE.Mesh, color: string, power: number) => { const s = m.material as THREE.MeshStandardMaterial; s.emissive.set(color); s.emissiveIntensity = power; return m; };

const BAUBLES = ["#d6231f", "#1f8a4a", "#e9a92c", "#c9201c", "#f0c987", "#1b7a40"];
export function baubleGun() {
  const on = sheet(572, 255), k = 0.2, y = 185, g = pistol(on, 572, 255, 1), rand = seeded(7);
  const drum = named("drum", scaled(k, join(...Array.from({ length: 24 }, (_, i) => { const a = i * 2.4, r = 0.24 + rand() * 0.2, p = on(436 + ((i * 7) % 24) / 23 * 60, y), c = BAUBLES[i % 6], at: At = [Math.cos(a) * r, Math.sin(a) * r, p[2]]; return join(part(ball, c, at, 0.17 + rand() * 0.035, [0, 0, 0], 0.4), part(tube, "#f7d77a", [at[0] * 1.42, at[1] * 1.42, at[2]], [0.035, 0.05, 0.035], [0, 0, a - QUARTER])); })), 0.12));
  // It turns around its own axis.
  drum.position.y = on(0, y)[1] * k;
  const shiny = join(
    barrel(on, y, BRIGHT, [330, 0.4], [321, 0.46], [320, 0.52], [326, 0.56], [342, 0.55], [350, 0.47], [354, 0]), barrel(on, y, "#2a120c", [327, 0.41], [350, 0]), barrel(on, y, RED, [350, 0.46], [398, 0.5], [398, 0]), barrel(on, y, GREEN, [378, 0.475], [380, 0.5], [404, 0.53], [404, 0]), zigzag(on, y, 0.51, 368, 390),
    band(on, y, BRIGHT, 396, 424, 0.74, 4), ...rivets(on, 410, y, 0.735), band(on, y, "#8f2b20", 392, 398, 0.68), band(on, y, BRIGHT, 508, 532, 0.72, 4), ...rivets(on, 520, y, 0.715),
    ...Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + 0.5; return part(tube, "#cfd6e4", [Math.cos(a) * 0.64, on(0, y)[1] + Math.sin(a) * 0.64, on(466, y)[2]], [0.028, 0.9, 0.028], [QUARTER, 0, 0]); }), part(tube, "#cfd6e4", on(466, y), [0.05, 0.9, 0.05], [QUARTER, 0, 0]),
    barrel(on, y, GREEN, [528, 0], [528, 0.58], [545, 0.52], [562, 0.34], [566, 0]), zigzag(on, y, 0.5, 536, 556, 7), barrel(on, y, BRIGHT, [560, 0], [560, 0.2], [566, 0.22], [580, 0.18], [586, 0.1], [586, 0]), ...g.gold,
    ...[-1, 1].flatMap((s) => [starShape(0.13, "#ffd05e").rotateY(s * QUARTER).translate(...on(396, y, s * 0.5))]),
  );
  const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.92, 36, 1, true).rotateX(QUARTER).translate(...on(466, y)).scale(k, k, k), glass());
  return aimed(make(-0.1, 0.03, -0.24, drum, scaled(k, shiny, 0.24), scaled(k, g.wood, 0.6), shell, gripped(TRIGGER, on(570, 250).map((v) => v * k) as At, 0.042, 0.2), under(on(452, y).map((v) => v * k) as At, 0.15)), 0.2, 0.03);
}
/** Yellow and orange tongues that stand on a log. */
const flames = (s: number) => [["#ff7a18", 1, 0], ["#ffb02a", 0.72, 0.02], ["#ffe98a", 0.42, 0.035]].flatMap(([c, k, x]) => [[0, 0.5, 0], [-0.13, 0.36, 0.16], [0.14, 0.4, -0.15], [0.03, 0.27, 0.25]].map(([z, h, a]) => part(turned([0, 0], [0.5, 0.18], [0.55, 0.36], [0.3, 0.7], [0, 1]), c as string, [s * (0.44 + (x as number)), -0.24, z * 0.9], [0.05, h * (k as number) * 1.1, 0.27 * (k as number)], [a * 0.8, 0, 0], 0)));
export function fireplaceGun() {
  const on = sheet(868, 265), k = 0.185, y = 187, g = pistol(on, 868, 265), rand = seeded(3), arch = on(762, 214);
  const bricks: Geo[] = [], wall = (x0: number, x1: number, y0: number, y1: number, x: number, hole: boolean) => {
    for (let r = 0, py = y0 + 7; py < y1; py += 14.5, r++) for (let px = x0 + (r % 2 ? 0 : 12); px < x1 + 6; px += 25) {
      const a = Math.max(x0, px - 11.5), b = Math.min(x1, px + 11.5);
      if (b - a < 5 || (hole && Math.abs((a + b) / 2 - 762) < 40 + (b - a) / 2 - 8 && py > 178)) continue;
      const p = on((a + b) / 2, py, 0);
      for (const s of [-1, 1]) bricks.push(part(soft(0.07, 0.125, (b - a) / 100, 0.03, 2), BRICKS[Math.floor(rand() * 4)], [s * x, p[1], p[2]], 1, [0, 0, 0], 0.25));
    }
  };
  wall(682, 838, 162, 250, 0.46, true);
  wall(762, 818, 95, 134, 0.27, false);
  const stone = join(plate(on, "#8f3222", 0.9, [[682, 160], [838, 160], [836, 250], [676, 250]], 3), plate(on, "#8f3222", 0.52, [[761, 90], [819, 90], [819, 138], [761, 138]], 2), ...bricks,
    // Front and back of the chimney, its cap, and the stone arch around the fire.
    ...[-1, 1].flatMap((s) => [100, 114, 128].map((py, i) => part(soft(0.24, 0.125, 0.05, 0.02, 1), BRICKS[i], [(i % 2 ? 0.13 : -0.13), on(0, py)[1], on(790 + s * 29, 0)[2]]))), plate(on, "#c98d6a", 0.68, [[754, 78], [824, 78], [824, 96], [754, 96]], 4, 0, 0.05),
    ...[-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return part(soft(0.1, 0.13, 0.165, 0.035), i % 2 ? "#d9a27c" : "#c98d6a", [s * 0.48, arch[1] + Math.sin(a) * 0.45, arch[2] + Math.cos(a) * 0.42], 1, [a - QUARTER, 0, 0], 0.15); })), ...[-1, 1].flatMap((s) => [-1, 1].map((e) => part(soft(0.1, 0.3, 0.13, 0.03), "#c98d6a", [s * 0.48, arch[1] - 0.18, arch[2] + e * 0.42]))),
    ...[-1, 1].flatMap((s) => [part(ball, "#1c0c08", [s * 0.43, arch[1], arch[2]], [0.05, 0.36, 0.35]), part(soft(0.06, 0.34, 0.68, 0.02), "#1c0c08", [s * 0.44, arch[1] - 0.17, arch[2]]), ...[-0.14, 0.14].map((z) => part(tube, "#8b5130", [s * 0.5, arch[1] - 0.27, arch[2] + z], [0.05, 0.34, 0.05], [QUARTER, 0, 0]))]));
  const wood = join(plate(on, WOOD, 1.14, [[664, 135], [850, 135], [850, 160], [671, 160]], 5, 0, 0.05), ...[-1, 1].map((s) => part(soft(0.02, 0.02, 1.7, 0.006, 1), "#6d3c22", on(757, 148, s * 0.565))), g.wood);
  const shiny = join(barrel(on, y, BRIGHT, [640, 0.27], [630, 0.31], [627, 0.36], [631, 0.4], [646, 0.4], [655, 0.33], [657, 0]), barrel(on, y, "#2a120c", [635, 0.28], [655, 0]), barrel(on, y, "#c47a34", [654, 0], [654, 0.31], [690, 0.33], [690, 0]), band(on, y, BRIGHT, 676, 686, 0.36), plate(on, BRIGHT, 1.04, [[667, 248], [842, 246], [840, 262], [668, 264]], 4, 0, 0.04), ...[690, 815].flatMap((px) => screw(on, px, 255, 0.52, 0.045)), barrel(on, 182, "#7a4a28", [836, 0], [836, 0.14], [862, 0.14], [866, 0.1], [866, 0]), part(ball, BRIGHT, on(848, 204), 0.09), ...g.gold);
  // A stocking hangs on the mantel.
  const sock = join(...[-1, 1].flatMap((s) => [part(soft(0.09, 0.3, 0.19, 0.045), RED, on(816, 178, s * 0.56)), part(ball, RED, on(809, 193, s * 0.56), [0.05, 0.09, 0.15]), part(soft(0.12, 0.12, 0.26, 0.05), SNOW, on(818, 160, s * 0.57)), part(cone, "#2f8a3c", on(815, 178, s * 0.6), [0.02, 0.14, 0.06])]));
  const fire = named("flame", new THREE.Mesh(join(...flames(1), ...flames(-1)).scale(k, k, k), new THREE.MeshBasicMaterial({ vertexColors: true })));
  fire.position.set(0, arch[1] * k, arch[2] * k);
  const smoke = bits("smoke", 14, new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: "#cfc6de", transparent: true, opacity: 0.22, depthWrite: false }), on(790, 76).map((v) => v * k) as At);
  return aimed(make(-0.1, 0.02, -0.24, scaled(k, stone, 0.8), scaled(k, wood, 0.6), scaled(k, shiny, 0.24), scaled(k, sock, 0.9), fire, smoke, halo("#ff8a2a", 0.3, arch.map((v, i) => (i ? v * k : -0.09)) as At, 0.35), gripped(TRIGGER, on(866, 260).map((v) => v * k) as At, 0.042, 0.2), under(on(728, 262).map((v) => v * k) as At, 0.03)), 0.2, 0.03);
}
/** A round penguin with a red scarf, standing up and looking toward +z. */
const penguinShape = () => once("penguin", () => join(
  part(ball, "#232738", [0, 0, 0], [0.46, 0.52, 0.43], [0, 0, 0], 0.2), part(ball, "#fdfbf5", [0, -0.05, 0.12], [0.36, 0.43, 0.345], [0, 0, 0], 0.12), part(ball, "#232738", [0, 0.56, 0], [0.4, 0.37, 0.37], [0, 0, 0], 0.15),
  ...[-1, 1].flatMap((s) => [part(ball, "#fdfbf5", [s * 0.145, 0.55, 0.16], [0.18, 0.225, 0.22], [0, s * 0.3, 0], 0.08), part(ball, "#1a1420", [s * 0.145, 0.61, 0.352], [0.055, 0.075, 0.035], [0, s * 0.3, 0], 0), part(ball, "#ffffff", [s * 0.127, 0.635, 0.385], 0.02, [0, 0, 0], 0), part(ball, "#f3a6a0", [s * 0.255, 0.49, 0.29], [0.05, 0.035, 0.03], [0, s * 0.7, 0], 0),
    part(ball, "#232738", [s * 0.47, 0.02, 0.02], [0.07, 0.3, 0.15], [0.15, 0, s * 0.45]), part(ball, "#f29a26", [s * 0.17, -0.5, 0.14], [0.14, 0.055, 0.2])]),
  part(cone, "#f29a26", [0, 0.52, 0.42], [0.085, 0.17, 0.06], [QUARTER, 0, 0], 0.15),
  part(woolly(new THREE.TorusGeometry(0.33, 0.1, 12, 40), 0.012, 34), "#d3221c", [0, 0.27, 0.02], [1.04, 1, 0.9], [QUARTER, 0, 0], 0.15), part(soft(0.17, 0.36, 0.07, 0.03), "#c81c1c", [0.17, 0.08, 0.41], 1, [-0.12, 0, 0.12]), part(soft(0.18, 0.05, 0.08, 0.02), SNOW, [0.19, -0.08, 0.425], 1, [-0.12, 0, 0.12], 0),
));
export function penguinGun() {
  const on = sheet(1163, 275), k = 0.19, y = 190, g = pistol(on, 1163, 278, 0.82);
  const shiny = join(
    barrel(on, y, "#7fc0f2", [948, 0.52], [938, 0.6], [936, 0.68], [944, 0.76], [960, 0.77], [1000, 0.72], [1036, 0.68], [1036, 0]), barrel(on, y, "#14305c", [944, 0.56], [1020, 0.5], [1020, 0]), barrel(on, y, BLUE, [1034, 0], [1034, 0.66], [1110, 0.64], [1180, 0.55], [1190, 0.46], [1192, 0]),
    band(on, y, BRIGHT, 1034, 1058, 0.74, 4), ...rivets(on, 1046, y, 0.735), band(on, y, BRIGHT, 1098, 1124, 0.71, 4), ...rivets(on, 1111, y, 0.705), plate(on, BRIGHT, 0.4, [[1120, 226], [1184, 226], [1186, 240], [1122, 240]], 4), ...g.gold,
    ...[-1, 1].flatMap((s) => flakeOn(on(1080, y, s * 0.655), 0.16, s)),
  );
  // Ice hangs from the mouth, and snow lies on the end.
  const ice = join(part(woolly(new THREE.TorusGeometry(0.72, 0.085, 12, 60), 0.035, 9), "#eef8ff", on(944, y), 1, [0, 0, 0], 0.1), ...Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, p = on(958 + (i % 3) * 5, y); return part(cone, "#d8eeff", [Math.cos(a) * 0.765, p[1] + Math.sin(a) * 0.765, p[2]], [0.09, 0.3 + (i % 3) * 0.09, 0.05], [QUARTER, 0, 0], 0.1).translate(0, 0, 0.05); }),
    ...[[1168, 150, 0.1, 0.17], [1182, 168, -0.16, 0.15], [1150, 142, -0.06, 0.12]].map(([px, py, x, r]) => part(woolly(new THREE.SphereGeometry(1, 16, 12), 0.05, 6), "#f2f9ff", on(px, py, x), r, [0, 0, 0], 0.12)));
  const load = named("load", new THREE.Group()), bird = solid(penguinShape().clone().rotateX(0.35).scale(k * 1.22, k * 1.22, k * 1.22), 0.6);
  bird.position.y = -0.14 * k;
  load.add(bird);
  load.position.set(0, on(0, 193)[1] * k, on(960, 0)[2] * k);
  // He looks back at you over the edge.
  load.rotation.y = Math.PI + 1.0;
  return aimed(make(-0.1, 0.04, -0.2, scaled(k, shiny, 0.22), scaled(k, g.wood, 0.6), scaled(k, ice, 0.7), load, gripped(TRIGGER, on(1163, 274).map((v) => v * k) as At, 0.038, 0.2), under(on(1076, y).map((v) => v * k) as At, 0.145)), 0.2, 0.03);
}
export function starWand() {
  const k = 0.29, stripes = part(new THREE.CylinderGeometry(0.15, 0.15, 1.42, 32, 40), SNOW, [0, 0.05, 0], 1, [0, 0, 0], 0.05);
  // Four stripes along the handle, and then the whole handle is twisted.
  const p = stripes.getAttribute("position"), c = stripes.getAttribute("color"), n = stripes.getAttribute("normal"), red = new THREE.Color("#dd2a24");
  for (let i = 0; i < p.count; i += 3) {
    const a = Math.atan2(p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2), p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) + Math.PI;
    if (Math.floor((a / Math.PI) * 2) % 2) for (let j = 0; j < 3; j++) c.setXYZ(i + j, red.r, red.g, red.b);
  }
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) * 5.5, x = p.getX(i), z = p.getZ(i), u = n.getX(i), w = n.getZ(i), q = Math.cos(t), d = Math.sin(t);
    p.setXYZ(i, x * q - z * d, p.getY(i), x * d + z * q);
    n.setXYZ(i, u * q - w * d, n.getY(i), u * d + w * q);
  }
  const gold = join(part(ball, BRIGHT, [0, -0.8, 0], 0.25), part(new THREE.TorusGeometry(0.17, 0.05, 10, 30), BRIGHT, [0, -0.62, 0], 1, [QUARTER, 0, 0]), ...[0.72, 0.9].map((y) => part(new THREE.TorusGeometry(0.19, 0.06, 10, 32), BRIGHT, [0, y, 0], 1, [QUARTER, 0, 0])), part(tube, BRIGHT, [0, 0.81, 0], [0.2, 0.2, 0.2]), part(tube, "#dd2a24", [0, 1, 0], [0.12, 0.3, 0.12]));
  const head = glowing(scaled(k, starShape(0.66, "#ffc93a"), 0.25), "#ff9a10", 0.55);
  head.position.set(0, 1.52 * k, 0);
  named("bright", head);
  const orbit = named("orbit", new THREE.Mesh(join(...[0, 1, 2, 3, 4].map((i) => { const a = i * 1.257; return starShape(0.1 + (i % 2) * 0.045, "#ffe27a").rotateY(a).translate(Math.sin(a) * 0.92, Math.sin(i * 2.6) * 0.3, Math.cos(a) * 0.92); })).scale(k, k, k), new THREE.MeshBasicMaterial({ vertexColors: true })));
  orbit.position.copy(head.position);
  const wand = named("wand", new THREE.Group());
  wand.add(scaled(k, stripes, 0.22), scaled(k, gold, 0.22), head, orbit, halo("#ffb52e", 0.62, [0, 1.52 * k, 0], 0.5));
  wand.rotation.set(-0.5, 0.35, -0.12);
  return make(-0.08, 0.1, -0.18, wand, gripped(WRAP, [0, 0, 0], 0.05));
}
/** The moon as a crescent that looks along x. */
const crescent = (r: number) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0.62, Math.PI * 2 - 0.62, false);
  s.absarc(r * 0.42, 0, r * 0.72, Math.PI * 2 - 0.9, 0.9, true);
  return part(new THREE.ExtrudeGeometry(s, { depth: r * 0.1, bevelSize: r * 0.13, bevelOffset: -r * 0.1, bevelThickness: r * 0.15, bevelSegments: 5, curveSegments: 40 }).translate(0, 0, -r * 0.05), "#ffcf45", [0, 0, 0], 1, [0, 0, 0], 0.25);
};
export function moonLasso() {
  const on = sheet(900, 535), k = 0.2, y = 455, g = pistol(on, 900, 535);
  const wood = join(...[[752, 772], [846, 862]].map(([a, b]) => band(on, y, "#8b4d2b", a, b, 0.52, 4)), plate(on, "#84492a", 0.5, [[752, 492], [868, 492], [868, 520], [762, 520]], 6, 0, 0.06), g.wood);
  const drum = named("drum", scaled(k, join(...Array.from({ length: 9 }, (_, i) => part(new THREE.TorusGeometry(0.36, 0.05, 9, 34), i % 2 ? ROPE : "#cfa565", [0, 0, on(796 + i * 5.6, y)[2]], 1, [0, 0, 0], 0.15)), part(tube, "#c89c5c", [0, 0, on(818, y)[2]], [0.36, 0.55, 0.36], [QUARTER, 0, 0]), part(soft(0.09, 0.09, 0.5, 0.03), "#8b4d2b", [0.4, 0, on(818, y)[2]])), 0.85));
  drum.position.y = on(0, y)[1] * k;
  const shiny = join(band(on, y, BRIGHT, 770, 788, 0.58, 4), ...rivets(on, 779, y, 0.575, 10), band(on, y, BRIGHT, 860, 876, 0.55, 4), ...rivets(on, 868, y, 0.545, 10), barrel(on, y, BRIGHT, [876, 0], [876, 0.13], [888, 0.13], [892, 0.19], [908, 0.18], [912, 0.12], [912, 0]), barrel(on, y, BRIGHT, [735, 0.15], [733, 0.2], [740, 0.29], [750, 0.3], [756, 0.26], [756, 0]), barrel(on, y, BRIGHT, [722, 0], [722, 0.16], [735, 0.2], [735, 0]),
    ...screw(on, 762, 508, 0.27, 0.12), part(tube, BRIGHT, on(880, 480, 0.36), [0.04, 0.34, 0.04], [0, 0, QUARTER]), part(ball, "#dd2a24", on(880, 480, 0.56), 0.09), ...g.gold);
  const rope = scaled(k, join(...Array.from({ length: 3 }, (_, j) => pipe(j % 2 ? ROPE : "#cfa565", 0.058, ...Array.from({ length: 9 }, (_, i): At => { const a = i * 1.1 + j * 2.094, p = on(726 - i * 5, y + i * 0.8); return [Math.cos(a) * 0.055, p[1] + Math.sin(a) * 0.055, p[2]]; })))), 0.9);
  const moon = glowing(scaled(k, crescent(0.6), 0.35), "#ff9a10", 0.6);
  moon.rotation.y = QUARTER;
  const hook = named("moon", new THREE.Group());
  hook.add(moon, halo("#ffc24a", 0.44, [0, 0, 0], 0.5));
  hook.position.set(0, on(0, 460)[1] * k, on(676, 0)[2] * k);
  return aimed(make(-0.1, 0.04, -0.22, scaled(k, wood, 0.6), drum, scaled(k, shiny, 0.24), rope, hook, gripped(TRIGGER, on(898, 530).map((v) => v * k) as At, 0.042, 0.2), under(on(808, 512).map((v) => v * k) as At, 0.055)), 0.2, 0.03);
}
let spiral: THREE.Texture | undefined;
/** A galaxy with two arms, painted once from many small dots. */
const galaxyMap = () => {
  if (spiral) return spiral;
  const c = document.createElement("canvas"), g = c.getContext("2d")!, rand = seeded(11);
  c.width = c.height = 256;
  const mid = g.createRadialGradient(128, 128, 0, 128, 128, 120);
  for (const [at, color] of [[0, "#fff4ffff"], [0.12, "#ffb8f0dd"], [0.35, "#9a4dff66"], [1, "#4a1fb000"]] as const) mid.addColorStop(at, color);
  g.fillStyle = mid; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 2600; i++) {
    const t = rand(), a = t * 7.5 + (i % 2) * Math.PI + (rand() - 0.5) * 0.55, r = 8 + t * 108, s = 0.6 + rand() * 2.4 * (1 - t);
    g.fillStyle = ["#ffffff", "#e7a4ff", "#a071ff", "#6fa8ff"][i % 4] + (rand() < 0.3 ? "cc" : "55");
    g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s, 0, 7); g.fill();
  }
  spiral = new THREE.CanvasTexture(c);
  spiral.colorSpace = THREE.SRGBColorSpace;
  return spiral;
};
const galaxy = (r: number) => named("galaxy", new THREE.Mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshBasicMaterial({ map: galaxyMap(), transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
export function snowGlobe() {
  const k = 0.155, wood = join(part(turned([0, 0], [0.86, 0], [0.92, 0.08], [0.9, 0.2], [0.78, 0.26], [0, 0.26]), "#9a4a2c"), part(turned([0, 0.36], [0.72, 0.36], [0.64, 0.5], [0.61, 0.66], [0, 0.66]), "#6b3422"));
  const at = (a: number, y: number, r: number): At => [Math.sin(a) * r, y, Math.cos(a) * r];
  const gold = join(part(turned([0, 0.24], [0.8, 0.24], [0.83, 0.31], [0.78, 0.37], [0, 0.38]), BRIGHT), part(turned([0, 0.64], [0.64, 0.64], [0.7, 0.71], [0.64, 0.78], [0.5, 0.9], [0, 0.92]), BRIGHT), ...Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2, p = at(a, 0.51, 0.69); return i % 2 ? join(part(ball, "#ffd873", p, [0.05, 0.12, 0.035], [0, a, 0]), part(ball, "#ffd873", p, [0.12, 0.05, 0.035], [0, a, 0])) : part(new THREE.OctahedronGeometry(1), BRIGHT, p, [0.125, 0.17, 0.05], [0, a, 0]); }));
  const gems = glowing(scaled(k, join(...[0, 1, 2, 3].map((i) => { const a = i * QUARTER; return part(new THREE.OctahedronGeometry(1), "#9fb4ff", at(a, 0.51, 0.715), [0.085, 0.125, 0.06], [0, a, 0], 0.3); })), 0.1), "#5a5cff", 0.5);
  const inside = new THREE.Group(), night = new THREE.Mesh(new THREE.SphereGeometry(0.87 * k, 36, 24), new THREE.MeshBasicMaterial({ color: "#2a1468", side: THREE.BackSide })), rand = seeded(5);
  const dots = new THREE.Mesh(join(...Array.from({ length: 26 }, () => { const a = rand() * 6.28, b = rand() * 2 - 1, r = 0.35 + rand() * 0.45; return part(new THREE.OctahedronGeometry(1), "#ffe9a8", [Math.cos(a) * r, b * r, Math.sin(a) * r], 0.012 + rand() * 0.016, [0, 0, 0], 0); })).scale(k, k, k), new THREE.MeshBasicMaterial({ vertexColors: true })), swirl = galaxy(0.78 * k);
  swirl.rotation.set(-0.95, 0.25, 0);
  inside.add(night, dots, swirl);
  inside.position.y = 1.62 * k;
  const pane = new THREE.Mesh(new THREE.SphereGeometry(0.91 * k, 36, 24), glass()), glint = new THREE.Mesh(new THREE.SphereGeometry(0.93 * k, 12, 8, 3.6, 0.7, 0.5, 0.28), shining("#ffffff", 0.55));
  pane.position.y = glint.position.y = 1.62 * k;
  return make(-0.07, -0.02, -0.2, scaled(k, wood, 0.45), scaled(k, gold, 0.22), gems, inside, pane, glint, holding(CUP, [0, 0.04, 0.02], 0.125, [0.3, -0.25, 1], [0.5, -1, 0], [0.42, -0.5, 1]));
}

// ---------------------------------------------------------------- the things that fly
const thing = (...o: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...o); return g; };
let turnBauble = 0;
export const flyingBauble = () => { const c = BAUBLES[turnBauble++ % 6]; return thing(solid(join(part(ball, c, [0, 0, 0], 0.42, [0, 0, 0], 0.4), part(new THREE.TorusGeometry(0.42, 0.035, 8, 40), "#ffe9b0", [0, 0, 0], 1, [QUARTER, 0, 0]), part(tube, BRIGHT, [0, 0.45, 0], [0.11, 0.13, 0.11]), part(new THREE.TorusGeometry(0.07, 0.02, 8, 18), BRIGHT, [0, 0.56, 0])), 0.12)); };
export const fireball = () => {
  const core = new THREE.Mesh(ball, shining("#fff0a0")), flame = new THREE.Mesh(ball, shining("#ff8a1e", 0.6));
  core.scale.setScalar(0.17);
  flame.scale.set(0.26, 0.26, 0.36);
  return thing(core, flame, halo("#ff6a10", 1.5, [0, 0, 0], 0.8));
};
/** He slides on his belly, beak first, toward +z. */
export const flyingPenguin = () => { const m = solid(penguinShape(), 0.6); m.rotation.x = QUARTER - 0.25; m.position.y = 0.5; return thing(m); };
export const fallingStar = () => { const m = glowing(solid(starShape(0.9, "#ffc93a"), 0.25), "#ffae20", 0.9); return thing(m, halo("#ffb52e", 5, [0, 0, 0], 0.7)); };
export const fallingMoon = () => { const rand = seeded(4), m = glowing(solid(join(part(new THREE.SphereGeometry(1.9, 36, 26), "#ffe6a6", [0, 0, 0], 1, [0, 0, 0], 0.2), ...Array.from({ length: 13 }, () => { const a = rand() * 6.28, b = rand() * 2 - 1, q = Math.sqrt(1 - b * b), n = new THREE.Vector3(Math.cos(a) * q, b, Math.sin(a) * q), r = 0.2 + rand() * 0.35; return part(new THREE.SphereGeometry(1, 16, 8), "#d9b768", [0, 0, 0], [r, r, 0.06], [0, 0, 0], 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).translate(...n.multiplyScalar(1.87).toArray()); })), 0.9), "#ffb52e", 0.4); return thing(m, halo("#ffd884", 9, [0, 0, 0], 0.45)); };
/** A small black hole with its bright disc. */
export const blackHole = () => { const hole = new THREE.Mesh(new THREE.SphereGeometry(0.85, 28, 20), shining("#0a0216")), a = galaxy(2.6), b = galaxy(2.6); a.rotation.x = -1.15; b.rotation.x = -1.35; b.scale.setScalar(0.75); return thing(hole, a, b, halo("#8a4dff", 7, [0, 0, 0], 0.5)); };
