import { expect, test } from "bun:test";
import { Diary } from "./visit";

test("a lost row is sent again with the same number, and the summary knows how it ended", async () => {
  let ok = false, t = 0;
  const got: any[] = [], d = new Diary(() => "w", "s", async (r) => { if (!ok) throw new Error("offline"); got.push(r); }, () => t);
  d.write({ stage: "playing" });
  ok = true; await d.send(); ok = false;
  expect(got.length).toBe(0);
  d.agreed = true;
  d.write({ t: 0, left: 1_000_000, cash: 0, start: { boss: "" } });
  d.write({ t: 60, left: 800_000, cash: 5, what: "buy", to: "tool1" });
  d.write({ t: 90, left: 740_000, cash: 5, what: "boss", to: "Krampus" });
  for (const x of [1, 1, 1]) d.write({ t: 95, left: 740_000, cash: 5, real: 5, fps: 20, hold: 0, x, z: 0, yaw: 0, pitch: 0 });
  await d.send();
  ok = true; t = 100;
  await d.send();
  await d.send();
  expect(got.length).toBe(1);
  expect([got[0].n, got[0].text.split("\n").length]).toEqual([0, 7]);
  const s = JSON.parse(got[0].sum);
  expect(s).toMatchObject({ stage: "playing", from: 1_000_000, left: 740_000, buys: 1, first: { tool1: 60 }, facts: { boss: "Krampus" }, fps: 20, still: 10 });
  expect(s.marks).toEqual({ 999999: 60, 900000: 60, 750000: 90 });
  d.stop(); d.write({ stage: "x" }); await d.send();
  expect(got.length).toBe(1);
});
