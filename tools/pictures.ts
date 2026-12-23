/** Draws every small picture of the shop and every big one of the intro. Only `bun tools/bake.ts` opens this page (pictures.html). */
import * as THREE from "three";
import { goldenCookie, heldTools, sittingSanta, thumbnails } from "../src/tools";
import { portraits } from "../src/helpers";
import { krampus } from "../src/creatures";
import { stalls } from "../src/stalls";
import { STANDS } from "../src/shop";
import { HELPERS, TOOLS, WALL } from "../src/rules";
import { Gift, type Mood } from "../src/gift";
import { monsters } from "../src/monsters";
import { hero } from "../src/hero";
import { buildWorld } from "../src/world";

const names = [...TOOLS.map((t) => t.id), ...HELPERS.map((h) => h.id), "kitten", "cookie", "red", "krampus", "santa", ...STANDS.map((s) => s.id)];
const models = [...heldTools(), ...portraits(), goldenCookie(), goldenCookie(true), krampus(), sittingSanta(), ...stalls()] as THREE.Group[];
// On a small picture one of a swarm is easier to see than all of them.
models.forEach((m) => m.traverse((o) => { if (o instanceof THREE.InstancedMesh) (o.count = 1, o.boundingBox = null, o.boundingSphere = null); }));
const small = thumbnails(models);

const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 200);
r.setSize(640, 640, false);
r.toneMapping = THREE.NeutralToneMapping;
const { shine } = buildWorld(new THREE.Scene(), r);
/** One model from the front with a warm lamp and a cold light from behind. */
function big(o: THREE.Object3D, turn: number, up: number, zoom = 1) {
  const scene = new THREE.Scene(), key = new THREE.DirectionalLight("#ffe2b8", 3), rim = new THREE.DirectionalLight("#8f9bff", 3.4);
  key.position.set(-3, 5, 6);
  rim.position.set(4, 4, -6);
  scene.add(o, key, rim, new THREE.HemisphereLight("#b9c4ff", "#d98a5a", 1.5));
  const ball = new THREE.Box3().setFromObject(o).getBoundingSphere(new THREE.Sphere());
  cam.position.set(Math.sin(turn) * Math.cos(up), Math.sin(up), Math.cos(turn) * Math.cos(up)).multiplyScalar(ball.radius / Math.sin((12 * Math.PI) / 180) / zoom).add(ball.center);
  cam.lookAt(ball.center);
  r.render(scene, cam);
  return r.domElement.toDataURL("image/webp", 0.86);
}
const art: Record<string, string> = {};
{
  const scene = new THREE.Scene(), gift = new Gift(scene, shine), side = 0.42;
  gift.body.scale.set(1, WALL, 1);
  gift.lid.position.y = 1;
  gift.walls.forEach((w) => { w.depth = (4 - w.i) % 4; w.fresh(1); });
  gift.tag.position.set(0.13, 0.155, 0.567);
  gift.tag.rotation.y = 0.12;
  gift.tag.scale.setScalar(1.55);
  for (const mood of ["happy", "talk", "ouch", "angry"] as Mood[]) (gift.setMood(mood), (art[`gift-${mood}`] = big(gift.body, side, 0.16, 1.08)));
}
for (const id of ["king", "tree", "golem"] as const) { const b = monsters[id](); b.move(0.6, "walk", 1); art[id] = big(b.mesh, 0.25, 0.08, 1.15); }
{ const h = hero(0); art.hero = big(h, Math.PI + 0.3, 0.1, 1.1); }
const webp = async (png: string) => { const i = new Image(), c = document.createElement("canvas"); i.src = png; await i.decode(); c.width = c.height = 128; c.getContext("2d")!.drawImage(i, 0, 0); return c.toDataURL("image/webp", 0.88); };
(window as any).PICTURES = { icons: Object.fromEntries(await Promise.all(names.map(async (n, i) => [n, await webp(small[i])]))), art };
