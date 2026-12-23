import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Sculpted shapes take seconds to compute, so `bun tools/bake.ts` stores them in src/baked/shapes.bin. A shape that is not in there, or that changed, is simply computed again. */
type Place = { file: Uint8Array; at: number; points: number; corners: number; lo: number[]; hi: number[] };
const shapes = new Map<string, Place>();
/** The bake tool collects every computed shape here. */
export const fresh = { on: false, all: new Map<string, THREE.BufferGeometry>() };
/** Colours are stored as roots, because the eye sees small steps best in the dark. */
const BRIGHT = 1.6;

type P = [number, number, number];
/** Looks at a shape in some fixed places. Two different shapes never look the same in all of them. */
export function fingerprint(field: (p: P) => number, lo: P, hi: P, step: number, paint?: (p: P, out: P) => P) {
  let key = [...lo, ...hi, step].map((n) => n.toFixed(4)).join();
  for (let i = 1; i <= 14; i++) {
    const p = lo.map((l, d) => l + (hi[d] - l) * ((i * [0.7549, 0.5698, 0.4301][d]) % 1)) as P;
    key += `,${field([...p]).toFixed(3)}`;
    if (paint && i < 5) key += `/${paint([...p], [0, 1, 0]).map((c) => c.toFixed(2)).join("/")}`;
  }
  return key.replaceAll("-0.000", "0.000").replaceAll("-0.00/", "0.00/");
}
export function unpack(key: string) {
  const s = shapes.get(key);
  if (!s) return;
  const n = s.points, index = new Uint32Array(s.corners);
  let at = s.at;
  // The steps between neighbours become numbers again.
  const steps = <T extends Uint16Array | Int8Array | Uint8Array | Uint32Array>(out: T, back: number, size: number) => {
    for (let i = 0; i < out.length; i++) {
      let v = 0;
      for (let b = 0; b < size; b++) v |= s.file[at + b * out.length + i] << (b * 8);
      out[i] = ((v >>> 1) ^ -(v & 1)) + (i >= back ? out[i - back] : 0);
    }
    at += out.length * size;
    return out;
  };
  const p = steps(new Uint16Array(n), 3, 3), q = steps(new Int8Array(n), 3, 2), c = steps(new Uint8Array(n), 3, 2);
  steps(index, 1, 3);
  const pos = new Float32Array(n), nor = new Float32Array(n), col = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d = i % 3;
    pos[i] = s.lo[d] + (p[i] / 65535) * (s.hi[d] - s.lo[d]);
    nor[i] = q[i] / 127;
    col[i] = (c[i] / 255) ** 2 * BRIGHT;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

/** For shapes that are built from many pieces. The name must change when the shape changes. */
export function stored(name: string, make: () => THREE.BufferGeometry) {
  const kept = unpack(name);
  if (kept) return kept;
  const g = make();
  if (fresh.on) fresh.all.set(name, mergeVertices(g, 1e-4));
  return g;
}

/** One file: the names and sizes as text, then the numbers. Steps between neighbours are small, so they zip well. */
export function pack(all: Map<string, THREE.BufferGeometry>) {
  const head: unknown[] = [], parts: Uint8Array[] = [];
  const planes = (list: number[], size: number) => { const out = new Uint8Array(list.length * size); list.forEach((v, i) => { for (let b = 0; b < size; b++) out[b * list.length + i] = (v >>> (b * 8)) & 255; }); parts.push(out); };
  const steps = (list: number[], back: number, size: number) => planes(list.map((v, i) => { const d = v - (i >= back ? list[i - back] : 0); return (d << 1) ^ (d >> 31); }), size);
  for (const [key, g] of all) {
    const p = [...g.getAttribute("position").array], lo = [0, 1, 2].map((d) => Math.min(...p.filter((_, i) => i % 3 === d))), hi = [0, 1, 2].map((d) => Math.max(...p.filter((_, i) => i % 3 === d))), index = [...g.index!.array];
    head.push([key, p.length, index.length, lo, hi]);
    steps(p.map((v, i) => Math.round(((v - lo[i % 3]) / (hi[i % 3] - lo[i % 3] || 1)) * 65535)), 3, 3);
    steps([...g.getAttribute("normal").array].map((v) => Math.round(v * 127)), 3, 2);
    steps([...g.getAttribute("color").array].map((v) => Math.round(Math.sqrt(Math.min(1, Math.max(0, v / BRIGHT))) * 255)), 3, 2);
    steps(index, 1, 3);
  }
  const text = new TextEncoder().encode(JSON.stringify(head)), out = new Uint8Array(4 + text.length + parts.reduce((n, p) => n + p.length, 0));
  new DataView(out.buffer).setUint32(0, text.length);
  out.set(text, 4);
  parts.reduce((at, p) => (out.set(p, at), at + p.length), 4 + text.length);
  return out;
}
export function open(file: Uint8Array) {
  const long = new DataView(file.buffer, file.byteOffset).getUint32(0), head = JSON.parse(new TextDecoder().decode(file.subarray(4, 4 + long))) as [string, number, number, number[], number[]][];
  let at = 4 + long;
  for (const [key, points, corners, lo, hi] of head) (shapes.set(key, { file, at, points, corners, lo, hi }), (at += points * 7 + corners * 3));
}
/** Loads a zipped file. Without it the game still works, it only starts later. */
export async function fetchShapes(url: string) {
  try {
    const got = await fetch(url);
    if (!got.ok || !got.body) return;
    open(new Uint8Array(await new Response(got.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()));
  } catch { /* An old browser. The shapes are computed. */ }
}
