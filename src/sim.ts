import { CELLS, HELPERS, PACE, Side, TOOLS, TOTAL, braced, each, layersFor, sideBonus, sizeAt, tough, upgraded } from "./rules";
import { type Mine, fresh, perSecond, pick, richer, stock, stronger, take, trained } from "./shop";

/** What the maths leaves out, fitted to full runs of the real game by a bot (tools/tune.ts says how).
 *  `reach`: metres a hand tool tears in a second. `lively`: ragged edges and trophies that tear and lift a bit more. `pays`: special paper and golden cookies. */
export const REAL = { reach: 6, lively: 1.3, pays: 1.8 };

/** Presses E and Q all the time: the next weapon, else a better one, else what the shop advises. */
export const spam: typeof pick = (items, cash, m) => [m.owned, m.owned - 1].map((i) => items.find((it) => it.id === `tool${i}`)).find((it) => it && it.price <= cash) ?? pick(items, cash, m);
/** Plays the whole game like a relaxed person, who rips half of the time and looks around for the other half. It can also go on from a save. */
export function play(work = 0.5, from: { mine: Partial<Mine>; left: number; cash: number } = { mine: {}, left: TOTAL, cash: 0 }, shopper: typeof pick = pick, /** Seconds between two looks at the shop, and how many things at once. */ look = 6, many = 4) {
  const m = { ...fresh(), ...from.mine }, side = new Side(), bought = [0], buys: { t: number; left: number; id: string; price: number }[] = [], trail: [left: number, seconds: number, cash: number, total: number, rate: number][] = [];
  let { left, cash } = from, total = 0, time = 0, x = 0, y = 0.05, way = 1, shopIn = 0, hands = 0, helped = 0, rate = 0;
  while (left > 1 && time < 20_000) {
    m.ripped = TOTAL - left;
    // About 140 trophies come evenly, the first ones faster.
    m.won = Math.floor(140 * Math.sqrt(m.ripped / TOTAL));
    const s = sizeAt(left), i = m.owned - 1, much = stronger(m), t = upgraded(TOOLS[i], m.levels[i], s), before = time;
    let cells: number;
    if (t.wait) {
      time += t.wait / work;
      cells = side.rip(((x += 0.37) % 1), ((y += 0.23) % 1), x % 1, y % 1, t.width / s) * (1 + 2 * (t.sides ?? 0) ** 2);
    } else {
      const reach = Math.min(1, (REAL.reach * 0.25) / s), nx = Math.max(0, Math.min(1, x + reach * way));
      time += 0.25 / work;
      cells = side.rip(x, y % 1, nx, y % 1, t.width / s);
      if (nx === 0 || nx === 1) (way *= -1, y += (t.width / s) * 0.8);
      x = nx;
    }
    let gain = layersFor(cells, t) * much * REAL.lively;
    if (side.part >= 1) (side.reset(), y = 0.05, gain += sideBonus(t) * much);
    hands += gain;
    HELPERS.forEach((h, k) => {
      const area = h.area(s), torn = Math.min(CELLS * CELLS, (area / s ** 2) * CELLS * CELLS) * 0.6, got = m.team[k] * trained(m, k) * ((time - before) / h.turn) * torn * each(t.power * much, h.turn, area, s);
      gain += got;
      helped += got;
    });
    const raw = gain / tough(m.ripped), dt = time - before;
    rate += (raw / dt - rate) * (1 - Math.exp(-dt / PACE.over));
    gain *= braced(rate, m.ripped);
    left -= gain / tough(m.ripped);
    // Special paper and golden cookies pay about half more.
    const earned = gain * REAL.pays * richer(m) + perSecond(m) * (time - before);
    cash += earned;
    total += earned;
    trail.push([left, time, cash, total, rate]);
    if ((shopIn -= time - before) > 0) continue;
    // Every few seconds a look at the shop, and then up to four things at once.
    shopIn = look;
    for (let n = 0; n < many; n++) {
      const it = shopper(stock(m), cash, m);
      if (!it || it.price > cash) break;
      if (it.id === `tool${m.owned}`) bought.push(Math.round(time));
      cash -= it.price;
      take(m, it.id);
      buys.push({ t: time, left, id: it.id, price: it.price });
    }
  }
  const gaps = buys.map((b, i) => b.t - (buys[i - 1]?.t ?? 0));
  return { minutes: time / 60, bought, wait: Math.max(...gaps, time - (buys.at(-1)?.t ?? 0)), trail, buys, mine: m, helped: helped / (helped + hands), cash };
}
