import * as THREE from "three";
import { HELPERS } from "./rules";
import type { Boss } from "./monsters";
import type { Mood } from "./gift";
import { portraits } from "./helpers";

/** Where everybody stands for the picture: x, height, z, size and turn. The present is 12 wide and stands in the middle. */
const SPOTS: Record<string, [number, number, number, number, number]> = {
  elf: [-4.9, 0, 9.8, 2.3, 0.2], snowman: [-8.4, 0, 7.6, 1.7, 0.4], bear: [8.6, 0, 7.4, 1.6, -0.4], kitten: [-2, 0, 11.2, 1.15, 0.15], gnome: [1.4, 0, 9.8, 1.6, -0.1], robot: [5, 0, 10, 2, -0.3],
  dragon: [8.2, 7.6, 5, 2, -0.5], fairy: [-7.6, 6, 7, 1.9, 0.4], ghost: [-9.4, 9.4, 2, 2, 0.4], owl: [3.4, 11.4, 2.4, 1.8, -0.2], yeti: [11.8, 0, 3, 2, -0.5],
};
/** What the present says when you go near a button. */
const PLEAS: Record<string, [Mood, string[]]> = {
  play: ["ouch", ["Not that one!", "Please. Anything else."]], howto: ["talk", ["Step one: don't."]], together: ["ouch", ["You brought FRIENDS?"]], fresh: ["happy", ["Yes! All my paper back!"]], gear: ["talk", ["Is there a setting for \"leave me alone\"?"]],
  "": ["happy", ["Oh, hi! Lovely night.", "You could just go home.", "I'm mostly paper. Really.", "They all said \"just one layer\"."]],
};
/** The group picture behind the menu. It is gone once you play. */
export class Lobby {
  group = new THREE.Group();
  mood: Mood = "happy";
  private hops: { o: THREE.Object3D; y: number; i: number; x: number }[] = [];
  private near = ""; private turn = 0; private nextIn = 0; private bubble = document.querySelector<HTMLElement>("#plea")!;
  private spot = new THREE.Vector3();
  constructor(scene: THREE.Scene) {
    scene.add(this.group);
    for (const b of document.querySelectorAll<HTMLElement>("#menu button, #gear")) {
      const id = b.id || "together";
      for (const n of ["pointerenter", "focus"]) b.addEventListener(n, () => this.plead(id));
      b.addEventListener("pointerleave", () => this.plead(""));
    }
  }
  private plead(id: string) { if (id !== this.near) (this.near = id, this.nextIn = 0); }
  fill(bosses: Boss[]) {
    const all = portraits(), names = [...HELPERS.map((h) => h.id as string), "kitten"];
    all.forEach((o, i) => {
      const at = SPOTS[names[i]];
      if (!at) return;
      const g = new THREE.Group();
      g.add(o);
      g.position.set(at[0], at[1], at[2]);
      g.scale.setScalar(at[3]);
      g.rotation.y = at[4];
      g.traverse((m) => { m.castShadow = true; });
      this.group.add(g);
      this.hops.push({ o: g, y: at[1], i, x: at[0] });
    });
    this.bosses = bosses.map((b, i) => ({ b, was: b.mesh.scale.clone(), x: i ? 12.5 : -12 }));
  }
  private bosses: { b: Boss; was: THREE.Vector3; x: number }[] = [];
  step(dt: number, clock: number, s: number, camera: THREE.PerspectiveCamera, tag: THREE.Object3D) {
    const tall = camera.aspect < 0.8, k = s / 12, far = (tall ? 26 : 20.5) * k, a = 0.09 + Math.sin(clock * 0.22) * (tall ? 0.04 : 0.09), w = innerWidth, h = innerHeight;
    camera.position.set(Math.sin(a) * far, (3.4 + Math.sin(clock * 0.31) * 0.25) * k, Math.cos(a) * far);
    camera.lookAt(0, (tall ? 4.8 : 5.4) * k, 0);
    // The picture moves to the free side of the screen, away from the buttons.
    camera.setViewOffset(w, h, tall ? 0 : -w * 0.17, tall ? h * 0.015 : 0, w, h);
    this.group.scale.setScalar(k);
    for (const { o, y, i, x } of this.hops) {
      o.position.x = x * (tall ? 0.72 : 1);
      o.position.y = y + (y ? Math.sin(clock * 1.7 + i) * 0.3 : Math.max(0, Math.sin(clock * 2.1 + i * 1.9) - 0.55) * 1.1);
    }
    for (const { b, was, x } of this.bosses) {
      b.mesh.visible = true;
      b.mesh.position.set(x * k * (tall ? 0.7 : 1), 0, -3.5 * k);
      b.mesh.rotation.y = x > 0 ? -0.4 : 0.4;
      b.move(clock, "walk", 1);
      b.mesh.scale.copy(was).multiplyScalar(2.1 * k);
    }
    if ((this.nextIn -= dt) < 0) {
      const [mood, lines] = PLEAS[this.near];
      this.mood = mood;
      this.nextIn = 6;
      this.bubble.textContent = lines[this.turn++ % lines.length];
      this.bubble.animate([{ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }], { duration: 220, easing: "cubic-bezier(.2,1.6,.4,1)" });
    }
    camera.updateMatrixWorld();
    const p = tag.getWorldPosition(this.spot).project(camera), face = (tag.getWorldScale(new THREE.Vector3()).x * 0.24 * h) / (far - 6 * k) / 0.7, bw = this.bubble.offsetWidth;
    this.bubble.style.transform = `translate(${Math.min(w - bw - 10, (p.x * 0.5 + 0.5) * w + face * 0.62)}px, ${(0.5 - p.y * 0.5) * h - face * 0.1}px)`;
  }
  leave(camera: THREE.PerspectiveCamera) {
    this.group.removeFromParent();
    this.bosses.forEach(({ b, was }) => { b.mesh.visible = false; b.mesh.scale.copy(was); });
    this.bubble.remove();
    camera.clearViewOffset();
  }
}
