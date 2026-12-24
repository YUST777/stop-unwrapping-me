import * as THREE from "three";

/** Many shapes store each point once per triangle, about five times. This stores it once, so the graphics card does a fifth of the work. The picture stays the same. */
export function weld(g: THREE.BufferGeometry) {
  const list = Object.entries(g.attributes) as [string, THREE.BufferAttribute][], n = g.getAttribute("position").count;
  // Shapes that move their points, or use other kinds of data, stay as they are.
  if (g.index || Object.keys(g.morphAttributes).length || list.some(([, a]) => !(a.array instanceof Float32Array) || (a as any).isInterleavedBufferAttribute || (a as any).isInstancedBufferAttribute || a.usage !== THREE.StaticDrawUsage || a.version > 0)) return false;
  const size = 2 ** Math.ceil(Math.log2(n * 2)), slots = new Int32Array(size).fill(-1), index = new Uint32Array(n), keep = new Uint32Array(n);
  const bits = list.map(([, a]) => new Uint32Array(a.array.buffer, a.array.byteOffset, a.array.length)), wide = list.map(([, a]) => a.itemSize);
  let kept = 0;
  for (let i = 0; i < n; i++) {
    let h = 2166136261;
    for (let k = 0; k < bits.length; k++) for (let j = 0, w = wide[k]; j < w; j++) h = Math.imul(h ^ bits[k][i * w + j], 16777619), h ^= h >>> 15;
    let s = h & (size - 1);
    search: for (; slots[s] >= 0; s = (s + 1) & (size - 1)) {
      const o = keep[slots[s]];
      for (let k = 0; k < bits.length; k++) for (let j = 0, w = wide[k]; j < w; j++) if (bits[k][o * w + j] !== bits[k][i * w + j]) continue search;
      break;
    }
    if (slots[s] < 0) (keep[kept] = i, slots[s] = kept++);
    index[i] = slots[s];
  }
  if (kept > n * 0.8) return false;
  for (const [name, a] of list) {
    const w = a.itemSize, from = a.array as Float32Array, to = new Float32Array(kept * w);
    for (let i = 0; i < kept; i++) for (let j = 0; j < w; j++) to[i * w + j] = from[keep[i] * w + j];
    g.setAttribute(name, new THREE.BufferAttribute(to, w, a.normalized));
  }
  g.setIndex(new THREE.BufferAttribute(kept > 65535 ? index : new Uint16Array(index), 1));
  return true;
}
