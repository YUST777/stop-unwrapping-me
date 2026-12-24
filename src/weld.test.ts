import { expect, test } from "bun:test";
import * as THREE from "three";
import { weld } from "./weld";

test("a welded shape has fewer points and exactly the same triangles", () => {
  const g = new THREE.SphereGeometry(1, 24, 16).toNonIndexed(), was = [...g.getAttribute("position").array], uv = [...g.getAttribute("uv").array], n = g.getAttribute("position").count;
  expect(weld(g)).toBe(true);
  expect(g.getAttribute("position").count).toBeLessThan(n / 4);
  const back = g.toNonIndexed();
  expect([...back.getAttribute("position").array]).toEqual(was);
  expect([...back.getAttribute("uv").array]).toEqual(uv);
  expect(weld(g)).toBe(false);
});
