import * as THREE from "three";
import { ball, cone, cottage, painted, part, ring, snowman, soft, tube } from "./world";

/** Small models for the shop pictures: one for each stand in the garden, in the same order, and the present at the end. */
export function stalls() {
  const fir = (x: number, r: number) => [part(tube, "#5a3520", [x, 0.15 * r, 0], [0.12 * r, 0.4 * r, 0.12 * r]), ...[0, 1, 2].map((i) => part(cone, i % 2 ? "#2f7d5f" : "#23644f", [x, (0.7 + i * 0.5) * r, 0], [(0.75 - i * 0.18) * r, 0.8 * r, (0.75 - i * 0.18) * r]))];
  const block = (x: number, y: number, z: number, color: string, dot: string) => [part(soft(0.7, 0.7, 0.7, 0.08), color, [x, y, z]), part(ball, dot, [x - 0.35, y, z], [0.05, 0.18, 0.18]), part(ball, dot, [x, y, z + 0.35], [0.18, 0.18, 0.05])];
  const star = new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin((i * Math.PI) / 5), Math.cos((i * Math.PI) / 5)).multiplyScalar(i % 2 ? 0.45 : 1)));
  const models = [
    [part(tube, "#d8342b", [0, 0.5, 0], [0.5, 1, 0.5]), part(tube, "#fff3df", [0, 0.78, 0], [0.515, 0.14, 0.515]), part(ring, "#d8342b", [0, 0.5, 0.55], 0.28, [0, Math.PI / 2, 0]), part(tube, "#5b2f1c", [0, 1, 0], [0.44, 0.03, 0.44]), part(ball, "#fff", [-0.12, 1.05, 0.05], [0.17, 0.11, 0.17]), part(ball, "#fff", [0.15, 1.05, -0.1], [0.15, 0.1, 0.15])],
    ["#c9302a", "#2f7a55", "#edb23c"].flatMap((c, i) => [part(tube, c, [i === 2 ? 0 : 0, i === 2 ? 0.72 : 0.24, i === 2 ? 0 : i * 0.56 - 0.28], [0.27, 1.3, 0.27], [0, 0, Math.PI / 2]), part(tube, "#fff3df", [0, i === 2 ? 0.72 : 0.24, i === 2 ? 0 : i * 0.56 - 0.28], [0.12, 1.33, 0.12], [0, 0, Math.PI / 2])]),
    [part(tube, "#bfe2ee", [0, 0.5, 0], [0.55, 1, 0.55]), part(tube, "#d8342b", [0, 1.08, 0], [0.58, 0.18, 0.58]), part(ball, "#d8342b", [0, 1.24, 0], 0.12), ...[[-0.4, 0.35, 0.3], [-0.45, 0.65, -0.15], [-0.05, 0.6, 0.48], [-0.5, 0.2, -0.05]].map(([x, y, z]) => part(ball, "#b9742f", [x, y, z], [0.2, 0.2, 0.2]))],
    [...fir(0, 1), ...fir(0.8, 0.7).map((g) => g.translate(0, 0, 0.4)), ...fir(-0.75, 0.6).map((g) => g.translate(0, 0, 0.5))],
    [snowman([0.6, -0.6])],
    [cottage("#b9743c", "#fff3df", "#c9302a")],
    [...block(0, 0.35, -0.38, "#c9302a", "#fff3df"), ...block(0, 0.35, 0.38, "#2f7a55", "#f4c04a"), ...block(0, 1.05, 0, "#edb23c", "#c9302a")],
    [part(new THREE.LatheGeometry([[0.02, 1.1], [0.25, 1.05], [0.36, 0.75], [0.42, 0.35], [0.66, 0.05], [0.6, 0]].map(([x, y]) => new THREE.Vector2(x, y)), 24), "#f0b530"), part(ball, "#a8741a", [0, 0, 0], 0.17), part(ring, "#f0b530", [0, 1.2, 0], 0.13), part(ball, "#c9302a", [-0.1, 1.12, 0.2], [0.12, 0.14, 0.24]), part(ball, "#c9302a", [-0.1, 1.12, -0.2], [0.12, 0.14, 0.24])],
    [part(tube, "#8a3a2a", [0, 0.13, 0], [0.62, 0.28, 0.62]), part(ball, "#a9d8f2", [0, 0.82, 0], 0.66), part(ball, "#fff", [0, 0.42, 0], [0.56, 0.2, 0.56]), ...[[-0.5, 1, 0.3], [-0.3, 1.2, 0.35], [-0.62, 0.8, 0.05], [-0.4, 0.75, 0.48], [-0.5, 1.15, -0.1]].map(([x, y, z]) => part(ball, "#fff", [x, y, z], 0.07))],
    [part(new THREE.ExtrudeGeometry(star, { depth: 0.24, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2 }).toNonIndexed(), "#ffcb45", [0, 1, 0], 0.8, [0, -Math.PI / 3, 0])],
    [part(soft(1.2, 1, 1.2, 0.06), "#c9302a", [0, 0.5, 0]), part(soft(1.24, 1.02, 0.24, 0.03), "#f4c04a", [0, 0.51, 0]), part(soft(0.24, 1.02, 1.24, 0.03), "#f4c04a", [0, 0.51, 0]), part(ball, "#f4c04a", [0, 1.14, 0.22], [0.14, 0.14, 0.26]), part(ball, "#f4c04a", [0, 1.14, -0.22], [0.14, 0.14, 0.26])],
  ];
  return models.map((parts) => { const g = new THREE.Group(); parts.forEach((p) => g.add(new THREE.Mesh(p, painted(0.6)))); return g; });
}
