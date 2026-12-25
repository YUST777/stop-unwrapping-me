/** Looks for a way to break the balance: bun tools/fastest.ts [seconds] [seed]. Run a few seeds at once.
 *  Nobody can try every order of 1500 purchases. So this evolves players who never stop ripping, buy twice a second, catch many bonuses and only want to be fast. */
import { levelPrice } from "../src/rules";
import { type Item, type Mine, type pick, take, worth } from "../src/shop";
import { REAL, play } from "../src/sim";

const secs = Number(process.argv[2] ?? 60);
let seed = Number(process.argv[3] ?? 1) * 7919 + 1;
const random = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), bell = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(random() * Math.PI * 2);
const kind = (it: Item) => (it.id.startsWith("tool") ? 0 : it.in === 0 ? 1 : it.id.startsWith("hire") ? 2 : it.id.startsWith("train") ? 3 : 4);
/** How much they dislike levels, upgrades, helpers, school, the garden, new weapons and waiting, and if a new weapon always goes first. */
const shopper = (taste: number[]): typeof pick => (items, cash, m) => {
  const next = items.find((it) => it.id === `tool${m.owned}`), now = worth(m);
  if (taste[7] > 0 && next && next.price <= cash) return next;
  let best: Item | undefined, least = Infinity;
  for (const it of items) {
    if (it.locked || (it.in === 1 && it.place! < m.owned - 1)) continue;
    const then: Mine = { ...m, levels: [...m.levels], team: [...m.team], train: [...m.train], stands: [...m.stands], ups: new Set(m.ups) };
    take(then, it.id);
    let price = it.price;
    if (it === next) for (let k = 0; k < 6; k++) price += levelPrice(then.owned - 1, then.levels[then.owned - 1]++);
    const time = ((Math.exp(taste[6]) * Math.max(0, price - cash)) / now + price / Math.max(1e-9, worth(then) - now)) * Math.exp(it === next ? taste[5] : taste[kind(it)]);
    if (time < least) (least = time, best = it);
  }
  return best;
};
Object.assign(REAL, { pays: REAL.pays * 2, lively: REAL.lively * 1.4 });
const minutes = (taste: number[]) => play(1, undefined, shopper(taste), 0.5, 1).minutes;
let best = [0, 0, 0, 0, 0, 0, 0, 1], low = minutes(best);
const all = [low];
for (const end = performance.now() + secs * 1000; performance.now() < end; ) {
  const wild = all.length % 3 === 0, taste = best.map((v) => (wild ? bell() * 1.5 : v + (random() < 0.5 ? bell() * 0.6 : 0))), now = minutes(taste);
  all.push(now);
  if (now < low) (low = now, best = taste);
}
all.sort((a, b) => a - b);
console.log(`${all.length} players, fastest ${low.toFixed(1)} min, middle ${all[all.length >> 1].toFixed(1)} min`);
