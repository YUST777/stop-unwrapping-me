import { expect, test } from "bun:test";
import { BOOST, CELLS, cookiePrize, HELPERS, LEVELS, Side, TOOLS, TOTAL, hirePrice, layersFor, sideBonus, sizeAt, upgradePrice, upgraded } from "./rules";
import { GOALS, freshCounts, headline, purr, steal } from "./goals";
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
/** Plays the whole game with the speed of a relaxed person and tells when each tool was bought. */
function play() {
  const side = new Side(), levels = TOOLS.map(() => 0), hired = HELPERS.map(() => 0), bought = [0];
  let left = TOTAL, cash = 0, time = 0, last = 0, wait = 0, owned = 1, x = 0, y = 0.05, way = 1;
  while (left > 1 && time < 9000) {
    const i = owned - 1, t = upgraded(TOOLS[i], levels[i]), s = sizeAt(left);
    let cells: number;
    const before = time;
    if (t.wait) {
      // People aim at what is left, but not perfectly.
      time += Math.max(t.wait, 0.6);
      cells = side.rip(((x += 0.37) % 1), ((y += 0.23) % 1), x % 1, y % 1, t.width / s);
    } else {
      const reach = Math.min(1, (6 * 0.25) / s), nx = Math.max(0, Math.min(1, x + reach * way));
      time += 0.25 * 1.35;
      cells = side.rip(x, y % 1, nx, y % 1, t.width / s);
      if (nx === 0 || nx === 1) (way *= -1, y += (t.width / s) * 0.8);
      x = nx;
    }
    let gain = layersFor(cells, t);
    if (side.part >= 1) (side.reset(), y = 0.05, gain += sideBonus(t));
    // Helpers: a strip, a round hole or three claw marks per job. About a third of it is already gone.
    HELPERS.forEach((h, k) => {
      const area = [0.7 * s * 1.1, Math.PI * 1.5 ** 2, 3 * 0.9 * 4.5][k], torn = Math.min(CELLS * CELLS, (area / s ** 2) * CELLS * CELLS) * 0.65 * ((hired[k] * (time - before)) / h.turn), weak = { ...t, power: t.power * h.power };
      gain += layersFor(torn, weak) + (torn / (CELLS * CELLS * 0.72)) * sideBonus(weak);
    });
    left -= gain;
    // Special paper pays more, and catching half of the golden cookies means x3 money for about 4% of the time.
    const purse = cash + gain * 1.25 * purr(true, 4 + (12 * (TOTAL - left)) / TOTAL);
    cash = purse;
    const next = HELPERS.findIndex((h, k) => hired[k] < h.max && cash >= hirePrice(h, hired[k]));
    if (owned < TOOLS.length && cash >= TOOLS[owned].price) (cash -= TOOLS[owned++].price, bought.push(Math.round(time)), x = 0, y = 0.05);
    else if (next >= 0) cash -= hirePrice(HELPERS[next], hired[next]++);
    else if (levels[i] < LEVELS && cash >= upgradePrice(i, levels[i])) cash -= upgradePrice(i, levels[i]++);
    if (cash < purse) (wait = Math.max(wait, time - last), last = time);
  }
  return { minutes: time / 60, bought, wait };
}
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
  expect(cookiePrize(0.6, true, 1).kind).toBe("rush");
  // Nobody to speed up yet, and nothing left to buy.
  expect(cookiePrize(0.6, false, 2)).toEqual({ kind: "luck", cash: 100 });
  expect(cookiePrize(0.9, true, TOOLS.length)).toEqual({ kind: "luck", cash: 12_000 });
  expect(BOOST).toBeGreaterThan(1);
});
test("Krampus never takes more than a third", () => {
  let cash = 900, stolen = 0;
  for (let i = 0; i < 6000; i++) { const take = steal(cash, stolen, 1 / 60); cash -= take; stolen += take; }
  expect(stolen).toBeGreaterThan(290);
  expect(stolen).toBeLessThanOrEqual(300.001);
  expect(steal(0, 0, 1)).toBe(0);
});
test("achievements start locked and can all be reached", () => {
  const none = { ...freshCounts(), ripped: 0, owned: 1, hired: 0, chair: false }, all = { cookies: 10, perfect: 1, burnt: 1, beaten: 5, videos: 8, ripped: 999_999, owned: TOOLS.length, hired: HELPERS.reduce((n, h) => n + h.max, 0), chair: true };
  expect(GOALS.filter((g) => g.done(none)).length).toBe(0);
  expect(GOALS.every((g) => g.done(all))).toBe(true);
  expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
});
test("the news never repeats at once", () => {
  for (const roll of [0, 0.3, 0.999]) { const a = headline(0, "", roll); expect(headline(0, a, roll)).not.toBe(a); }
});
