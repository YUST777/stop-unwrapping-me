/** How people play on Verse8: bun tools/plays.ts visits.json [more.json ...]
 * The files hold what verse8_gameserver answers for the collection `visits`: { "items": [...] }. */
import { readFileSync } from "node:fs";
import type { Sum } from "../src/visit";

type Visit = { who: string; at: number; sum: Sum };
const find = (v: any): any[] => (Array.isArray(v) ? (v[0]?.text && !v[0].sum ? v.flatMap((x) => find(JSON.parse(x.text))) : v) : find(v.items ?? v.documents ?? v.content ?? []));
const visits: Visit[] = process.argv.slice(2).flatMap((f) => find(JSON.parse(readFileSync(f, "utf8")))).map((r) => r.data ?? r).filter((r) => r.sum).map((r) => ({ who: r.who, at: r.at, sum: JSON.parse(r.sum) })).sort((a, b) => a.at - b.at);
if (!visits.length) throw new Error("No visits in these files yet.");
const min = (s = 0) => (s / 60).toFixed(1), mid = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1], pct = (n: number, of: number) => `${n} (${Math.round((n / of) * 100)}%)`;
const done = (s: Sum) => (s.left ?? 1e6) <= 1;
/** Nobody tells us why they leave. This is the best clue in what happened last. */
export function clue({ stage, ...s }: Sum) {
  if (done({ stage, ...s })) return "finished the game";
  if (stage === "opened") return s.error ? "error while loading" : "left while the game was loading";
  // Nothing is saved before the player presses play, and the loading may end after that.
  if (stage === "loaded" || stage === "pressed play") return "left in the intro";
  if (s.error) return "after an error";
  if ((s.fps ?? 60) < 22) return "slow picture";
  if (s.still > 60) return "walked away from the game";
  if (s.facts.boss) return `in the fight with ${s.facts.boss}`;
  if (s.facts.krampus) return "while Krampus was there";
  if (s.facts.wheel) return "in the shop";
  if ((s.played ?? 0) - (s.bought ?? s.started ?? 0) > 240) return "nothing new to buy for 4 minutes";
  return (s.played ?? 0) < 120 ? "in the first 2 minutes" : "no clear sign";
}
const people = Map.groupBy(visits, (v) => v.who), last = [...people.values()].map((v) => v.at(-1)!);
console.log(`${visits.length} visits by ${people.size} players, ${[...people.values()].filter((v) => v.length > 1).length} came back`);
const best = [...people.values()].map((v) => ({ stages: new Set(v.map((x) => x.sum.stage)), left: Math.min(...v.map((x) => x.sum.left ?? 1e6)) })), n = best.length;
console.log("\nHow far they came");
console.log(`  loaded   ${pct(best.filter((b) => [...b.stages].some((s) => s !== "opened")).length, n)}\n  started  ${pct(best.filter((b) => b.stages.has("playing")).length, n)}`);
for (const m of [999_999, 900_000, 750_000, 500_000, 250_000, 100_000, 10_000, 1]) {
  const times = visits.flatMap((v) => (v.sum.marks[m] !== undefined ? [v.sum.marks[m]] : []));
  console.log(`  ${m.toLocaleString("en-US").padStart(9)} left  ${pct(best.filter((b) => b.left <= m).length, n)}${times.length ? `, middle ${min(mid(times))} min, fastest ${min(Math.min(...times))}` : ""}`);
}
console.log("\nWhy they stopped (last visit of each player)");
for (const [why, v] of [...Map.groupBy(last, (v) => clue(v.sum))].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${pct(v.length, n)} ${why}, after ${min(mid(v.map((x) => x.sum.secs)))} min on the page, ${Math.round(mid(v.map((x) => x.sum.left ?? 1e6))).toLocaleString("en-US")} left`);
console.log("\nFirst bought (middle)");
const first = new Map<string, number[]>();
for (const v of visits) for (const [id, t] of Object.entries(v.sum.first)) if (!v.sum.started) first.set(id, [...(first.get(id) ?? []), t]);
for (const [id, t] of [...first].sort((a, b) => mid(a[1]) - mid(b[1]))) console.log(`  ${id.padEnd(12)} ${min(mid(t))} min, ${t.length} players`);
for (const phone of [true, false]) { const f = visits.filter((v) => v.sum.facts.phone === phone && v.sum.fps).map((v) => v.sum.fps!); if (f.length) console.log(`\n${phone ? "Phone" : "PC"}: ${f.length} visits, middle ${mid(f)} pictures per second, worst ${Math.min(...f)}`); }
const errors = Map.groupBy(visits.filter((v) => v.sum.error), (v) => v.sum.error!);
for (const [e, v] of errors) console.log(`\nError, ${v.length} visits: ${e}`);
console.log("\nThe newest visits");
for (const v of visits.slice(-15)) console.log(`  ${new Date(v.at).toISOString().slice(5, 16)} ${v.who.slice(0, 4)} ${v.sum.facts.phone ? "phone" : "PC"}${v.sum.facts.together ? " together" : ""}, ${min(v.sum.secs)} min, ${(v.sum.left ?? 1e6).toLocaleString("en-US")} left, ${clue(v.sum)}. Last: ${v.sum.last.slice(-2).join(" / ")}`);
