/** Computes every sculpted shape once and stores it: bun tools/bake.ts. Run it again after changing a sculpture; `bun test` tells you when. */
import { gzipSync } from "node:zlib";
import { fresh, pack } from "../src/baked";
import { everything } from "./shapes";
import { chrome } from "./chrome";
// @ts-expect-error It comes without types.
import { MeshoptSimplifier } from "three/examples/jsm/libs/meshopt_simplifier.module.js";
import * as THREE from "three";

/** One part only: shapes, pictures or photos. */
const only = process.argv[2], wants = (part: string) => !only || only === part;
if (wants("shapes")) {
fresh.on = true;
everything();
await MeshoptSimplifier.ready;
let before = 0, after = 0;
// Flat places need few triangles. A thousandth of the size is a difference that nobody sees.
for (const [key, g] of fresh.all) {
  const at = (n: string) => g.getAttribute(n).array as Float32Array, pos = at("position"), nor = at("normal"), col = at("color"), n = pos.length / 3, look = new Float32Array(n * 6), old = new Uint32Array(g.index!.array);
  for (let i = 0; i < n; i++) (look.set(nor.subarray(i * 3, i * 3 + 3), i * 6), look.set(col.subarray(i * 3, i * 3 + 3), i * 6 + 3));
  const [index] = MeshoptSimplifier.simplifyWithAttributes(old, pos, 3, look, 6, [0.4, 0.4, 0.4, 0.6, 0.6, 0.6], null, Math.floor(old.length / 9) * 3, 0.006), kept = new Map<number, number>();
  for (const i of index) if (!kept.has(i)) kept.set(i, kept.size);
  const small = new THREE.BufferGeometry(), ids = [...kept.keys()];
  for (const name of ["position", "normal", "color"]) { const a = at(name); small.setAttribute(name, new THREE.BufferAttribute(new Float32Array(ids.flatMap((i) => [a[i * 3], a[i * 3 + 1], a[i * 3 + 2]])), 3)); }
  small.setIndex([...index].map((i) => kept.get(i)!));
  fresh.all.set(key, small);
  before += old.length / 3; after += index.length / 3;
}
console.log(before, "triangles before,", after, "after");
const zip = gzipSync(pack(fresh.all), { level: 9 });
await Bun.write(`${import.meta.dir}/../src/baked/shapes.bin`, zip);
console.log(fresh.all.size, "shapes", Math.round(zip.length / 1024), "KB");
}

// The pictures need a browser and the dev server.
const site = process.env.SITE ?? "http://localhost:5205";
if (wants("pictures")) await chrome(async (page) => {
  await page.open(`${site}/pictures.html`);
  await page.until("window.PICTURES");
  const all = await page.ask<Record<"icons" | "art", Record<string, string>>>("PICTURES");
  for (const [folder, list] of Object.entries(all)) for (const [name, url] of Object.entries(list)) await Bun.write(`${import.meta.dir}/../src/baked/${folder}/${name}.webp`, Buffer.from(url.split(",")[1], "base64"));
});
// The photos behind the menu: the menu itself, without its buttons.
if (wants("photos")) await chrome(async (page) => {
  for (const [name, w, h] of [["wide", 1600, 900], ["tall", 780, 1690]] as const) {
    await page.size(w, h);
    await page.open(`${site}/?test`);
    // A new player gets the game only after the intro, and this browser is always new.
    await page.until("document.querySelector('#play')?.onclick");
    await page.ask("localStorage.setItem('stop-unwrapping-me-test-intro', '1'), localStorage.setItem('stop-unwrapping-me-intro', '1'), location.reload()");
    await Bun.sleep(1000);
    await page.until("document.body.classList.contains('ready')");
    await page.ask(`document.head.insertAdjacentHTML("beforeend", "<style>body > :not(#view, #lens) { visibility: hidden !important; }</style>"), new Promise((r) => setTimeout(r, 900))`);
    await Bun.write(`${import.meta.dir}/../src/baked/${name}.webp`, await page.photo(72));
  }
});
