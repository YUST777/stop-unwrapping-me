export const TOTAL = 1_000_000;
/** Width of the present in metres, when it is new and when one layer is left. */
export const BIG = 12, SMALL = 1.25;
/** The walls are a little lower than they are wide, so the box with its lid looks like a cube. */
export const WALL = 0.8;
export const sizeAt = (left: number) => SMALL + (BIG - SMALL) * Math.sqrt(left / TOTAL);
/** Paper is counted on a grid of CELLS x CELLS squares per side. */
export const CELLS = 24;
/** The rest of a side falls off by itself once this much is torn. */
export const DONE = 0.72;

/** Hand tools tear along your mouse. Tools with a wait throw something that tears round holes.
 *  Power is how many layers of new paper a tool takes in a second, at any size of the present, so a dearer tool is always the better one. */
export type Tool = { id: "hands" | "scissors" | "saw" | "cane" | "deer" | "snow" | "rocket" | "train" | "sleigh"; name: string; about: string; price: number; power: number; width: number; speed: number; /** How far from the paper it works, in metres. */ range: number; wait?: number; /** Big tools also tear the sides next to the one they hit. */ sides?: number };
export const TOOLS: Tool[] = [
  { id: "hands", name: "Hands", about: "Free, and always with you", price: 0, power: 13, width: 1.25, speed: 11, range: 8 },
  { id: "scissors", name: "Scissors", about: "Cuts long strips", price: 100, power: 36, width: 1.8, speed: 14, range: 9 },
  { id: "saw", name: "Chainsaw", about: "Loud, wide and fast", price: 1000, power: 95, width: 2.6, speed: 17, range: 10 },
  { id: "cane", name: "Candy cane", about: "Flies out, hits, and comes back", price: 15000, power: 255, width: 3.8, speed: 0, range: 16, wait: 0.36 },
  { id: "deer", name: "Reindeer", about: "Runs into the present, on purpose", price: 250000, power: 690, width: 4.6, speed: 0, range: 18, wait: 0.42 },
  { id: "snow", name: "Snow cannon", about: "Hold the mouse for a storm of snowballs", price: 4000000, power: 1860, width: 3.6, speed: 0, range: 20, wait: 0.15 },
  { id: "rocket", name: "Fireworks", about: "Hold the mouse. Regret nothing", price: 70000000, power: 5000, width: 5.2, speed: 0, range: 24, wait: 0.26 },
  { id: "train", name: "Toy train", about: "Drives through three sides", price: 1200000000, power: 13500, width: 7.4, speed: 0, range: 30, wait: 0.5, sides: 0.55 },
  { id: "sleigh", name: "Santa", about: "Lands on three sides at once", price: 20000000000, power: 36000, width: 9.5, speed: 0, range: 44, wait: 0.55, sides: 0.8 },
];
/** Old paper is packed tighter the deeper you go. One layer needs this much power, and it pays that much more, too. */
export const TOUGH: [ripped: number, power: number][] = [[0, 1], [3000, 1], [10000, 1], [30000, 2], [100000, 17], [200000, 42], [350000, 370], [500000, 1100], [650000, 31000], [800000, 190000], [900000, 190000], [1000000, 190000]];
/** Reads a value between two points. The values grow by factors, so it goes up smoothly. */
const between = (points: [number, number][], x: number) => {
  const i = Math.max(1, points.findIndex(([n]) => n >= x)), [a, p] = points[i - 1], [b, q] = points[i];
  return p * (q / p) ** ((x - a) / (b - a));
};
export const tough = (ripped: number) => between(TOUGH, ripped);
/** Saves from before the shop get the money that they would have earned by now. */
export const backPay = (ripped: number) => between([[0, 1], [10000, 20000], [100000, 940000], [200000, 11000000], [300000, 96000000], [400000, 660000000], [500000, 8100000000], [600000, 140000000000], [700000, 7200000000000], [800000, 77000000000000], [900000, 220000000000000], [1000000, 650000000000000]], ripped);
/** Levels never end. Each one adds a part, and at 10, 25, 50 and then every 50 there is a big jump. */
export const steps = (level: number, part: number, jump = 1.5) => (1 + level * part) * jump ** ([10, 25].filter((n) => level >= n).length + Math.floor(level / 50));
/** Paper squares that a job usually tears, because some of it is always gone already. */
const usual = (area: number, s: number) => Math.max(1, CELLS * CELLS * 0.6 * Math.min(1, area / (s * s)));
/** Power for one square of paper, so that `seconds` of work on `area` square metres is worth what it should be. */
export const each = (power: number, seconds: number, area: number, s: number) => (power * seconds) / usual(area, s);
/** Each of the first ten levels bolts a new part on the tool, and you see it in your hand. */
export const PARTS: Record<Tool["id"], string[]> = {
  hands: ["Golden knuckles", "Candy claws", "Snowflake badge", "Fairy lights", "Jingle bells", "Holly", "Golden armour", "Big ruby", "Wings", "Ring of stars"],
  scissors: ["Saw teeth", "Golden spine", "Longer tips", "Fairy lights", "Second blades", "Jingle bells", "Big ruby", "Holly", "Wings", "Ring of stars"],
  saw: ["Golden bar", "Big exhausts", "Fairy lights", "Second blade", "Turbo", "Jingle bells", "Cocoa tank", "Candy spikes", "Wings", "Ring of stars"],
  cane: ["Golden rings", "Candy spikes", "Fairy lights", "Star tip", "Jingle bells", "Second cane", "Holly", "Big ruby", "Wings", "Ring of stars"],
  deer: ["Golden muzzle", "Fairy lights", "Extra carrots", "Jingle bells", "Scope", "Cocoa tanks", "Holly", "Big exhausts", "Wings", "Candy spikes"],
  snow: ["Golden rings", "Ice spikes", "Fairy lights", "Side barrels", "Frost tanks", "Snowflake badge", "Scope", "Holly", "Wings", "Ring of stars"],
  rocket: ["Golden rings", "Side rockets", "Fairy lights", "Scope", "Candy spikes", "Top rockets", "Cocoa tanks", "Holly", "Wings", "Ring of stars"],
  train: ["Snow plough", "Fairy lights", "Second chimney", "Jingle bells", "Big exhausts", "Holly", "Star lamp", "Cocoa tanks", "Wings", "Ring of stars"],
  sleigh: ["Golden rim", "Little bells", "Fairy lights", "Snowflake badge", "Rubies", "Second rim", "Holly", "Candy spikes", "Wings", "Ring of stars"],
};
/** How much stronger a level makes a tool. Big jumps come at 5, 25 and every 50. */
export const leveled = (level: number) => 1.11 ** Math.min(level, 10) * (1 + Math.max(0, level - 10) * 0.06) * 1.2 ** ([5, 25].filter((n) => level >= n).length + Math.floor(level / 50));
/** A tool after some upgrades, for a present of this size. It rips wider and faster, too, so you feel it. */
export function upgraded(t: Tool, level: number, s: number) {
  const early = Math.min(level, 10), power = t.power * leveled(level), width = t.width * (1 + early * 0.05), speed = t.speed * (1 + early * 0.04), wait = t.wait && t.wait / (1 + early * 0.05), area = t.wait ? (Math.PI / 4) * width ** 2 * (1 + 2 * (t.sides ?? 0) ** 2) : width * speed * 0.15 + (Math.PI / 4) * width ** 2;
  return { ...t, power, width, speed, wait, each: each(power, wait ?? 0.25, area, s) };
}
export type Sharp = Pick<ReturnType<typeof upgraded>, "power" | "each">;
export const levelPrice = (i: number, level: number) => Math.round(Math.max(30, TOOLS[i].price * 0.12) * 1.45 ** level);

/** Helpers work by themselves. Power is a part of your best tool, turn is seconds per job, area is square metres per job, grow is how fast the price climbs. */
export type Helper = { id: "elf" | "snowman" | "bear"; name: string; max: number; price: number; grow: number; power: number; turn: number; about: string };
export const HELPERS: Helper[] = [
  { id: "elf", name: "Elf", max: 6, price: 60, grow: 3.6, power: 0.06, turn: 1.9, about: "Jumps up and slides down the paper" },
  { id: "snowman", name: "Snowman", max: 4, price: 9000, grow: 4.5, power: 0.05, turn: 2.2, about: "Throws snowballs that burst big holes" },
  { id: "bear", name: "Polar bear", max: 2, price: 2_500_000, grow: 9, power: 0.08, turn: 2.8, about: "Five metres of claws" },
];
/** How much paper one job of each helper covers. */
export const jobArea = (k: number, s: number) => [0.7 * s * 1.1, Math.PI * 1.5 ** 2, 3 * 0.9 * 4.5][k];
export const hirePrice = (h: Helper, hired: number) => Math.round((h.price * h.grow ** hired) / 10) * 10;

/** Power that reached the paper by tearing this many fresh squares. */
export const layersFor = (cells: number, t: Sharp) => cells * t.each;
export const sideBonus = (t: Sharp) => t.power * 0.12;

/** Which squares of one side are already torn. Positions and widths go from 0 to 1. */
export class Side {
  cells = new Uint8Array(CELLS * CELLS);
  torn = 0;
  /** Tears a strip and returns how many squares were still covered, so rubbing a hole pays nothing. */
  rip(x0: number, y0: number, x1: number, y1: number, width: number) {
    const dx = x1 - x0, dy = y1 - y0, len = dx * dx + dy * dy || 1;
    let fresh = 0;
    for (let j = 0; j < CELLS; j++) for (let i = 0; i < CELLS; i++) {
      const k = j * CELLS + i;
      if (this.cells[k]) continue;
      const x = (i + 0.5) / CELLS, y = (j + 0.5) / CELLS;
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / len));
      if (Math.hypot(x - x0 - dx * t, y - y0 - dy * t) > width / 2) continue;
      this.cells[k] = 1;
      fresh++;
    }
    this.torn += fresh;
    return fresh;
  }
  get part() { return this.torn / (CELLS * CELLS * DONE); }
  reset() { this.cells.fill(0); this.torn = 0; }
}

/** Prizes are a part of what you earned lately, so they feel right at any time of the game. */
export const prizeGoal = (perSecond: number) => Math.max(300, perSecond * 240);
/** Golden cookies: more money, faster helpers, a rain of cookies, whole sides in one swipe, or a small gift. */
export const BOOST = 3;
/** How long each bonus lasts. Two different ones work together, and the same one again adds its time. */
export const LASTS = { gold: 20, rush: 20, storm: 7, frenzy: 13, clot: 20, power: 25 };
export type Boost = keyof typeof LASTS;
export type Prize = { kind: "gold" | "rush" | "storm" | "frenzy" } | { kind: "luck"; cash: number };
export const cookiePrize = (roll: number, helpers: boolean, goal: number): Prize =>
  roll < 0.28 ? { kind: "gold" } : roll < 0.43 ? { kind: "storm" } : roll < 0.58 ? { kind: "frenzy" } : roll < 0.78 && helpers ? { kind: "rush" } : { kind: "luck", cash: Math.round(goal * 0.1) };
/** What Santa drops from the sky. It is always good. */
export const dropPrize = (roll: number, helpers: boolean): Exclude<Boost, "clot"> => (roll < 0.35 ? "power" : roll < 0.55 ? "gold" : roll < 0.7 ? "frenzy" : roll < 0.85 || !helpers ? "storm" : "rush");

/** Red cookies come while the present is angry. More than half of them are good, but the bad ones hurt. */
export const redPrize = (roll: number, cash: number, goal: number): { kind: "jackpot" | "ruin"; cash: number } | { kind: "clot" } =>
  roll < 0.55 ? { kind: "jackpot", cash: Math.round(goal * 0.3) } : roll < 0.8 ? { kind: "ruin", cash: Math.floor(cash * 0.15) } : { kind: "clot" };

/** From half of the layers on the present is angry: its paper pays more, but bad things happen more often. Cocoa calms it. */
export const ANGRY = { from: 500_000, pays: 1.25, calm: 240 };
export const cocoaPrice = (goal: number) => Math.round(goal * 0.04);

/** Santa sits by the fire. Every meal makes him bigger, and he gives a gift that stays. */
export const SANTA = 10;
export const santaPrice = (level: number) => Math.round((150 * 5 ** level) / 10) * 10;
export const GIFTS = [
  { name: "Gold dust", about: "all paper pays 6% more", step: 0.06 },
  { name: "Warm soup", about: "helpers work 8% faster", step: 0.08 },
  { name: "Cookie jar", about: "cookies come 8% sooner", step: 0.08 },
  { name: "Sharp mittens", about: "your tools rip 6% more", step: 0.06 },
];
/** How strong all gifts of one kind are together. */
export const gifted = (gifts: number[], kind: number) => 1 + (gifts[kind] ?? 0) * GIFTS[kind].step;

/** The mini boss. `life` is how many seconds of steady hits with your best tool he survives. */
export const BOSS = { every: 230, warn: 30, stay: 45, life: 13, prize: 0.3, takes: 0.1 };
/** Damage is counted in seconds, so an old tool still works, only slower. */
export const bossHit = (tool: { wait?: number; power: number }, best: { power: number }) => (tool.wait ?? 0) * Math.min(1, (tool.power / best.power) ** 0.25);

/** Saves from before the candy cane, the snow cannon and the train knew only these tools. */
export const OLD_TOOLS = ["hands", "scissors", "saw", "deer", "rocket", "sleigh"];
/** Finds the tools of an old save in today's list. New tools that sit before one you own are a present. */
export function moveTools(ids: string[], owned: number, tool: number, levels: number[]) {
  const now = (i: number) => TOOLS.findIndex((t) => t.id === ids[i]);
  if (ids.length !== levels.length || now(owned - 1) < 0 || now(tool) < 0) return null;
  return { owned: now(owned - 1) + 1, tool: now(tool), levels: TOOLS.map((t) => levels[ids.indexOf(t.id)] ?? 0) };
}
