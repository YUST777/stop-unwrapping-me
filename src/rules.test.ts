import { BACK, EVENTS, type Life, THOUGHTS, remark } from "./remarks";
import { expect, test } from "bun:test";
import { backPay, impact, BOOST, BOSS, BOSSES, bossLife, nextBoss, CELLS, OLD_TOOLS, SANTA, bossHit, cookiePrize, dropPrize, HELPERS, moveTools, redPrize, Side, TOOLS, PARTS, TOTAL, layersFor, leveled, tough, upgraded } from "./rules";
import { play, spam } from "./sim";
import { GOALS, freshCounts, headline, reached, steal } from "./goals";
import { MILESTONES, STORY } from "./voice";
import { STANDS, UPS, bulk, fresh, pick, stock, take } from "./shop";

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
test("there is something to buy from the first layer to the last", () => {
  const { minutes, bought, wait, buys } = play();
  const per = Array.from({ length: 10 }, (_, k) => buys.filter((b) => Math.min(9, Math.floor((TOTAL - b.left) / 1e5)) === k).length);
  console.log(minutes.toFixed(1), "minutes, longest wait", Math.round(wait), "s, buys in every 100k layers", per.join(", "), "tools at", bought.map((s) => (s / 60).toFixed(1)).join(", "));
  expect(bought.length).toBe(TOOLS.length);
  expect(minutes).toBeGreaterThan(35);
  expect(minutes).toBeLessThan(72);
  expect(wait).toBeLessThan(75);
  expect(Math.min(...per)).toBeGreaterThan(20);
});
test("the advice in the shop is a good path, and a careless player still gets there", () => {
  const cheapest: typeof pick = (items, _, m) => items.filter((it) => !it.locked && !(it.in === 1 && it.place! < m.owned - 1)).sort((x, y) => x.price - y.price)[0];
  const best = play().minutes, careless = play(0.5, undefined, cheapest).minutes;
  console.log("advice", best.toFixed(1), "minutes, always the cheapest", careless.toFixed(1));
  expect(careless).toBeGreaterThan(best * 1.15);
  expect(careless).toBeLessThan(best * 1.8);
}, 20_000);
test("pressing E and Q all the time does not break the game", () => {
  const { minutes, bought } = play(1, undefined, spam, 0.3, 1);
  console.log("spam:", minutes.toFixed(1), "minutes, tools at", bought.map((s) => (s / 60).toFixed(1)).join(", "));
  expect(minutes).toBeGreaterThan(36);
  expect(bought.length).toBe(TOOLS.length);
}, 30_000);
test("a dearer tool is always better, at every size of the present", () => {
  for (const s of [12, 8, 4, 2]) {
    const real = TOOLS.map((tool) => {
      const t = upgraded(tool, 0, s), side = new Side();
      let got = 0, x = 0, y = 0;
      // Ten seconds of work with a normal aim.
      for (let time = 0; time < 10; time += t.wait ?? 0.25) {
        const a = (x += 0.37) % 1, b = (y += 0.23) % 1, far = t.wait ? 0 : 1.25 / s;
        got += layersFor(side.rip(a, b, a + far, b, t.width / s), t) * (1 + 2 * (t.sides ?? 0) ** 2);
        if (side.part >= 1) side.reset();
      }
      return got / 10;
    });
    for (let i = 1; i < real.length; i++) expect(real[i] / real[i - 1]).toBeGreaterThan(1.3);
  }
});
test("every upgrade is felt, adds a part, and a new tool still beats the old one", () => {
  for (const t of TOOLS) expect(PARTS[t.id].length).toBe(10);
  for (let n = 0; n < 10; n++) expect(leveled(n + 1) / leveled(n)).toBeGreaterThan(1.1);
  for (let n = 0; n < 200; n++) expect(leveled(n + 1)).toBeGreaterThan(leveled(n));
  for (let i = 1; i < TOOLS.length; i++) expect(TOOLS[i].power).toBeGreaterThan(TOOLS[i - 1].power * leveled(7) * 0.99);
});
test("an old save from the middle of the game goes on well", () => {
  const left = 562_000, { minutes, wait, buys } = play(0.5, { mine: { ...moveTools(["hands", "scissors", "saw", "cane", "deer", "snow", "rocket", "train", "sleigh"], 7, 6, [5, 0, 5, 0, 3, 0, 3, 0, 0])!, team: HELPERS.map((h) => ({ elf: 5, snowman: 3, bear: 1 })[h.id as string] ?? 0), cat: true }, left, cash: backPay(TOTAL - left) });
  console.log("old save:", minutes.toFixed(1), "minutes to go,", buys.length, "buys");
  expect(minutes).toBeGreaterThan(12);
  // Helpers do less now, so an old save takes longer than it did.
  expect(minutes).toBeLessThan(50);
  expect(wait).toBeLessThan(160);
});
test("the shop never sells out", () => {
  const m = { ...fresh(), ripped: TOTAL, won: 200 };
  for (let n = 0; n < 3000; n++) {
    const can = stock(m).filter((it) => !it.locked);
    expect(can.length).toBeGreaterThan(8);
    // Two things never share a place.
    const places = stock(m).filter((it) => it.in).map((it) => `${it.in}-${it.place}`);
    expect(new Set(places).size).toBe(places.length);
    const it = can.reduce((a, b) => (b.price < a.price ? b : a));
    expect(it.price).toBeGreaterThan(0);
    take(m, it.id);
  }
  expect(m.owned).toBe(TOOLS.length);
  expect(m.ups.size).toBeGreaterThan(100);
  expect(Math.min(...m.stands)).toBeGreaterThan(5);
  expect(new Set(UPS.map((u) => u.id)).size).toBe(UPS.length);
});
test("paper gets tougher, never softer", () => {
  for (let n = 0; n < TOTAL; n += 5000) expect(tough(n + 5000)).toBeGreaterThanOrEqual(tough(n));
});
test("lines come in the order the layers disappear", () => {
  const at = MILESTONES.map((m) => m[0]);
  expect(at).toEqual([...at].sort((a, b) => b - a));
});
test("golden cookies always give something", () => {
  expect(cookiePrize(0.1, true, 1).kind).toBe("gold");
  expect(["storm", "frenzy", "rush"]).toEqual([0.3, 0.5, 0.6].map((r) => cookiePrize(r, true, 1).kind));
  // Nobody to speed up yet, and nothing left to buy.
  expect(cookiePrize(0.6, false, 1000)).toEqual({ kind: "luck", cash: 100 });
  expect(cookiePrize(0.9, true, 150_000)).toEqual({ kind: "luck", cash: 15_000 });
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
  const rest = { ripped: 0, owned: 1, levels: TOOLS.map(() => 0), team: HELPERS.map(() => 0), train: HELPERS.map(() => 0), stands: STANDS.map(() => 0), ups: 0, cat: 0, chair: 0, santa: 0, played: 0, won: 0 }, none = { ...freshCounts(), ...rest };
  const all = { ...none, ...Object.fromEntries(Object.keys(freshCounts()).map((k) => [k, 1e13])), ripped: 999_999, owned: TOOLS.length, levels: TOOLS.map(() => 60), team: HELPERS.map((h) => h.max), train: HELPERS.map(() => 40), stands: STANDS.map(() => 40), ups: 100, cat: 1, chair: 1, santa: SANTA, played: 4000, won: GOALS.length - 1 } as typeof none;
  expect(GOALS.filter((g) => reached(g, none))).toEqual([]);
  expect(GOALS.filter((g) => !reached(g, all))).toEqual([]);
  expect(new Set(GOALS.map((g) => g.id)).size).toBe(GOALS.length);
  expect(new Set(GOALS.map((g) => g.name)).size).toBe(GOALS.length);
  console.log(GOALS.length, "trophies");
});
test("the news never repeats at once", () => {
  for (const roll of [0, 0.3, 0.999]) { const a = headline(0, "", roll); expect(headline(0, a, roll)).not.toBe(a); }
});
test("a red cookie never costs money", () => {
  for (let roll = 0; roll < 1; roll += 0.01) { const p = redPrize(roll, 100); if (p.kind === "sweet") expect(p.cash).toBeGreaterThan(0); }
});
test("the game uses no names of others, no gambling words, and credits the recorded voice", async () => {
  const all = await Promise.all([...new Bun.Glob("**/*").scanSync("src")].map(async (f) => [f, /\.(ts|css)$/.test(f) && !f.endsWith(".test.ts") ? await Bun.file(`src/${f}`).text() : ""]));
  const lines = [...Object.keys(STORY), ...BACK.map((_, i) => `back${i}`), ...Object.entries(EVENTS).flatMap(([id, l]) => l!.map((_, i) => `${id}${i}`)), ...THOUGHTS.map((_, i) => `t${i}`)];
  // Each recording belongs to a line or was made with VARCO, and the credits name both.
  expect(all.filter(([f]) => /\.(mp3|wav|ogg|m4a)$/.test(f)).map(([f]) => f).filter((f) => !f.startsWith("varco/") && !lines.some((id) => f === `voice/${id}.mp3`))).toEqual([]);
  for (const f of ["CREDITS.md", "public/licenses.txt"]) for (const maker of ["elevenlabs.io", "sound.varco.ai"]) expect(await Bun.file(f).text()).toContain(maker);
  for (const [f, text] of [...all, ["index.html", await Bun.file("index.html").text()], ["texts.json", await Bun.file("submission/texts.json").text()]]) expect([f, text.match(/big frosty|rudolph|tiktok|gifttok|monopoly|polar express|cookie monster|toy story|\bjackpot\b|casino|roulette|pages\.dev/i)?.[0]]).toEqual([f, undefined]);
});
test("every throwing tool can beat a boss in time", () => {
  const best = TOOLS[TOOLS.length - 1], tool = (id: string) => TOOLS.find((t) => t.id === id)!;
  // Hits per second times damage: even the first throwing tool needs less than the time he stays.
  for (const t of TOOLS.filter((t) => t.wait)) expect(BOSS.life / (bossHit(0, t, best) / t.wait!)).toBeLessThan(BOSS.stay);
  // The others: only the right tool works, and it is fast enough for four players, too.
  BOSSES.forEach(({ weak }, k) => {
    if (!weak) return;
    for (const t of TOOLS) expect(bossHit(k, t, best, 1) > 0).toBe(t.id === weak);
    const t = tool(weak);
    expect(bossLife(4) / ((bossHit(k, t, best, 1) / (t.wait ?? 1)) * 4)).toBeLessThan(BOSS.stay * 0.6);
    expect(bossLife(1) / (bossHit(k, t, best, 1) / (t.wait ?? 1))).toBeLessThan(BOSS.stay * 0.6);
  });
  expect([1, 2, 3, 4, 7, 9].map((n) => nextBoss([], n))).toEqual([-1, 2, 1, 0, 3, 5].map((k) => k));
  expect(nextBoss([0, 0, 0, 0, 0, 1], 9)).toBe(4);
});
test("old saves keep their tools and upgrades", () => {
  expect(moveTools(OLD_TOOLS, 4, 3, [1, 2, 3, 4, 0, 0])).toEqual({ owned: 6, tool: 5, levels: TOOLS.map((t) => ({ hands: 1, scissors: 2, saw: 3, deer: 4 })[t.id as string] ?? 0) });
  expect(moveTools(OLD_TOOLS, 9, 0, [0, 0, 0, 0, 0, 0])).toBe(null);
});
test("Santa only brings helper bonuses when you have helpers", () => {
  expect([0, 0.4, 0.6, 0.75, 0.99].map((r) => dropPrize(r, true))).toEqual(["power", "gold", "frenzy", "storm", "rush"]);
  expect(dropPrize(0.99, false)).toBe("storm");
});
test("the narrator answers what you do, waits between lines and never repeats himself", () => {
  const calm = { ...freshCounts(), ripped: 0, owned: 1, levels: TOOLS.map(() => 0), team: HELPERS.map(() => 0), train: HELPERS.map(() => 0), stands: STANDS.map(() => 0), cat: 0, played: 0, won: 0, cash: 0 } as Life, missed = { ...calm, missed: 1 };
  expect(remark(missed, calm, 5, new Set())).toBeUndefined();
  expect(remark(missed, calm, 15, new Set())?.id).toBe("missed0");
  expect(remark(calm, calm, 999, new Set())).toBeUndefined();
  const heard = new Set<string>(), far = { ...calm, ripped: 20_000 };
  for (let r; (r = remark(far, far, 60, heard)); ) { expect(heard.has(r.id)).toBe(false); heard.add(r.id); }
  expect(heard.size).toBeGreaterThan(5);
  const lines = [...Object.values(EVENTS).flat(), ...THOUGHTS.map(([, text]) => text)];
  expect(new Set(lines).size).toBe(lines.length);
});
test("buying many at once costs the same as one by one, and never more than you have", () => {
  for (const cash of [0, 500, 90_000, 4e9]) for (const it of stock({ ...fresh(), owned: 5, ripped: TOTAL, team: HELPERS.map((h, k) => (k < 3 ? h.max : 0)) }).filter((x) => x.next && !x.locked)) {
    expect(it.next!(0)).toBe(it.price);
    const lot = bulk(it, 100, cash);
    if (lot.price > cash) expect(lot).toEqual({ n: 1, price: it.price });
    const m = { ...fresh(), owned: 5, ripped: TOTAL, team: HELPERS.map((h, k) => (k < 3 ? h.max : 0)) };
    let sum = 0;
    for (let n = 0; n < lot.n; n++) { const same = stock(m).find((x) => x.id === it.id)!; expect(same).toBeDefined(); sum += same.price; take(m, it.id); }
    expect(sum).toBe(lot.price);
  }
});
test("every shape of a hole is worth the same as a round hole", () => {
  for (const t of TOOLS.filter((t) => t.wait)) for (const wide of [0.35, 0.6]) {
    let round = 0, shape = 0;
    for (let k = 0; k < 12; k++) {
      const a = new Side(), b = new Side(), x = 0.5 + Math.sin(k) * 0.02, y = 0.5 + Math.cos(k * 3) * 0.02;
      round += a.rip(x, y, x, y, wide);
      for (const cut of impact(t.id, x, y, wide, k / 12)) shape += b.rip(...cut);
    }
    expect(`${t.id} ${shape / round > 0.8 && shape / round < 1.3 ? "fits" : (shape / round).toFixed(2)}`).toBe(`${t.id} fits`);
  }
});
test("you do the work: helpers do less than a third of it", () => {
  expect(play(0.5).helped).toBeLessThan(0.33);
  expect(play(0.75).minutes).toBeGreaterThan(42);
});
