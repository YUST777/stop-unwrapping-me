import { expect, test } from "bun:test";
import * as THREE from "three";
import { RELAXED, WRAP, riggedHand } from "./hand";

test("every point of the glove follows its bones fully, and a fist is shorter than an open hand", () => {
  const hand = riggedHand(RELAXED, new THREE.MeshBasicMaterial()), share = hand.geometry.getAttribute("skinWeight");
  for (let i = 0; i < share.count; i++) {
    const all = [share.getX(i), share.getY(i), share.getZ(i), share.getW(i)];
    if (Math.min(...all) < -1e-6 || Math.abs(all.reduce((a, b) => a + b) - 1) > 1e-5) throw new Error(`point ${i}: ${all}`);
  }
  const front = () => { hand.updateMatrixWorld(true); hand.computeBoundingBox(); return hand.boundingBox!.min.z; };
  const open = front();
  hand.userData.pose(WRAP);
  expect(front()).toBeGreaterThan(open + 0.03);
});
