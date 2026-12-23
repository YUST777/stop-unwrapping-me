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

/** Hand tools tear along your mouse. Tools with a wait throw something that tears a round hole. */
export type Tool = { id: "hands" | "scissors" | "saw" | "cane" | "deer" | "snow" | "rocket" | "train" | "sleigh"; name: string; price: number; power: number; width: number; speed: number; /** How far from the paper it works, in metres. */ range: number; wait?: number };
export const TOOLS: Tool[] = [
  { id: "hands", name: "Hands", price: 0, power: 0.4, width: 1.25, speed: 11, range: 8 },
  { id: "scissors", name: "Scissors", price: 120, power: 0.62, width: 1.8, speed: 14, range: 9 },
  { id: "saw", name: "Chainsaw", price: 1000, power: 0.85, width: 2.6, speed: 17, range: 10 },
  { id: "cane", name: "Candy cane", price: 4000, power: 1.05, width: 3.6, speed: 0, range: 14, wait: 0.45 },
  { id: "deer", name: "Reindeer", price: 11000, power: 1.45, width: 4.4, speed: 0, range: 14, wait: 0.5 },
  { id: "snow", name: "Snow cannon", price: 24000, power: 1.85, width: 3.4, speed: 0, range: 18, wait: 0.16 },
  { id: "rocket", name: "Fireworks", price: 36000, power: 2.15, width: 5, speed: 0, range: 20, wait: 0.28 },
  { id: "train", name: "Toy train", price: 74000, power: 2.65, width: 7, speed: 0, range: 26, wait: 0.7 },
  { id: "sleigh", name: "Santa", price: 120000, power: 3.3, width: 8.5, speed: 0, range: 40, wait: 0.9 },
];
/** The price of the next tool. Prizes are a part of it, so they feel right at any time of the game. */
export const goalPrice = (owned: number) => TOOLS[owned]?.price ?? 150_000;
export const LEVELS = 5;
/** A tool after some upgrades: a third stronger and a little wider each time. */
export const upgraded = (t: Tool, level: number): Tool => ({ ...t, power: t.power * 1.33 ** level, width: t.width * 1.05 ** level });
/** Upgrades cost a slice of the next tool, and each one costs more than the last. */
export const upgradePrice = (i: number, level: number) => Math.round(((TOOLS[i + 1]?.price ?? 450_000) * 0.07 * 1.55 ** level) / 5) * 5;

/** Helpers work by themselves. Power is a part of your best tool, turn is seconds per job, grow is how fast the price climbs. */
export type Helper = { id: "elf" | "snowman" | "bear"; name: string; max: number; price: number; grow: number; power: number; turn: number; about: string };
export const HELPERS: Helper[] = [
  { id: "elf", name: "Elf", max: 6, price: 60, grow: 3, power: 0.5, turn: 1.9, about: "Jumps up and slides down the paper" },
  { id: "snowman", name: "Snowman", max: 4, price: 2500, grow: 2.6, power: 0.5, turn: 2.2, about: "Throws snowballs that burst big holes" },
  { id: "bear", name: "Polar bear", max: 2, price: 24000, grow: 3.2, power: 0.6, turn: 2.8, about: "Five metres of claws" },
];
export const hirePrice = (h: Helper, hired: number) => Math.round((h.price * h.grow ** hired) / 10) * 10;

/** Layers removed by tearing this many fresh squares. Each layer pays one dollar, special paper pays more. */
export const layersFor = (cells: number, tool: Tool) => (cells / 4) * tool.power;
export const sideBonus = (tool: Tool) => 25 * tool.power;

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

/** Golden cookies: more money, faster helpers, a rain of cookies, whole sides in one swipe, or a small gift. */
export const BOOST = 3;
/** How long each bonus lasts. Two different ones work together, and the same one again adds its time. */
export const LASTS = { gold: 20, rush: 20, storm: 7, frenzy: 13, clot: 20, power: 25 };
export type Boost = keyof typeof LASTS;
export type Prize = { kind: "gold" | "rush" | "storm" | "frenzy" } | { kind: "luck"; cash: number };
export const cookiePrize = (roll: number, helpers: boolean, owned: number): Prize =>
  roll < 0.28 ? { kind: "gold" } : roll < 0.43 ? { kind: "storm" } : roll < 0.58 ? { kind: "frenzy" } : roll < 0.78 && helpers ? { kind: "rush" } : { kind: "luck", cash: Math.round((goalPrice(owned) * 0.1) / 10) * 10 };
/** What Santa drops from the sky. It is always good. */
export const dropPrize = (roll: number, helpers: boolean): Exclude<Boost, "clot"> => (roll < 0.35 ? "power" : roll < 0.55 ? "gold" : roll < 0.7 ? "frenzy" : roll < 0.85 || !helpers ? "storm" : "rush");

/** Red cookies come while the present is angry. More than half of them are good, but the bad ones hurt. */
export const redPrize = (roll: number, cash: number, owned: number): { kind: "jackpot" | "ruin"; cash: number } | { kind: "clot" } =>
  roll < 0.55 ? { kind: "jackpot", cash: Math.round((goalPrice(owned) * 0.3) / 10) * 10 } : roll < 0.8 ? { kind: "ruin", cash: Math.floor(cash * 0.15) } : { kind: "clot" };

/** From half of the layers on the present is angry: its paper pays more, but bad things happen more often. Cocoa calms it. */
export const ANGRY = { from: 500_000, pays: 1.25, calm: 240 };
export const cocoaPrice = (owned: number) => Math.round((goalPrice(owned) * 0.04) / 10) * 10;

/** Santa sits by the fire. Every meal makes him bigger, and he gives a gift that stays. */
export const SANTA = 10;
export const santaPrice = (level: number) => Math.round((150 * 2.1 ** level) / 10) * 10;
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
export const bossHit = (tool: Tool, best: Tool) => (tool.wait ?? 0) * Math.min(1, tool.power / best.power);

/** Saves from before the candy cane, the snow cannon and the train knew only these tools. */
export const OLD_TOOLS = ["hands", "scissors", "saw", "deer", "rocket", "sleigh"];
/** Finds the tools of an old save in today's list. New tools that sit before one you own are a present. */
export function moveTools(ids: string[], owned: number, tool: number, levels: number[]) {
  const now = (i: number) => TOOLS.findIndex((t) => t.id === ids[i]);
  if (ids.length !== levels.length || now(owned - 1) < 0 || now(tool) < 0) return null;
  return { owned: now(owned - 1) + 1, tool: now(tool), levels: TOOLS.map((t) => levels[ids.indexOf(t.id)] ?? 0) };
}
