import * as THREE from "three";
import { elf } from "./helpers";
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
  s.position.y = 1.78;
  s.scale.set(0.72, 0.225, 1);
  return s;
}
/** Another player: an elf as tall as you, with a name above the hat. */
export class Friend {
  mesh: THREE.Group;
  to = { x: 0, z: 0, yaw: 0, hold: false };
  /** False until the first message says where they stand. */
  seen = false;
  private stride = 0;
  constructor(public id: number) {
    this.mesh = elf(id);
    this.mesh.add(nameTag(id));
    this.mesh.scale.setScalar(1.25);
    this.mesh.visible = false;
  }
  /** `home` is the present: everybody stands at the same place next to it, wherever it jumped. */
  step(dt: number, clock: number, home: THREE.Vector3) {
    const m = this.mesh, x = home.x + this.to.x, z = home.z + this.to.z, far = Math.hypot(x - m.position.x, z - m.position.z), k = !m.visible || far > 14 ? 1 : 1 - Math.exp(-dt * 9);
    m.visible = this.seen;
    m.position.set(m.position.x + (x - m.position.x) * k, 0, m.position.z + (z - m.position.z) * k);
    m.rotation.y += Math.atan2(Math.sin(this.to.yaw - m.rotation.y), Math.cos(this.to.yaw - m.rotation.y)) * k;
    this.stride += (Math.min(1, far * 1.6) - this.stride) * Math.min(1, dt * 10);
    const [body, ...legs] = m.children, [head, ...arms] = body.children, s = Math.sin(clock * 13) * this.stride, pull = Math.sin(clock * 11 + this.id);
    arms.slice(0, 2).forEach((a, i) => { const side = i ? 1 : -1; a.rotation.set(this.to.hold ? 1.9 + pull * side * 0.6 : side * s * 0.9, 0, side * 0.2); a.children[0].rotation.x = this.to.hold ? 0.6 : 0.4 + this.stride; });
    legs.slice(0, 2).forEach((l, i) => { const side = i ? 1 : -1; l.rotation.x = -side * s; l.children[0].rotation.x = -this.stride * (0.3 + Math.max(0, side * Math.cos(clock * 13))); });
    body.rotation.set(-0.12 * this.stride, this.to.hold ? pull * 0.15 : 0, 0);
    head.rotation.set(this.to.hold ? 0.3 : 0.08, 0, Math.sin(clock * 1.7 + this.id) * 0.05);
  }
}
