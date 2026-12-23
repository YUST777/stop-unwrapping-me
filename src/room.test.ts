import { expect, test } from "bun:test";
import { tidy } from "./room";

const good = { left: 5000, cash: 12.5, owned: 3, tool: 1, mile: 4, played: 60, depth: [1, 2, 3, 4], levels: [0, 1], counts: { bought: 2 }, ups: ["a-b"], cat: true };
test("a friend's save passes only when it is plain", () => {
  expect(JSON.parse(tidy(JSON.stringify(good)))).toEqual(good);
  for (const bad of [{ cash: "9" }, { owned: 1.5 }, { depth: [1, "x", 2, 3] }, { left: -1 }, { ups: ["<img src=x>"] }, { counts: { a: { b: { c: { d: 1 } } } } }]) expect(tidy(JSON.stringify({ ...good, ...bad }))).toBe("");
  for (const text of ["", "null", "[]", "{", '{"left":1e999}']) expect(tidy(text)).toBe("");
});
