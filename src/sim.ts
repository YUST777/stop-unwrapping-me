import { purr } from "./goals";
import { CELLS, HELPERS, LEVELS, Side, TOOLS, TOTAL, hirePrice, layersFor, sideBonus, sizeAt, upgradePrice, upgraded } from "./rules";

/** Plays the whole game with the speed of a relaxed person and tells when each tool was bought. */
export function play() {
  const side = new Side(), levels = TOOLS.map(() => 0), hired = HELPERS.map(() => 0), bought = [0];
  let left = TOTAL, cash = 0, time = 0, last = 0, wait = 0, owned = 1, x = 0, y = 0.05, way = 1;
  const trail: [left: number, seconds: number][] = [];
  while (left > 1 && time < 9000) {
    const i = owned - 1, t = upgraded(TOOLS[i], levels[i]), s = sizeAt(left);
    let cells: number;
    const before = time;
    if (t.wait) {
      // People aim at what is left, but not perfectly.
      time += Math.max(t.wait, 0.4);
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
    trail.push([left, time]);
    // Special paper pays more, and catching half of the golden cookies means x3 money for about 4% of the time.
    const purse = cash + gain * 1.25 * purr(true, 20 + (80 * (TOTAL - left)) / TOTAL);
    cash = purse;
    const next = HELPERS.findIndex((h, k) => hired[k] < h.max && cash >= hirePrice(h, hired[k]));
    if (owned < TOOLS.length && cash >= TOOLS[owned].price) (cash -= TOOLS[owned++].price, bought.push(Math.round(time)), x = 0, y = 0.05);
    else if (next >= 0) cash -= hirePrice(HELPERS[next], hired[next]++);
    else if (levels[i] < LEVELS && cash >= upgradePrice(i, levels[i])) cash -= upgradePrice(i, levels[i]++);
    if (cash < purse) (wait = Math.max(wait, time - last), last = time);
  }
  return { minutes: time / 60, bought, wait, trail };
}
