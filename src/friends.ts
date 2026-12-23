import * as THREE from "three";
import { hero } from "./hero";
import { bolt } from "./parts";
import { NAMES } from "./room";

const COLORS = ["#e0483c", "#3f9e57", "#3d7fd6", "#e0a020"];
function nameTag(id: number) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = 256; c.height = 80;
  g.fillStyle = COLORS[id]; g.beginPath(); g.roundRect(8, 8, 240, 64, 32); g.fill();
  g.fillStyle = "#fff"; g.font = "600 42px Fredoka, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(NAMES[id], 128, 43);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false }));
  s.position.y = 1.64;
  s.scale.set(0.72, 0.225, 1);
  return s;
}
/** Copies of the held tools without the hands, for the hands of your friends. */
export const spares = (models: THREE.Group[]) => models.map((m) => {
  const c = m.clone(), gone: THREE.Object3D[] = [];
  c.traverse((o) => { if (o.name === "hand" || o.name === "arm" || o.name === "smoke" || o.name === "spark") gone.push(o); });
  gone.forEach((o) => o.removeFromParent());
  return c;
});
/** Another player, as tall as you, with a name above the hat. */
export class Friend {
  mesh: THREE.Group;
  to = { x: 0, z: 0, yaw: 0, hold: false, tool: 0, lv: 0 };
  owned = 1;
  /** When the last message came. */
  heard = performance.now();
  /** 1 right after a shot, then it fades. */
  kick = 0;
  private tools: THREE.Group[];
  private parts: ReturnType<typeof bolt>;
  private shown = "";
  private held = new THREE.Group();
  /** False until the first message says where they stand. */
  seen = false;
  private stride = 0;
  constructor(public id: number, spare: THREE.Group[], shine: THREE.Texture) {
    this.tools = spare.map((m) => m.clone());
    this.parts = bolt(this.tools, shine);
    this.mesh = hero(id);
    this.mesh.add(nameTag(id));
    this.mesh.scale.setScalar(1.25);
    this.mesh.visible = false;
    this.mesh.children[0].add(this.held);
  }
  /** Where the things they throw start. */
  muzzle() { return this.mesh.localToWorld(new THREE.Vector3(0.12, 1.02, -0.85)); }
  /** Puts the tool with all its upgrades in their hands. */
  private carry() {
    const { tool, lv } = this.to, key = `${tool} ${lv}`;
    if (key === this.shown || !this.tools[tool]) return;
    this.shown = key;
    this.held.clear();
    if (!tool) return;
    const m = this.tools[tool], [x, y, z] = m.userData.at as number[];
    this.parts(tool, lv);
    const k = (m.scale.x *= 1.2);
    m.position.set(0.17 - x * k, 0.2 - y * k, -0.3 - z * k);
    this.held.add(m);
  }
  /** `home` is the present: everybody stands at the same place next to it, wherever it jumped. */
  step(dt: number, clock: number, home: THREE.Vector3) {
    const m = this.mesh, x = home.x + this.to.x, z = home.z + this.to.z, far = Math.hypot(x - m.position.x, z - m.position.z), k = !m.visible || far > 14 ? 1 : 1 - Math.exp(-dt * 9);
    m.visible = this.seen;
    m.position.set(m.position.x + (x - m.position.x) * k, 0, m.position.z + (z - m.position.z) * k);
    m.rotation.y += Math.atan2(Math.sin(this.to.yaw - m.rotation.y), Math.cos(this.to.yaw - m.rotation.y)) * k;
    this.stride += (Math.min(1, far * 1.6) - this.stride) * Math.min(1, dt * 10);
    this.carry();
    this.kick = Math.max(0, this.kick - dt * 6);
    const armed = this.to.tool > 0, buzz = armed && this.to.hold ? Math.sin(clock * 60) * 0.006 : 0;
    this.held.position.set(buzz, Math.sin(clock * 2.2 + this.id) * 0.006 - buzz, this.kick * 0.09);
    this.held.rotation.x = this.kick * 0.22;
    const [body, ...legs] = m.children, [head, ...arms] = body.children, s = Math.sin(clock * 13) * this.stride, pull = Math.sin(clock * 11 + this.id);
    arms.slice(0, 2).forEach((a, i) => { const side = i ? 1 : -1; a.rotation.set(this.to.hold ? 1.9 + pull * side * 0.6 : side * s * 0.9, 0, side * 0.2); a.children[0].rotation.x = this.to.hold ? 0.6 : 0.4 + this.stride; if (armed) { a.rotation.set(0.62 + this.kick * 0.2, 0, side * -0.12 + (i ? 0 : -0.42)); a.children[0].rotation.x = 0.95; } });
    legs.slice(0, 2).forEach((l, i) => { const side = i ? 1 : -1; l.rotation.x = -side * s; l.children[0].rotation.x = -this.stride * (0.3 + Math.max(0, side * Math.cos(clock * 13))); });
    body.rotation.set(-0.12 * this.stride, this.to.hold ? pull * 0.15 : 0, 0);
    head.rotation.set(this.to.hold ? 0.3 : 0.08, 0, Math.sin(clock * 1.7 + this.id) * 0.05);
  }
}
