import * as THREE from "three";
import { FIST, PINCH, type Pose, RELAXED, handShape } from "./hand";
import { ball, cone, join, painted, part, ring, soft, tube } from "./world";

const RED = "#c4281f", GOLD = "#e9ae3d", CREAM = "#fff1dc", STEEL = "#cfd6e4", DARK = "#2d2833", FUR = "#8a5230";
const solid = (g: THREE.BufferGeometry, rough = 0.6) => new THREE.Mesh(g, painted(rough));
const shapes = new Map<Pose, THREE.BufferGeometry>();
const glove = (pose: Pose) => { if (!shapes.has(pose)) shapes.set(pose, handShape(pose)); return solid(shapes.get(pose)!, 0.85); };
/** A soft roll of white fur. */
const fur = () => {
  const g = new THREE.TorusGeometry(0.05, 0.021, 14, 40), p = g.getAttribute("position"), v = new THREE.Vector3(), n = g.getAttribute("normal");
  for (let i = 0; i < p.count; i++) { const k = 0.0028 * Math.sin(p.getX(i) * 190 + p.getZ(i) * 80) * Math.cos(p.getY(i) * 170 + p.getZ(i) * 120); v.fromBufferAttribute(p, i).addScaledVector(new THREE.Vector3().fromBufferAttribute(n, i), k); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
};
/** One right hand in a white glove and a red sleeve. It can hold several poses, and the first one shows. */
function hand(x: number, y: number, z: number, ...poses: Pose[]) {
  const g = new THREE.Group(), arm = new THREE.Group();
  poses.forEach((pose, i) => { const m = glove(pose); m.name = "pose"; m.visible = !i; g.add(m); });
  arm.name = "arm";
  arm.add(solid(join(part(fur(), "#fff8ee", [0, 0, 0.012], 1, [0, 0, 0], 0.2), part(new THREE.CylinderGeometry(0.047, 0.06, 0.62, 26), RED, [0, 0, 0.32], 1, [Math.PI / 2, 0, 0], 0.12)), 0.92));
  arm.position.set(0, 0, 0.118);
  arm.rotation.set(0.42, 0.22, 0);
  g.add(arm);
  g.position.set(x, y, z);
  g.scale.setScalar(1.75);
  return g;
}
const antlers = (s: number) => [part(tube, "#c99a63", [s * 0.13, 0.42, 0], [0.025, 0.36, 0.025], [0, 0, -s * 0.5]), part(tube, "#c99a63", [s * 0.27, 0.6, 0], [0.02, 0.26, 0.02], [0, 0, s * 0.25]), part(tube, "#c99a63", [s * 0.3, 0.48, 0], [0.018, 0.2, 0.018], [0, 0, -s * 1.1])];
export function reindeer() {
  const g = new THREE.Group();
  g.add(solid(join(
    part(ball, FUR, [0, 0.95, -0.1], [0.36, 0.36, 0.62]), part(ball, "#c89a6c", [0, 0.82, -0.08], [0.29, 0.28, 0.5]), part(tube, FUR, [0, 1.3, 0.42], [0.15, 0.6, 0.15], [0.55, 0, 0]),
    part(ball, FUR, [0, 1.62, 0.66], [0.24, 0.23, 0.3]), part(ball, "#d9b083", [0, 1.55, 0.88], [0.16, 0.14, 0.17]), part(ball, "#ff3b30", [0, 1.62, 1.05], 0.09, [0, 0, 0], 0.1),
    ...[-1, 1].flatMap((s) => [part(ball, "#1d1620", [s * 0.13, 1.71, 0.86], 0.035), part(ball, FUR, [s * 0.27, 1.76, 0.55], [0.13, 0.06, 0.06], [0, 0, s * 0.4]), ...antlers(s).map((a) => a.translate(0, 1.36, 0.55))]),
    part(ring, RED, [0, 1.17, 0.35], [0.19, 0.19, 0.2], [1.1, 0, 0]), part(ball, GOLD, [0, 1.0, 0.52], 0.07), part(ball, CREAM, [0, 1.12, -0.7], 0.12),
  )));
  // Four legs that gallop.
  for (const [x, z] of [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.45], [0.2, -0.45]]) {
    const leg = solid(join(part(tube, FUR, [0, -0.35, 0], [0.065, 0.72, 0.065]), part(tube, DARK, [0, -0.7, 0], [0.075, 0.12, 0.075])));
    leg.position.set(x, 0.78, z);
    leg.name = "leg";
    g.add(leg);
  }
  return g;
}
export const firework = () => {
  const g = new THREE.Group();
  g.add(solid(join(part(tube, RED, [0, 0, 0], [0.12, 0.5, 0.12]), part(cone, GOLD, [0, 0.36, 0], [0.17, 0.24, 0.17]), ...[-0.12, 0.08].map((y) => part(tube, CREAM, [0, y, 0], [0.125, 0.07, 0.125])), part(tube, "#c89a5c", [0.13, -0.3, 0], [0.018, 0.8, 0.018])).rotateX(Math.PI / 2)));
  return g;
};
export function sleigh() {
  const g = new THREE.Group();
  g.add(solid(join(
    part(soft(1.5, 0.6, 2.3, 0.25), RED, [0, 0.75, 0]), part(soft(1.56, 0.12, 2.36, 0.06), GOLD, [0, 1.05, 0]), part(soft(1.4, 0.9, 0.3, 0.14), RED, [0, 1.25, -1]), part(ball, RED, [0, 0.95, 1.2], [0.7, 0.45, 0.4]),
    ...[-1, 1].flatMap((s) => [part(soft(0.1, 0.1, 2.9, 0.05), GOLD, [s * 0.6, 0.2, 0.1]), part(ring, GOLD, [s * 0.6, 0.42, 1.55], [0.22, 0.22, 0.25], [0, Math.PI / 2, 0]), ...[-0.7, 0.6].map((z) => part(tube, GOLD, [s * 0.6, 0.35, z], [0.04, 0.4, 0.04]))]),
    part(ball, "#8a5a34", [0, 1.45, -0.55], [0.6, 0.55, 0.5]), part(ball, "#2f8a57", [0.35, 1.75, -0.6], 0.2), part(ball, GOLD, [-0.3, 1.8, -0.5], 0.17),
    part(ball, RED, [0, 1.45, 0.3], [0.48, 0.5, 0.42]), part(ring, CREAM, [0, 1.3, 0.3], [0.42, 0.38, 0.4], [Math.PI / 2, 0, 0]), part(ball, "#f2b78f", [0, 2.05, 0.35], 0.27), part(ball, "#fffaf2", [0, 1.9, 0.5], [0.27, 0.27, 0.18]), part(ball, "#f0957a", [0, 2.06, 0.62], 0.06),
    part(cone, RED, [0, 2.4, 0.28], [0.25, 0.55, 0.25], [-0.3, 0, 0]), part(ring, "#fffaf2", [0, 2.19, 0.34], [0.23, 0.23, 0.26], [Math.PI / 2, 0, 0]), part(ball, "#fffaf2", [0, 2.64, 0.18], 0.09), ...[-1, 1].map((s) => part(ball, "#1d1620", [s * 0.1, 2.12, 0.59], 0.03)),
  )));
  for (const s of [-0.55, 0.55]) { const d = reindeer(); d.position.set(s, 0.1, 2.9); d.scale.setScalar(0.85); g.add(d); }
  return g;
}
/** What you hold. Moving parts are named so the game can animate them. */
export function heldTools() {
  const make = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); return g; };
  const blade = (s: number) => { const b = solid(join(part(soft(0.045, 0.02, 0.5, 0.01), STEEL, [0, 0, -0.33]), part(cone, STEEL, [0, 0, -0.63], [0.023, 0.12, 0.01], [-Math.PI / 2, 0, 0]), part(ring, RED, [s * 0.055, 0, 0.05], [0.055, 0.075, 0.06], [Math.PI / 2, 0, 0]), part(ball, GOLD, [0, 0.02, -0.08], 0.022)), 0.3); b.name = "blade"; return b; };
  const bar = solid(join(part(soft(0.03, 0.14, 0.8, 0.015), STEEL, [0, 0, -0.5]), part(soft(0.045, 0.025, 0.82, 0.01), DARK, [0, 0.075, -0.5]), part(soft(0.045, 0.025, 0.82, 0.01), DARK, [0, -0.075, -0.5]), ...Array.from({ length: 11 }, (_, i) => part(cone, "#f0f3fa", [0, i % 2 ? 0.1 : -0.1, -0.14 - i * 0.07], [0.016, 0.035, 0.016], [i % 2 ? 0 : Math.PI, 0, 0]))), 0.35);
  bar.name = "bar";
  const all = [
    make(hand(0, 0, 0, RELAXED, PINCH)),
    make(blade(-1), blade(1), hand(0, -0.025, 0.16, FIST)),
    make(bar, solid(join(part(soft(0.22, 0.22, 0.36, 0.06), "#ef7a1f", [0, 0, 0.05]), part(soft(0.23, 0.07, 0.2, 0.03), DARK, [0, -0.03, 0.03]), part(tube, DARK, [0, 0.17, -0.05], [0.02, 0.26, 0.02], [0, 0, Math.PI / 2]), part(ball, GOLD, [0.12, 0.05, 0.1], 0.03))), hand(0, 0.17, 0.13, FIST)),
    make(solid(join(part(cone, "#ef7f2a", [0, 0.08, -0.26], [0.07, 0.42, 0.07], [-Math.PI / 2, 0, 0]), ...[-0.4, 0, 0.4].map((a) => part(cone, "#3fa35d", [a * 0.08, 0.1, 0.02], [0.025, 0.2, 0.025], [Math.PI / 2 - 0.4, 0, a])))), hand(0.01, 0.13, 0.06, FIST)),
    make(solid(join(part(new THREE.CylinderGeometry(0.13, 0.11, 0.8, 20, 1, true), "#2f7a52", [0, 0.06, -0.3], 1, [Math.PI / 2, 0, 0], 0.1), ...[-0.68, -0.4, 0.06].map((z) => part(ring, GOLD, [0, 0.06, z], [0.115, 0.115, 0.08])), part(tube, "#120c12", [0, 0.06, -0.62], [0.115, 0.02, 0.115], [Math.PI / 2, 0, 0]), part(tube, "#7c3a26", [0, -0.12, -0.1], [0.03, 0.16, 0.03]))), hand(0.01, -0.1, 0, FIST)),
    make(solid(join(part(new THREE.SphereGeometry(1, 22, 12, 0, 6.283, 0, 1.7), GOLD, [0, 0.12, -0.22], [0.15, 0.17, 0.15]), part(ring, GOLD, [0, 0.1, -0.22], [0.14, 0.14, 0.09], [Math.PI / 2, 0, 0]), part(ball, "#7c4a1f", [0, 0.07, -0.22], 0.045), part(tube, "#7c3a26", [0, 0.36, -0.2], [0.025, 0.2, 0.025]), part(ring, RED, [0, 0.28, -0.21], [0.05, 0.05, 0.08], [Math.PI / 2, 0, 0])), 0.35), hand(0, 0.42, -0.1, FIST)),
  ];
  // The bell is held from above, so it sits lower than the rest.
  all[5].children.forEach((c) => { c.position.y -= 0.24; });
  return all;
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
    t.traverse((o) => { if (o.name === "arm") hidden.push(o); });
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
