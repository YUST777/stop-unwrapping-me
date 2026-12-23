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
export type Tool = { id: "hands" | "scissors" | "saw" | "cane" | "bauble" | "deer" | "snow" | "fire" | "rocket" | "penguin" | "train" | "wand" | "sleigh" | "moon" | "globe"; name: string; about: string; price: number; power: number; width: number; speed: number; /** How far from the paper it works, in metres. */ range: number; wait?: number; /** Big tools also tear the sides next to the one they hit. */ sides?: number };
export const TOOLS: Tool[] = [
  { id: "hands", name: "Hands", about: "Free, and always with you", price: 0, power: 13, width: 1.25, speed: 11, range: 8 },
  { id: "scissors", name: "Scissors", about: "Cuts long strips", price: 100, power: 36, width: 1.8, speed: 14, range: 9 },
  { id: "saw", name: "Chainsaw", about: "Loud, wide and fast", price: 1000, power: 95, width: 2.6, speed: 17, range: 10 },
  { id: "cane", name: "Candy cane", about: "Flies out, hits, and comes back", price: 11e3, power: 250, width: 3.8, speed: 0, range: 16, wait: 0.36 },
  { id: "bauble", name: "Bauble bombs", about: "Throws the whole tree at it", price: 90e3, power: 650, width: 4.2, speed: 0, range: 18, wait: 0.4 },
  { id: "deer", name: "Reindeer", about: "Runs into the present, on purpose", price: 700e3, power: 1700, width: 4.6, speed: 0, range: 18, wait: 0.42 },
  { id: "snow", name: "Snow cannon", about: "Hold the mouse for a storm of snowballs", price: 5.5e6, power: 4400, width: 3.6, speed: 0, range: 20, wait: 0.15 },
  { id: "fire", name: "Fireplace", about: "A cosy fire, but it shoots", price: 42e6, power: 11500, width: 3.4, speed: 0, range: 18, wait: 0.12 },
  { id: "rocket", name: "Fireworks", about: "Hold the mouse. Regret nothing", price: 320e6, power: 30e3, width: 5.2, speed: 0, range: 24, wait: 0.26 },
  { id: "penguin", name: "Penguin cannon", about: "They volunteered", price: 2.8e9, power: 78e3, width: 5.6, speed: 0, range: 24, wait: 0.34 },
  { id: "train", name: "Toy train", about: "Drives through three sides", price: 25e9, power: 200e3, width: 7.4, speed: 0, range: 30, wait: 0.5, sides: 0.55 },
  { id: "wand", name: "Star wand", about: "Make a wish. Then duck", price: 220e9, power: 520e3, width: 7.8, speed: 0, range: 40, wait: 0.42, sides: 0.5 },
  { id: "sleigh", name: "Santa", about: "Lands on three sides at once", price: 2e12, power: 1.35e6, width: 9.5, speed: 0, range: 44, wait: 0.55, sides: 0.8 },
  { id: "moon", name: "Moon lasso", about: "Pulls the moon down. Sorry, sea", price: 10e12, power: 3.5e6, width: 10.5, speed: 0, range: 60, wait: 0.7, sides: 0.9 },
  { id: "globe", name: "Snow globe", about: "There is a black hole in it", price: 32e12, power: 9.2e6, width: 12, speed: 0, range: 60, wait: 0.75, sides: 1 },
];
/** Old paper is packed tighter the deeper you go. One layer needs this much power, and it pays that much more, too. */
export const TOUGH: [ripped: number, power: number][] = [[0, 1], [3000, 1], [10000, 1], [30000, 3.1], [100000, 25], [200000, 170], [350000, 5800], [500000, 370000], [650000, 5300000], [800000, 6800000], [900000, 11000000], [1000000, 19000000]];
/** Reads a value between two points. The values grow by factors, so it goes up smoothly. */
const between = (points: [number, number][], x: number) => {
  const i = Math.max(1, points.findIndex(([n]) => n >= x)), [a, p] = points[i - 1], [b, q] = points[i];
  return p * (q / p) ** ((x - a) / (b - a));
};
export const tough = (ripped: number) => between(TOUGH, ripped);
/** Saves from before the shop, or from before the later tools, get the money that they would have earned by now. */
export const backPay = (ripped: number) => between([[0, 1], [10000, 22000], [100000, 5e6], [200000, 120e6], [300000, 3.3e9], [400000, 140e9], [500000, 8.6e12], [600000, 49e12], [700000, 260e12], [800000, 420e12], [900000, 610e12], [1000000, 880e12]], ripped);
/** Levels never end. Each one adds a part, and at 10, 25, 50 and then every 50 there is a big jump. */
export const steps = (level: number, part: number, jump = 1.5) => (1 + level * part) * jump ** ([10, 25].filter((n) => level >= n).length + Math.floor(level / 50));
/** Paper squares that a job usually tears, because some of it is always gone already. */
const usual = (area: number, s: number) => Math.max(1, CELLS * CELLS * 0.6 * Math.min(1, area / (s * s)));
/** Power for one square of paper, so that `seconds` of work on `area` square metres is worth what it should be. */
export const each = (power: number, seconds: number, area: number, s: number) => (power * seconds) / usual(area, s);
/** Each of the first ten levels changes the tool in your hand: six new working parts, and four times a whole new coat. */
export const COATS = { 2: "Candy paint", 4: "Deep freeze", 7: "Solid gold", 10: "Northern lights" } as const;
const kit = (...p: [string, string, string, string, string, string]) => [p[0], COATS[2], p[1], COATS[4], p[2], p[3], COATS[7], p[4], p[5], COATS[10]];
export const PARTS: Record<Tool["id"], string[]> = {
  hands: kit("Steel knuckles", "Claws", "Armour plates", "Power core", "Wrist rockets", "Longer claws"),
  scissors: kit("Saw teeth", "Steel spine", "Longer tips", "Second blades", "Power bolt", "Rocket boost"),
  saw: kit("Wide bar", "Big exhausts", "Turbo", "Second blade", "Fuel tanks", "Front teeth"),
  cane: kit("Steel rings", "Spikes", "Second cane", "Sharp tip", "Power core", "Rocket boost"),
  bauble: kit("Muzzle brake", "Side barrels", "Scope", "Pressure tanks", "Cooling fins", "Turbo"),
  deer: kit("Steel muzzle", "Extra carrots", "Scope", "Fuel tanks", "Big exhausts", "Front teeth"),
  snow: kit("Steel rings", "Side barrels", "Frost tanks", "Scope", "Ice teeth", "Turbo"),
  fire: kit("Muzzle brake", "Side burners", "Gas tanks", "Cooling fins", "Big exhausts", "Turbo"),
  rocket: kit("Steel rings", "Side rockets", "Scope", "Top rockets", "Fuel tanks", "Front teeth"),
  penguin: kit("Muzzle brake", "Side barrels", "Scope", "Frost tanks", "Cooling fins", "Turbo"),
  train: kit("Snow plough", "Second chimney", "Big exhausts", "Headlight", "Steam tanks", "Steam whistles"),
  wand: kit("Steel rings", "Power core", "Star guard", "Second core", "Energy tanks", "Crystal crown"),
  sleigh: kit("Heavy rim", "Little bells", "Rubies", "Second rim", "Sound spikes", "Power ring"),
  moon: kit("Steel rings", "Side anchors", "Scope", "Gravity tanks", "Cooling fins", "Turbo"),
  globe: kit("Steel rings", "Crystal claws", "Power core", "Orbit ring", "Second orbit", "Crystal crown"),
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
export const BOSS = { every: 200, warn: 30, stay: 50, life: 13, prize: 0.3, takes: 0.1 };
/** Every boss but the first can be hurt by one tool only. */
export const BOSSES: { id: string; name: string; weak?: Tool["id"]; how: string; seconds: number }[] = [
  { id: "king", name: "King Krampus", how: "Throw anything at him", seconds: 1 },
  { id: "tree", name: "Mad Christmas Tree", weak: "saw", how: "Only the chainsaw cuts it", seconds: 0.62 },
  { id: "tangle", name: "The Tangle", weak: "scissors", how: "Only scissors cut the cable", seconds: 0.62 },
  { id: "golem", name: "Fire Golem", weak: "snow", how: "Only snow puts him out", seconds: 1 },
  { id: "frosty", name: "Big Frosty", weak: "fire", how: "Only fire melts him", seconds: 1 },
  { id: "nut", name: "Iron Nutcracker", weak: "rocket", how: "Only fireworks crack him", seconds: 1 },
];
const place = (id: Tool["id"]) => TOOLS.findIndex((t) => t.id === id);
/** The tool you need for a boss. King Krampus needs anything that flies. */
const needs = (i: number) => place(BOSSES[i].weak ?? "cane");
/** The next boss is one you have met least, and the newest of those. */
export const nextBoss = (met: number[], owned: number) => BOSSES.map((_, i) => i).filter((i) => owned > needs(i)).sort((a, b) => (met[a] ?? 0) - (met[b] ?? 0) || needs(b) - needs(a))[0] ?? -1;
/** Damage is counted in seconds. An old tool still works on the king, only slower, but the others laugh about the wrong tool. */
export function bossHit(k: number, tool: { id: Tool["id"]; wait?: number; power: number }, best: { power: number }, dt = 0) {
  const { weak, seconds } = BOSSES[k];
  if (weak && weak !== tool.id) return 0;
  return tool.wait ? tool.wait * (weak ? seconds : Math.max(0.3, Math.min(1, (tool.power / best.power) ** 0.25))) : dt * (weak ? seconds : 0.5);
}
/** Friends hit together, so he gets tougher, but less than twice as tough for two. */
export const bossLife = (players: number) => BOSS.life * (1 + 0.7 * (players - 1));
/** What a friend in your room already owns costs you half, so nobody stays behind. */
export const CATCH_UP = 0.5;

/** Saves from before the candy cane, the snow cannon and the train knew only these tools. */
export const OLD_TOOLS = ["hands", "scissors", "saw", "deer", "rocket", "sleigh"];
/** Finds the tools of an old save in today's list. New tools that sit before one you own are a present. */
export function moveTools(ids: string[], owned: number, tool: number, levels: number[]) {
  const now = (i: number) => TOOLS.findIndex((t) => t.id === ids[i]);
  if (ids.length !== levels.length || now(owned - 1) < 0 || now(tool) < 0) return null;
  return { owned: now(owned - 1) + 1, tool: now(tool), levels: TOOLS.map((t) => levels[ids.indexOf(t.id)] ?? 0) };
}
