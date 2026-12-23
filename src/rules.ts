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
export type Tool = { id: "hands" | "scissors" | "saw" | "deer" | "rocket" | "sleigh"; name: string; price: number; power: number; width: number; speed: number; /** How far from the paper it works, in metres. */ range: number; wait?: number };
export const TOOLS: Tool[] = [
  { id: "hands", name: "Hands", price: 0, power: 0.4, width: 1.25, speed: 11, range: 8 },
  { id: "scissors", name: "Scissors", price: 120, power: 0.62, width: 1.8, speed: 14, range: 9 },
  { id: "saw", name: "Chainsaw", price: 1000, power: 0.85, width: 2.6, speed: 17, range: 10 },
  { id: "deer", name: "Reindeer", price: 6000, power: 1.6, width: 4.4, speed: 0, range: 14, wait: 0.5 },
  { id: "rocket", name: "Fireworks", price: 32000, power: 2.15, width: 5, speed: 0, range: 20, wait: 0.28 },
  { id: "sleigh", name: "Santa", price: 105000, power: 3.3, width: 8.5, speed: 0, range: 40, wait: 0.9 },
];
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

/** Golden cookies: more money, faster helpers, or a small gift. */
export const BOOST = 3;
export type Prize = { kind: "gold" | "rush" } | { kind: "luck"; cash: number };
export const cookiePrize = (roll: number, helpers: boolean, owned: number): Prize =>
  roll < 0.4 ? { kind: "gold" } : roll < 0.7 && helpers ? { kind: "rush" } : { kind: "luck", cash: Math.round(((TOOLS[owned]?.price ?? 120_000) * 0.1) / 10) * 10 };
