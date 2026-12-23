/** Finds how tough the paper must be, so that a simulated player needs the wanted time: bun tools/tune.ts [minutes]. Copy the result to TOUGH in src/rules.ts. */
import { TOTAL, TOUGH } from "../src/rules";
import { dollars } from "../src/shop";
import { play } from "../src/sim";

const minutes = Number(process.argv[2] ?? 45);
/** Slow at first, then a little faster all the time. */
const when = (ripped: number) => (ripped / TOTAL) ** (1 / 1.6) * minutes * 60;
for (let round = 0; round < 30; round++) {
  const { trail } = play(), at = (n: number) => trail.find(([left]) => left <= Math.max(1, TOTAL - n))?.[1] ?? 20_000;
  for (let i = 2; i < TOUGH.length; i++) {
    const real = at(TOUGH[i][0]) - at(TOUGH[i - 1][0]), want = when(TOUGH[i][0]) - when(TOUGH[i - 1][0]);
    TOUGH[i][1] = Math.max(TOUGH[i - 1][1], TOUGH[i][1] * Math.min(3, Math.max(0.33, want / real)) ** 0.5);
  }
}
const round2 = (n: number) => Number(n.toPrecision(2));
for (const t of TOUGH) t[1] = round2(t[1]);
console.log(JSON.stringify(TOUGH));
for (const work of [0.5, 0.3]) {
  const r = play(work);
  console.log(`\nRips ${work * 100}% of the time: ${r.minutes.toFixed(1)} min, ${r.buys.length} things bought, longest wait ${Math.round(r.wait)} s, helpers did ${Math.round(r.helped * 100)}%, money left ${dollars(r.cash)}`);
  console.log(`Tools at ${r.bought.map((b) => (b / 60).toFixed(1)).join(", ")} min. ${JSON.stringify({ ...r.mine, ups: r.mine.ups.size })}`);
  for (let k = 0; k < 10; k++) {
    const hi = TOTAL - k * 1e5, b = r.buys.filter((x) => x.left <= hi && x.left > hi - 1e5), a = r.trail.find(([l]) => l <= hi)!, z = r.trail.find(([l]) => l <= hi - 1e5) ?? r.trail.at(-1)!;
    console.log(`  ${k * 100}k: ${((z[1] - a[1]) / 60).toFixed(1)} min, ${b.length} buys, earned so far ${dollars(a[3])}`);
  }
}
