/** Finds the balance: bun tools/tune.ts [minutes] [seconds to search] [seed]. Run a few seeds at once and copy the best result to TOOLS and TOUGH in src/rules.ts.
 *
 *  Two things set the pace. Prices decide when you get a weapon. TOUGH decides how fast the layers go, and it pays more where the paper is tougher, so the two hardly touch each other.
 *  1. Start: every price and every part of TOUGH moves by the wanted time divided by the simulated time, again and again.
 *  2. Search: an evolution strategy changes all numbers a little and keeps what lowers `miss`, for a relaxed, a normal and a nonstop player.
 *  The simulated player is fitted to a bot that plays the real game (REAL in src/sim.ts). Check a result with that bot, and put what is still off into LATE. */
import { TOOLS, TOTAL, TOUGH } from "../src/rules";
import { play } from "../src/sim";

const minutes = Number(process.argv[2] ?? 45), search = Number(process.argv[3] ?? 90) * 1000;
let seed = Number(process.argv[4] ?? 1);
const random = () => ((seed = (seed * 48271 + 11) % 2147483647) / 2147483647), bell = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(random() * Math.PI * 2);
/** Minutes at which a normal player gets each weapon: quick at first, then a new one about every three and a half minutes. */
const WEAPONS = [0, 0.7, 1.9, 3.8, 6.4, 9.3, 12.3, 15.4, 18.6, 21.9, 25.3, 28.8, 32.4, 36.1, 39.9].map((t) => (t / 45) * minutes);
/** The layers go slowly at first, then a little faster all the time. */
const layersAt = (ripped: number) => (ripped / TOTAL) ** (1 / 1.6) * minutes;
/** How many minutes later the real game was than the simulated one, for each weapon and for each 100,000 layers. */
const LATE = { weapons: [0, 0.3, 0.3, -0.2, 1.25, 1.4, 1, 0.3, 0.3, 0.35, 0.45, 0.25, 0.25, 0.05, -0.15], layers: [2.5, 3.5, 1.7, 1.55, 1.1, 0.4, -0.15, -0.75, -0.75, -1.15] };
const marks = Array.from({ length: 10 }, (_, k) => (k + 1) * 1e5);
type Run = ReturnType<typeof play>;
const when = (r: Run, ripped: number) => (r.trail.find(([left]) => TOTAL - left >= ripped - 2)?.[1] ?? r.minutes * 60) / 60;
const weapon = (r: Run, i: number) => (r.bought[i] ?? r.minutes * 60 + 600) / 60 + LATE.weapons[i], layers = (r: Run, k: number) => when(r, marks[k]) + LATE.layers[k];

type Set = number[];
const read = (): Set => [...TOOLS.slice(1).map((t) => Math.log(t.price)), ...TOUGH.slice(2).map((t) => Math.log(t[1]))];
const write = (s: Set) => {
  // A dearer weapon costs at least twice as much, and paper never gets softer.
  for (let i = 1; i < TOOLS.length; i++) TOOLS[i].price = Math.max(Math.exp(s[i - 1]), TOOLS[i - 1].price * 2);
  for (let i = 2; i < TOUGH.length; i++) TOUGH[i][1] = Math.max(Math.exp(s[TOOLS.length - 3 + i]), TOUGH[i - 1][1]);
};
/** The mean square of the minutes that a run is off, and a fine for a long time with nothing to buy. */
function miss() {
  const normal = play(0.7);
  let sum = 0;
  WEAPONS.forEach((t, i) => (sum += (weapon(normal, i) - t) ** 2));
  marks.forEach((m, k) => (sum += (layers(normal, k) - layersAt(m)) ** 2 * (k === 9 ? 3 : 1)));
  // The time between two weapons should be even, too, not only right on average.
  for (let i = 1; i < WEAPONS.length; i++) sum += (weapon(normal, i) - weapon(normal, i - 1) - WEAPONS[i] + WEAPONS[i - 1]) ** 2;
  if (sum > best * 1.3) return { sum, normal };
  for (const work of [0.5, 0.9]) sum += Math.max(0, Math.abs(layers(play(work), 9) - minutes) - minutes * 0.12) ** 2;
  return { sum: sum + Math.max(0, normal.wait - 30) / 5, normal };
}
let best = Infinity, keep = read();
for (let round = 0; round < 28; round++) {
  const r = play(0.7), pull = (want: number, real: number) => Math.log(Math.min(3, Math.max(0.33, want / Math.max(0.05, real)))), s = read();
  for (let i = 1; i < TOOLS.length; i++) s[i - 1] += 0.45 * pull(WEAPONS[i], weapon(r, i)) + 0.35 * pull(WEAPONS[i] - WEAPONS[i - 1], weapon(r, i) - weapon(r, i - 1));
  for (let i = 2; i < TOUGH.length; i++) {
    const [a, b] = [TOUGH[i - 1][0], TOUGH[i][0]], late = (n: number) => (n < 1e5 ? (n / 1e5) * LATE.layers[0] : LATE.layers[Math.round(n / 1e5) - 1]);
    s[TOOLS.length - 3 + i] += 0.6 * pull(layersAt(b) - layersAt(a), when(r, b) + late(b) - when(r, a) - late(a));
  }
  const now = miss();
  if (now.sum < best) (best = now.sum, keep = read());
  write(s);
}
const first = best;
let step = 0.12, tries = 0;
for (const end = performance.now() + search; performance.now() < end; tries++) {
  // Change a few numbers at a time. After a success the steps grow, after a failure they shrink.
  write(keep.map((v) => v + (random() < 0.25 ? bell() * step : 0)));
  const now = miss();
  if (now.sum < best) (best = now.sum, keep = read(), step = Math.min(0.3, step * 1.5));
  else step = Math.max(0.015, step * 0.93);
}
write(keep);
const short = (n: number) => Number(n.toPrecision(2));
for (const t of TOOLS) t.price = short(t.price);
for (const t of TOUGH) t[1] = short(t[1]);
const end = miss();
console.log(JSON.stringify({ miss: +end.sum.toFixed(2), first: +first.toFixed(2), tries, prices: TOOLS.map((t) => t.price), tough: TOUGH }));
for (const work of [0.5, 0.7, 0.9]) {
  const r = play(work);
  console.log(`rips ${work * 100}%: ${(r.minutes + LATE.layers[9]).toFixed(1)} min, longest wait ${Math.round(r.wait)} s, helpers ${Math.round(r.helped * 100)}% | weapons ${r.bought.map((_, i) => weapon(r, i).toFixed(1)).join(" ")} | layers ${marks.map((_, k) => layers(r, k).toFixed(1)).join(" ")}`);
}
