import { EVENTS, type Life, THOUGHTS, remark } from "./remarks";
import { expect, test } from "bun:test";
import { BOOST, BOSS, CELLS, LEVELS, OLD_TOOLS, SANTA, bossHit, cookiePrize, dropPrize, HELPERS, moveTools, redPrize, Side, TOOLS } from "./rules";
import { play } from "./sim";
import { GOALS, freshCounts, headline, reached, steal } from "./goals";
import { MILESTONES } from "./voice";
import { sliceAt } from "./wheel";

test("tearing pays once per square and finishes a side", () => {
  const s = new Side();
  expect(s.rip(0, 0.5, 1, 0.5, 0.2)).toBeGreaterThan(CELLS * 3);
  expect(s.rip(0, 0.5, 1, 0.5, 0.2)).toBe(0);
  expect(s.part).toBeLessThan(1);
  for (let y = 0; y <= 1; y += 0.1) s.rip(0, y, 1, y, 0.2);
  expect(s.part).toBeGreaterThanOrEqual(1);
  s.reset();
  expect(s.torn).toBe(0);
});
test("the whole game takes half an hour or a bit more, with new tools all the way", () => {
  const { minutes, bought, wait } = play();
  console.log(minutes.toFixed(1), "minutes, longest wait", Math.round(wait), "s, tools at", bought.map((s) => (s / 60).toFixed(1)).join(", "));
  expect(bought.length).toBe(TOOLS.length);
  expect(minutes).toBeGreaterThan(28);
  expect(minutes).toBeLessThan(40);
  // There is always something to buy soon.
  expect(wait).toBeLessThan(110);
});
test("lines come in the order the layers disappear", () => {
  const at = MILESTONES.map((m) => m[0]);
  expect(at).toEqual([...at].sort((a, b) => b - a));
});
test("the wheel finds the slice you push toward", () => {
  expect([sliceAt(0, -90, 10), sliceAt(90, 0, 10), sliceAt(0, 90, 10), sliceAt(-20, -90, 10), sliceAt(3, 3, 10)]).toEqual([0, 3, 5, 0, -1]);
});
test("golden cookies always give something", () => {
  expect(cookiePrize(0.1, true, 1).kind).toBe("gold");
  expect(["storm", "frenzy", "rush"]).toEqual([0.3, 0.5, 0.6].map((r) => cookiePrize(r, true, 1).kind));
  // Nobody to speed up yet, and nothing left to buy.
  expect(cookiePrize(0.6, false, 2)).toEqual({ kind: "luck", cash: 100 });
  expect(cookiePrize(0.9, true, TOOLS.length)).toEqual({ kind: "luck", cash: 15_000 });
  expect(BOOST).toBeGreaterThan(1);
});
test("Krampus never takes more than a third", () => {
  let cash = 900, stolen = 0;
  for (let i = 0; i < 6000; i++) { const take = steal(cash, stolen, 1 / 60); cash -= take; stolen += take; }
  expect(stolen).toBeGreaterThan(290);
  expect(stolen).toBeLessThanOrEqual(300.001);
  expect(steal(0, 0, 1)).toBe(0);
});
test("trophies start locked and can all be reached", () => {
  const rest = { ripped: 0, owned: 1, levels: TOOLS.map(() => 0), team: HELPERS.map(() => 0), cat: 0, chair: 0, santa: 0, played: 0, won: 0 }, none = { ...freshCounts(), ...rest };
  const all = { ...none, ...Object.fromEntries(Object.keys(freshCounts()).map((k) => [k, 1e7])), ripped: 999_999, owned: TOOLS.length, levels: TOOLS.map(() => LEVELS), team: HELPERS.map((h) => h.max), cat: 1, chair: 1, santa: SANTA, played: 4000, won: GOALS.length - 1 } as typeof none;
  expect(GOALS.filter((g) => reached(g, none))).toEqual([]);
  expect(GOALS.filter((g) => !reached(g, all))).toEqual([]);
  expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
  expect(new Set(GOALS.map((g) => g.name)).size).toBe(GOALS.length);
  console.log(GOALS.length, "trophies");
});
test("the news never repeats at once", () => {
  for (const roll of [0, 0.3, 0.999]) { const a = headline(0, "", roll); expect(headline(0, a, roll)).not.toBe(a); }
});
test("a red cookie never takes more than you have", () => {
  for (const roll of [0, 0.6, 0.9]) { const p = redPrize(roll, 100, 3); if (p.kind === "ruin") expect(p.cash).toBeLessThanOrEqual(100); }
});
test("every throwing tool can beat a boss in time", () => {
  const best = TOOLS[TOOLS.length - 1];
  // Hits per second times damage: even the first throwing tool needs less than the time he stays.
  for (const t of TOOLS.filter((t) => t.wait)) expect(BOSS.life / (bossHit(t, best) / t.wait!)).toBeLessThan(BOSS.stay);
});
test("old saves keep their tools and upgrades", () => {
  expect(moveTools(OLD_TOOLS, 4, 3, [1, 2, 3, 4, 0, 0])).toEqual({ owned: 5, tool: 4, levels: [1, 2, 3, 0, 4, 0, 0, 0, 0] });
  expect(moveTools(OLD_TOOLS, 9, 0, [0, 0, 0, 0, 0, 0])).toBe(null);
});
test("Santa only brings helper bonuses when you have helpers", () => {
  expect([0, 0.4, 0.6, 0.75, 0.99].map((r) => dropPrize(r, true))).toEqual(["power", "gold", "frenzy", "storm", "rush"]);
  expect(dropPrize(0.99, false)).toBe("storm");
});
test("the narrator answers what you do, waits between lines and never repeats himself", () => {
  const calm = { ...freshCounts(), ripped: 0, owned: 1, team: [0, 0, 0], cat: 0, played: 0, won: 0, cash: 0 } as Life, missed = { ...calm, missed: 1 };
  expect(remark(missed, calm, 5, new Set())).toBeUndefined();
  expect(remark(missed, calm, 15, new Set())?.id).toBe("missed0");
  expect(remark(calm, calm, 999, new Set())).toBeUndefined();
  const heard = new Set<string>(), far = { ...calm, ripped: 20_000 };
  for (let r; (r = remark(far, far, 60, heard)); ) { expect(heard.has(r.id)).toBe(false); heard.add(r.id); }
  expect(heard.size).toBeGreaterThan(5);
  const lines = [...Object.values(EVENTS).flat(), ...THOUGHTS.map(([, text]) => text)];
  expect(new Set(lines).size).toBe(lines.length);
});
