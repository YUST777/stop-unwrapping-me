/** Finds the balance: bun tools/tune.ts [minutes for the fastest player] [rounds]. It takes some minutes. Copy the result to TOOLS, TOUGH and PACE in src/rules.ts, then run tools/fastest.ts.
 *
 *  Three things set the pace, and each one is pulled by the wanted value divided by the simulated one, again and again:
 *  1. Prices decide when you get a weapon.
 *  2. TOUGH is so soft that even a relaxed player reaches the planned speed. So the paper almost never stops anybody.
 *  3. PACE is the planned speed. Everything above it counts only a little, so players who are ten times as strong finish nearly together. */
import { PACE, TOOLS, TOTAL, TOUGH, planned } from "../src/rules";
import { pick } from "../src/shop";
import { REAL, play, spam } from "../src/sim";

const want = Number(process.argv[2] ?? 42), rounds = Number(process.argv[3] ?? 16);
/** How much stronger than the planned speed a relaxed player is. */
const EASY = 1.4;
/** Minutes in a run of 45 at which each weapon should come. */
const WEAPONS = [0, 0.7, 1.9, 3.8, 6.4, 9.3, 12.3, 15.4, 18.6, 21.9, 25.3, 28.8, 32.4, 36.1, 39.9].map((t) => t / 45);
/** The part of the time they rip, how they shop, how often, how many things at once, and how many bonuses they catch. */
const PLAYERS = { lazy: [0.35, pick, 15, 3, 0.7], relaxed: [0.5, pick, 10, 3, 0.7], normal: [0.7, pick, 5, 3, 1], nonstop: [0.9, pick, 2, 3, 1], "only E": [1, pick, 0.3, 1, 2], "E and Q": [1, spam, 0.3, 1, 2] } as const;
const real = { ...REAL };
function run(who: keyof typeof PLAYERS) {
  const [work, shopper, look, many, bonus] = PLAYERS[who];
  Object.assign(REAL, { pays: real.pays * bonus, lively: real.lively * bonus });
  return play(work, undefined, shopper, look, many);
}
type Run = ReturnType<typeof play>;
const near = (x: number) => Math.min(3, Math.max(1 / 3, x)), at = (r: Run, i: number) => r.bought[i] / 60 / r.minutes;
for (let round = 0; round < rounds; round++) {
  const normal = run("normal"), fast = run("E and Q"), relaxed = run("relaxed"), step = round < rounds / 2 ? 0.7 : 0.5;
  // The first weapon keeps its low price, because the first minute has to be quick.
  for (let i = 2; i < TOOLS.length; i++) {
    if (!normal.bought[i] || !fast.bought[i]) { TOOLS[i].price = Math.max(TOOLS[i - 1].price * 2, TOOLS[i].price * 0.4); continue; }
    const gap = (r: Run) => (WEAPONS[i] - WEAPONS[i - 1]) / Math.max(0.002, at(r, i) - at(r, i - 1));
    const late = (WEAPONS[i] / at(normal, i)) ** 0.4 * (WEAPONS[i] / at(fast, i)) ** 0.6;
    TOOLS[i].price = Math.max(TOOLS[i - 1].price * 2, TOOLS[i].price * near(late ** 1.2 * Math.sqrt(gap(normal) * gap(fast)) ** 0.5) ** step);
  }
  for (let i = 2; i < TOUGH.length; i++) {
    const part = relaxed.trail.filter(([left]) => TOTAL - left >= TOUGH[i - 1][0] && TOTAL - left < TOUGH[i][0]);
    const strong = Math.exp(part.reduce((sum, [left, , , , rate]) => sum + Math.log(Math.max(1e-6, rate / planned(TOTAL - left))), 0) / Math.max(1, part.length));
    TOUGH[i][1] = Math.max(TOUGH[i - 1][1], TOUGH[i][1] * near(strong / EASY) ** step);
  }
  // No sudden walls: every point also moves towards the middle of its neighbours.
  for (let i = 3; i < TOUGH.length - 1; i++) TOUGH[i][1] = Math.max(TOUGH[i - 1][1], TOUGH[i][1] ** 0.6 * Math.sqrt(TOUGH[i - 1][1] * TOUGH[i + 1][1]) ** 0.4);
  PACE.minutes *= near(want / fast.minutes) ** 0.7;
}
const short = (n: number) => Number(n.toPrecision(2));
for (const t of TOOLS) t.price = short(t.price);
for (const t of TOUGH) t[1] = short(t[1]);
PACE.minutes = Math.round(PACE.minutes);
console.log(JSON.stringify({ PACE, prices: TOOLS.map((t) => t.price), TOUGH }));
for (const who of Object.keys(PLAYERS) as (keyof typeof PLAYERS)[]) { const r = run(who); console.log(`${who.padEnd(8)} ${r.minutes.toFixed(1)} min, longest wait ${Math.round(r.wait)} s, weapons at ${r.bought.map((s) => (s / 60).toFixed(1)).join(" ")}`); }
