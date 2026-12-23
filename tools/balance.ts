/** Compares a real run with the simulated player: bun tools/balance.ts [playlogs/run.jsonl] */
import { readFileSync, readdirSync } from "node:fs";
import type { Line } from "../src/record";
import { TOOLS, TOTAL } from "../src/rules";
import { play } from "../src/sim";

const file = process.argv[2] ?? readdirSync("playlogs").filter((f) => !f.startsWith("test-")).sort().map((f) => `playlogs/${f}`).at(-1);
if (!file) throw new Error("No play logs yet. Play on the dev server first.");
const lines = readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l) as Line);
const samples = lines.filter((l) => "real" in l), events = lines.filter((l) => "what" in l), first = lines[0], end = lines[lines.length - 1], sim = play();
if (!samples.length) throw new Error("This log is shorter than a few seconds.");
const min = (s: number) => (s / 60).toFixed(1), sum = (f: (l: (typeof samples)[number]) => number) => samples.reduce((n, l) => n + f(l), 0), of = (what: string) => events.filter((e) => e.what === what);
const simAt = (left: number) => sim.trail.find(([l]) => l <= left)?.[1] ?? sim.minutes * 60, real = sum((l) => l.real), gone = first.left - end.left;

console.log(`${file}\nPlayed ${min(end.t - first.t)} min, from ${first.left.toLocaleString("en-US")} to ${end.left.toLocaleString("en-US")} layers left (${((1 - end.left / TOTAL) * 100).toFixed(1)}% done)`);
console.log(`The simulated player needs ${min(simAt(end.left) - simAt(first.left))} min for the same part, ${sim.minutes.toFixed(1)} min for a full run`);
console.log("\nTool bought at (you / simulated)");
for (const e of of("tools")) console.log(`  ${TOOLS[+e.to - 1]?.name.padEnd(10)} ${min(e.t)} / ${min(sim.bought[+e.to - 1] ?? 0)} min`);
// Buying anything is a step forward. Long gaps are where the game drags.
const buys = events.filter((e) => ["tools", "levels", "team", "kitten", "chair"].includes(e.what)), stops = [first, ...buys, end];
const gaps = stops.slice(1).map((b, i) => ({ from: stops[i].t, long: b.t - stops[i].t, left: stops[i].left })).sort((a, b) => b.long - a.long);
console.log(`\n${buys.length} things bought. Longest waits (simulated: ${Math.round(sim.wait)} s)`);
for (const g of gaps.slice(0, 3)) console.log(`  ${Math.round(g.long)} s, from minute ${min(g.from)}, ${g.left.toLocaleString("en-US")} left`);
const helped = sum((l) => l.helped), use = new Map<string, number>();
for (const l of samples) use.set(l.tool, (use.get(l.tool) ?? 0) + l.real);
console.log(`\nHelpers ripped ${gone > 0 ? Math.round((helped / gone) * 100) : 0}% of the layers`);
console.log(`Mouse held ${Math.round((sum((l) => l.hold) / real) * 100)}% of the time, wheel open ${Math.round((sum((l) => l.wheel) / real) * 100)}%`);
console.log(`Time per tool: ${[...use].map(([k, s]) => `${k} ${min(s)}`).join(", ")} min`);
console.log(`Golden cookies: ${of("cookie").filter((e) => e.to).length} came, ${of("cookies").length} caught. Krampus: came ${of("krampus").filter((e) => e.to).length}, beaten ${of("beaten").length}. Achievements ${of("goals").length}`);
// Nothing held and nothing moved: the player looked away, so this time says little about the balance.
const away = samples.reduce((n, l, i) => { const b = samples[i - 1]; return n + (b && !l.hold && !l.wheel && l.x === b.x && l.z === b.z && l.yaw === b.yaw && l.pitch === b.pitch ? l.real : 0); }, 0);
console.log(`Standing still without touching anything: ${min(away)} min`);
const clicks = of("pointerdown").length, rewards = of("reward"), names = new Map<string, number>();
for (const e of rewards) { const n = String(e.to).replace(/[+$x\d.,]+/g, "").trim() || "money"; names.set(n, (names.get(n) ?? 0) + 1); }
console.log(`Clicks: ${clicks}, ${Math.round(clicks / (real / 60))} a minute. Rewards seen: ${[...names].map(([k, n]) => `${k} ${n}x`).join(", ") || "none"}`);
for (const [key, name] of [["KeyB", "BORING"], ["KeyG", "FUN"]]) for (const e of of("keydown").filter((e) => e.to === key)) console.log(`${name} at minute ${min(e.t)}, ${e.left.toLocaleString("en-US")} left, $${e.cash.toLocaleString("en-US")}`);
const fps = samples.map((l) => l.fps).sort((a, b) => a - b);
console.log(`Frames per second: middle ${fps[fps.length >> 1]}, worst ${fps[0]}`);
