import { CELLS, HELPERS, Side, TOOLS, TOTAL, each, jobArea, layersFor, sideBonus, sizeAt, tough, upgraded } from "./rules";
import { type Mine, fresh, perSecond, richer, stock, stronger, take, trained } from "./shop";

/** Plays the whole game like a relaxed person, who rips half of the time and looks around for the other half. It can also go on from a save. */
export function play(work = 0.5, from: { mine: Partial<Mine>; left: number; cash: number } = { mine: {}, left: TOTAL, cash: 0 }) {
  const m = { ...fresh(), ...from.mine }, side = new Side(), bought = [0], buys: { t: number; left: number; id: string; price: number }[] = [], trail: [left: number, seconds: number, cash: number, total: number][] = [];
  let { left, cash } = from, total = 0, time = 0, x = 0, y = 0.05, way = 1, shopIn = 0, hands = 0, helped = 0;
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
      const reach = Math.min(1, (6 * 0.25) / s), nx = Math.max(0, Math.min(1, x + reach * way));
      time += 0.25 / work;
      cells = side.rip(x, y % 1, nx, y % 1, t.width / s);
      if (nx === 0 || nx === 1) (way *= -1, y += (t.width / s) * 0.8);
      x = nx;
    }
    let gain = layersFor(cells, t) * much;
    if (side.part >= 1) (side.reset(), y = 0.05, gain += sideBonus(t) * much);
    hands += gain;
    HELPERS.forEach((h, k) => {
      const area = jobArea(k, s), torn = Math.min(CELLS * CELLS, (area / s ** 2) * CELLS * CELLS) * 0.6, got = m.team[k] * trained(m, k) * ((time - before) / h.turn) * torn * each(t.power * much, h.turn, area, s);
      gain += got;
      helped += got;
    });
    left -= gain / tough(m.ripped);
    // Special paper and golden cookies pay about half more.
    const earned = gain * 1.5 * richer(m) + perSecond(m) * (time - before);
    cash += earned;
    total += earned;
    trail.push([left, time, cash, total]);
    if ((shopIn -= time - before) > 0) continue;
    // Every few seconds a look at the shop, and then up to four things at once.
    shopIn = 6;
    for (let n = 0; n < 4; n++) {
      const can = stock(m).filter((it) => !it.locked && it.price <= cash), next = TOOLS[m.owned];
      // People save for a new tool when it is close, otherwise they buy the dearest thing they can.
      if (!can.length || (next && cash < next.price && cash > next.price * 0.45)) break;
      const it = can.find((c) => c.id === `tool${m.owned}`) ?? can.reduce((a, b) => (b.price > a.price ? b : a));
      if (it.id === `tool${m.owned}`) bought.push(Math.round(time));
      cash -= it.price;
      take(m, it.id);
      buys.push({ t: time, left, id: it.id, price: it.price });
    }
  }
  const gaps = buys.map((b, i) => b.t - (buys[i - 1]?.t ?? 0));
  return { minutes: time / 60, bought, wait: Math.max(...gaps, time - (buys.at(-1)?.t ?? 0)), trail, buys, mine: m, helped: helped / (helped + hands), cash };
}
