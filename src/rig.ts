import * as THREE from "three";

/** Bones for the bosses. A spine of four joints, elbows, wrists and knees, all on springs, so a hit runs through the whole body. */
type Spring = { x: number; z: number; vx: number; vz: number; stiff: number; soft: number };
const spring = (stiff: number, soft: number): Spring => ({ x: 0, z: 0, vx: 0, vz: 0, stiff, soft });
const settle = (s: Spring, dt: number) => {
  s.vx += (-s.x * s.stiff - s.vx * s.soft) * dt;
  s.vz += (-s.z * s.stiff - s.vz * s.soft) * dt;
  s.x = THREE.MathUtils.clamp(s.x + s.vx * dt, -0.9, 0.9);
  s.z = THREE.MathUtils.clamp(s.z + s.vz * dt, -0.9, 0.9);
};

/** Ties the points of a mesh to the joints next to them, by height. The mesh stays the same object, so whoever holds it can still use it. */
function skin(mesh: THREE.Mesh, bones: THREE.Bone[], skeleton: THREE.Skeleton, heights: number[], up: THREE.Object3D) {
  const g = mesh.geometry, p = g.getAttribute("position"), n = p.count, index = new Float32Array(n * 4), weight = new Float32Array(n * 4), v = new THREE.Vector3(), to = up.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  for (let i = 0; i < n; i++) {
    const y = v.fromBufferAttribute(p, i).applyMatrix4(to).y, dir = Math.sign(heights[1] - heights[0]);
    let k = 0;
    while (k < bones.length - 1 && (y - heights[k + 1]) * dir > 0) k++;
    // Half way to the next joint the point starts to follow that one, too.
    const next = Math.min(k + 1, bones.length - 1), t = next === k ? 0 : THREE.MathUtils.smoothstep((y - heights[k]) / (heights[next] - heights[k]), 0.45, 1);
    index.set([k, next, 0, 0], i * 4);
    weight.set([1 - t, t, 0, 0], i * 4);
  }
  g.setAttribute("skinIndex", new THREE.BufferAttribute(index, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(weight, 4));
  const s = Object.assign(Object.setPrototypeOf(mesh, THREE.SkinnedMesh.prototype), { isSkinnedMesh: true, type: "SkinnedMesh", bindMode: THREE.AttachedBindMode, bindMatrix: new THREE.Matrix4(), bindMatrixInverse: new THREE.Matrix4(), boundingBox: null, boundingSphere: null, frustumCulled: false }) as THREE.SkinnedMesh;
  s.bind(skeleton, mesh.matrixWorld);
}
/** Joints in a row, each one a child of the one before. */
function chain(parent: THREE.Object3D, spots: THREE.Vector3[]) {
  const bones = spots.map((s, i) => { const b = new THREE.Bone(); b.position.copy(s).sub(i ? spots[i - 1] : new THREE.Vector3()); return b; });
  bones.reduce<THREE.Object3D>((up, b) => (up.add(b), b), parent);
  parent.updateWorldMatrix(true, true);
  return { bones, skeleton: new THREE.Skeleton(bones) };
}
/** An arm or a leg hangs down from its shoulder or hip. The joints sit in the middle of it at these parts of its length. */
function limb(group: THREE.Object3D, parts: number[]) {
  const meshes = group.children.filter((o) => (o as THREE.Mesh).isMesh) as THREE.Mesh[], box = new THREE.Box3(), v = new THREE.Vector3();
  const points = meshes.flatMap((m) => { const p = m.geometry.getAttribute("position"), all: THREE.Vector3[] = []; for (let i = 0; i < p.count; i += 7) (all.push(v.fromBufferAttribute(p, i).clone().applyMatrix4(m.matrix)), box.expandByPoint(all[all.length - 1])); return all; });
  const long = -box.min.y, spots = parts.map((k) => {
    if (!k) return new THREE.Vector3();
    const near = points.filter((p) => Math.abs(p.y + k * long) < long * 0.09), mid = near.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(near.length || 1);
    return mid.setY(-k * long);
  });
  const { bones, skeleton } = chain(group, spots);
  meshes.forEach((m) => skin(m, bones, skeleton, spots.map((s) => s.y), group));
  return { group, bones, long, rest: group.position.y, was: 0 };
}

export type Parts = { /** What the whole upper body hangs on, and what goes down when he kneels. */ body: THREE.Object3D; trunk: THREE.Object3D; arms: THREE.Object3D[]; legs: THREE.Object3D[]; /** Meshes that move by themselves, like a flame. */ loose?: THREE.Object3D[] };
export class Rig {
  private spine: THREE.Bone[];
  private bend = [90, 70, 52, 40].map((k) => spring(k, 7));
  private arms; private legs;
  private fling = [spring(46, 5), spring(40, 5)];
  private paint: THREE.MeshStandardMaterial[] = [];
  private twist = 0; private spin = 0; private flash = 0; private reel = 0;
  constructor(root: THREE.Object3D, private parts: Parts, tall: number) {
    root.updateMatrixWorld(true);
    const { trunk, loose = [] } = parts, heights = [0, 0.2, 0.38, 0.55, 0.7].map((k) => k * tall), kids = [...trunk.children];
    this.arms = parts.arms.map((a) => limb(a, [0, 0.46, 0.8]));
    this.legs = parts.legs.map((l) => limb(l, [0, 0.48]));
    const { bones, skeleton } = chain(trunk, heights.map((y) => new THREE.Vector3(0, y, 0)));
    this.spine = bones.slice(1);
    // What is one stiff piece, like a head or an arm, hangs on the nearest joint. It keeps its own place, so its own moves still work.
    const holders = bones.map((b, i) => { const h = new THREE.Group(); h.position.y = -heights[i]; b.add(h); return h; });
    for (const o of kids) {
      if ((o as THREE.Mesh).isMesh && !loose.includes(o)) { skin(o as THREE.Mesh, bones, skeleton, heights, trunk); continue; }
      const y = loose.includes(o) ? new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()).y : o.position.y;
      let k = 0;
      while (k < heights.length - 1 && y > (heights[k] + heights[k + 1]) / 2) k++;
      holders[k].add(o);
    }
    root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.isMeshStandardMaterial && !m.transparent && !m.emissive.getHex() && !this.paint.includes(m)) (m.emissive.set("#fff0d8"), (m.emissiveIntensity = 0), this.paint.push(m)); });
  }
  /** Something hits him. `x` and `z` say where the push goes, seen from him. */
  jolt(x: number, z: number, force: number) {
    this.bend.forEach((b, i) => { const k = force * (1.1 + i * 0.75); b.vx += z * k; b.vz -= x * k; });
    this.spin += (Math.random() < 0.5 ? -1 : 1) * force * 2.4;
    this.fling.forEach((f) => { f.vx -= force * (2.5 + Math.random() * 3.5); f.vz += force * (1.5 + Math.random() * 2.5); });
    this.flash = Math.min(1, this.flash + 0.35 + force * 0.4);
  }
  /** A big hit: he goes down on his knees for a moment. */
  stagger() { this.reel = 1; }
  get reeling() { return this.reel > 0.25; }
  /** Comes after his own moves and adds the joints. `down` is 1 when he lies on the ground. */
  pose(clock: number, dt: number, swing: number, down = 0) {
    const step = Math.min(dt, 0.033), hit = swing > 0 ? swing : 0;
    this.bend.forEach((b) => settle(b, step));
    this.fling.forEach((f) => settle(f, step));
    this.spin += (-this.twist * 60 - this.spin * 7) * step;
    this.twist += this.spin * step;
    this.flash = Math.max(0, this.flash - dt * 7);
    this.reel = Math.max(0, this.reel - dt * 0.8);
    for (const m of this.paint) m.emissiveIntensity = this.flash * 0.2;
    const low = Math.min(1, (1 - this.reel) * 7) * THREE.MathUtils.smoothstep(this.reel, 0, 0.55) * (1 - down), breath = Math.sin(clock * 2.1) * 0.018;
    // Before he throws he leans back, and then his whole back throws with the arm.
    const throwing = hit > 0.55 ? -(1 - hit) * 0.35 : Math.sin((hit / 0.55) * Math.PI) * 0.17;
    this.spine.forEach((b, i) => {
      const s = this.bend[i], sway = Math.sin(clock * 1.6 - i * 0.7) * 0.022;
      b.rotation.set(s.x + breath + throwing + low * (0.13 + 0.05 * Math.sin(clock * 9)), this.twist * 0.25 + (hit > 0.55 ? (1 - hit) * 0.3 : -Math.sin((hit / 0.55) * Math.PI) * 0.12), s.z + sway + low * Math.sin(clock * 5 - i * 0.6) * 0.07);
    });
    this.arms.forEach(({ group, bones }, i) => {
      const e = i ? 1 : -1, f = this.fling[i] ?? this.fling[0], mine = i === 1 ? hit : 0;
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x + f.x * 0.8, 0.25, low) - down * 1.9;
      group.rotation.z += e * (Math.abs(f.z) * 0.7 + down * 0.7);
      // The elbow folds when the arm goes up and opens when it comes down.
      bones[1].rotation.x = -0.32 - Math.max(0, group.rotation.x) * 0.5 - (mine > 0.45 ? (1 - Math.abs(mine - 0.72) / 0.28) * 1.3 : 0) - Math.abs(f.x) * 0.9 + Math.sin(clock * 2.3 + i * 2) * 0.09;
      bones[2].rotation.set(-0.12 + f.vx * 0.035 + (mine ? 0.4 : 0), 0, e * f.vz * 0.02 + Math.sin(clock * 2.9 + i) * 0.1);
    });
    this.legs.forEach((l, i) => {
      // The knee bends while the foot is in the air and goes forward.
      const go = (l.group.rotation.x - l.was) / Math.max(dt, 0.001), lift = THREE.MathUtils.clamp(-go * 0.2, 0, 0.85);
      l.was = l.group.rotation.x;
      l.bones[1].rotation.x += (lift + low * 1.5 + down * (i ? 0.5 : 0.15) - l.bones[1].rotation.x) * Math.min(1, dt * 16);
      if (low) (l.group.rotation.x -= low * 0.75, (l.was = l.group.rotation.x + low * 0.75));
      l.group.position.y = l.rest - low * l.long * 0.2;
    });
    this.parts.body.position.y -= low * (this.legs[0]?.long ?? 1.2) * 0.2;
  }
}
