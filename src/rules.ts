export const TOTAL = 1_000_000;
/** Width of the present in metres, when it is new and when one layer is left. */
export const BIG = 12, SMALL = 1.25;
/** The walls are a little lower than they are wide, so the box with its lid looks like a cube. */
export const WALL = 0.8;
export const sizeAt = (left: number) => SMALL + (BIG - SMALL) * Math.sqrt(left / TOTAL);
/** Paper is counted on a grid of CELLS x CELLS squares per side. */
export const CELLS = 24;
/** The rest of a side falls off by itself once this much is torn. */
export const DONE = 0.58;

/** Hand tools tear along your mouse. Tools with a wait throw something that tears round holes.
 *  Power is how many layers of new paper a tool takes in a second, at any size of the present, so a dearer tool is always the better one. */
export type Tool = { id: "hands" | "scissors" | "saw" | "cane" | "bauble" | "deer" | "snow" | "fire" | "rocket" | "penguin" | "train" | "wand" | "sleigh" | "moon" | "globe"; name: string; about: string; price: number; power: number; width: number; speed: number; /** How far from the paper it works, in metres. */ range: number; wait?: number; /** Big tools also tear the sides next to the one they hit. */ sides?: number };
export const TOOLS: Tool[] = [
  { id: "hands", name: "Hands", about: "Free, and always with you", price: 0, power: 13, width: 1.25, speed: 11, range: 8 },
  { id: "scissors", name: "Scissors", about: "Cuts long strips", price: 440, power: 36, width: 1.8, speed: 14, range: 9 },
  { id: "saw", name: "Chainsaw", about: "Loud, wide and fast", price: 3500, power: 95, width: 2.6, speed: 17, range: 10 },
  { id: "cane", name: "Candy cane", about: "Flies out, hits, and comes back", price: 16e3, power: 250, width: 3.8, speed: 0, range: 16, wait: 0.36 },
  { id: "bauble", name: "Bauble bombs", about: "Throws the whole tree at it", price: 95e3, power: 650, width: 4.2, speed: 0, range: 18, wait: 0.4 },
  { id: "deer", name: "Reindeer", about: "Runs into the present, on purpose", price: 480e3, power: 1700, width: 4.6, speed: 0, range: 18, wait: 0.42 },
  { id: "snow", name: "Snow cannon", about: "Hold the mouse for a storm of snowballs", price: 2.6e6, power: 4400, width: 3.6, speed: 0, range: 20, wait: 0.15 },
  { id: "fire", name: "Fireplace", about: "A cosy fire, but it shoots", price: 22e6, power: 11500, width: 3.4, speed: 0, range: 18, wait: 0.12 },
  { id: "rocket", name: "Fireworks", about: "Hold the mouse. Regret nothing", price: 110e6, power: 30e3, width: 5.2, speed: 0, range: 24, wait: 0.26 },
  { id: "penguin", name: "Penguin cannon", about: "They volunteered", price: 750e6, power: 78e3, width: 5.6, speed: 0, range: 24, wait: 0.34 },
  { id: "train", name: "Toy train", about: "Drives through three sides", price: 4.4e9, power: 200e3, width: 7.4, speed: 0, range: 30, wait: 0.5, sides: 0.55 },
  { id: "wand", name: "Star wand", about: "Make a wish. Then duck", price: 37e9, power: 520e3, width: 7.8, speed: 0, range: 40, wait: 0.42, sides: 0.5 },
  { id: "sleigh", name: "Santa", about: "Lands on three sides at once", price: 290e9, power: 1.35e6, width: 9.5, speed: 0, range: 44, wait: 0.55, sides: 0.8 },
  { id: "moon", name: "Moon lasso", about: "Pulls the moon down. Sorry, sea", price: 1.6e12, power: 3.5e6, width: 10.5, speed: 0, range: 60, wait: 0.7, sides: 0.9 },
  { id: "globe", name: "Snow globe", about: "There is a black hole in it", price: 6e12, power: 9.2e6, width: 12, speed: 0, range: 60, wait: 0.75, sides: 1 },
];
/** Old paper is packed tighter the deeper you go. One layer needs this much power, and it pays that much more, too. */
export const TOUGH: [ripped: number, power: number][] = [[0, 1], [3000, 1], [10000, 1], [30000, 2.8], [100000, 25], [200000, 150], [300000, 730], [400000, 3300], [500000, 12000], [600000, 41000], [700000, 150000], [800000, 460000], [900000, 1300000], [1000000, 3800000]];
/** Reads a value between two points. The values grow by factors, so it goes up smoothly. */
const between = (points: [number, number][], x: number) => {
  const i = Math.max(1, points.findIndex(([n]) => n >= x)), [a, p] = points[i - 1], [b, q] = points[i];
  return p * (q / p) ** ((x - a) / (b - a));
};
/** The paper braces itself. When you are slower than planned at this depth, it gets up to `help` times easier. When you rip faster, less and less of the extra counts, and never more than `top` times the planned speed.
 *  So no trick, no quick buyer and no bonus can finish a run in less than minutes / top. Without this, money buys power, power makes money, and the game is over in minutes. */
export const PACE = { minutes: 61, curve: 1.6, top: 1.6, bend: 0.5, help: 1.5, over: 8 };
/** Layers per second that are planned at this depth. */
export const planned = (ripped: number) => ((TOTAL * PACE.curve) / (PACE.minutes * 60)) * Math.max(0.0005, ripped / TOTAL) ** (1 - 1 / PACE.curve);
/** What counts of something that is `strong` times as much as planned. */
const calmed = (strong: number) => (strong <= 1 ? 1 : (1 + (PACE.top - 1) * (1 - strong ** -PACE.bend)) / strong);
/** The part of your work that counts, when all your work together would take off `rate` layers per second. */
export const braced = (rate: number, ripped: number) => { const strong = rate / planned(ripped); return strong < 1 ? Math.min(PACE.help, strong ** -0.5) : calmed(strong); };
/** The garden may earn about as much as your hands. Else it doubles and doubles, and buys everything by itself. `rich` is what every dollar is multiplied with. */
export const tended = (earns: number, ripped: number, rich: number) => calmed(earns / (planned(ripped) * tough(ripped) * rich * GARDEN));
/** What a layer of the planned speed pays a usual player, with golden cookies and special paper. */
const GARDEN = 4;
export const tough = (ripped: number) => between(TOUGH, ripped);
/** Saves from before the shop, or from before the later tools, get the money that they would have earned by now. */
export const backPay = (ripped: number) => between([[0, 1], [10000, 23000], [100000, 5.9e6], [200000, 220e6], [300000, 6.9e9], [400000, 290e9], [500000, 20e12], [600000, 180e12], [700000, 400e12], [800000, 700e12], [900000, 1.1e15], [1000000, 1.9e15]], ripped);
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

/** Helpers follow you: they are fast while you work, and doze off when you stop for this many seconds. So the game never plays itself. */
export const NAP = { after: 6, speed: 0.1 };
/** Power is a part of your best tool, turn is seconds per job, area is square metres per job, grow is how fast the price climbs. */
export type Helper = { id: "elf" | "flyer" | "snowman" | "ginger" | "broom" | "bear" | "owl" | "robot" | "ghost" | "fairy" | "gnome" | "dragon" | "yeti"; name: string; max: number; price: number; grow: number; power: number; turn: number; about: string; /** Square metres of paper in one job, on a present of this size. */ area: (s: number) => number };
export const HELPERS: Helper[] = [
  { id: "elf", name: "Elf", max: 6, price: 60, grow: 3.6, power: 0.009, turn: 1.9, about: "Slides down the paper", area: (s) => 0.7 * s * 1.1 },
  { id: "flyer", name: "Scissor swarm", max: 3, price: 900, grow: 4.5, power: 0.0045, turn: 2.6, about: "Sixteen tiny flying scissors", area: () => 4.6 },
  { id: "snowman", name: "Snowman", max: 4, price: 9000, grow: 4.5, power: 0.0075, turn: 2.2, about: "Throws snowballs", area: () => Math.PI * 1.5 ** 2 },
  { id: "ginger", name: "Gingerbread man", max: 3, price: 70e3, grow: 4.5, power: 0.0045, turn: 2.4, about: "Runs up the wall", area: () => 6 },
  { id: "broom", name: "Broom patrol", max: 2, price: 500e3, grow: 6, power: 0.0053, turn: 2.8, about: "Tiny brooms in a row", area: () => 11 },
  { id: "bear", name: "Polar bear", max: 2, price: 3e6, grow: 8, power: 0.012, turn: 2.8, about: "Five metres of claws", area: () => 3 * 0.9 * 4.5 },
  { id: "owl", name: "Snow owl", max: 2, price: 22e6, grow: 7, power: 0.0053, turn: 2.6, about: "Dives past the paper", area: () => 9 },
  { id: "robot", name: "Tin robot", max: 2, price: 160e6, grow: 7, power: 0.006, turn: 3, about: "Drills a straight road", area: () => 9 },
  { id: "ghost", name: "Christmas ghost", max: 2, price: 1.3e9, grow: 7, power: 0.006, turn: 3, about: "Spins round holes", area: () => 14 },
  { id: "fairy", name: "Sugar fairies", max: 2, price: 10e9, grow: 7, power: 0.006, turn: 3, about: "A cloud of them draws stars", area: () => 8.5 },
  { id: "gnome", name: "Gnome wizard", max: 2, price: 80e9, grow: 7, power: 0.0067, turn: 2.8, about: "Throws lightning", area: () => 10 },
  { id: "dragon", name: "Baby dragon", max: 1, price: 600e9, grow: 7, power: 0.0105, turn: 3, about: "Only a small fire", area: () => 7 },
  { id: "yeti", name: "Yeti", max: 1, price: 4e12, grow: 7, power: 0.012, turn: 2.6, about: "Two fists, two holes", area: () => 13 },
];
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

/** Every thrown thing leaves its own hole. A stroke goes from one place to another with a round brush, all in parts of the hole's width. */
export type Stroke = [x0: number, y0: number, x1: number, y1: number, width: number];
const ring = (n: number, r: number, w: number, turn = 0): Stroke[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2, x = Math.cos(a) * r, y = Math.sin(a) * r; return [x, y, x, y, w]; });
const rays = (n: number, from: number, to: number, w: number, turn = 0): Stroke[] => Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return [Math.cos(a) * from, Math.sin(a) * from, Math.cos(a) * to, Math.sin(a) * to, w]; });
const spiral = (turn: number): Stroke[] => Array.from({ length: 5 }, (_, i) => { const p = (k: number) => [Math.cos(turn + k * 0.5) * k * 0.115, Math.sin(turn + k * 0.5) * k * 0.115]; return [...p(i), ...p(i + 1), 0.26 - i * 0.035] as Stroke; });
const SHAPES: Partial<Record<Tool["id"], Stroke[]>> = {
  // A hook with a long stick.
  cane: [[-0.12, -0.55, -0.12, 0.25, 0.3], [-0.12, 0.25, 0.02, 0.45, 0.3], [0.02, 0.45, 0.24, 0.45, 0.3], [0.24, 0.45, 0.36, 0.22, 0.3]],
  // One big hole and the splinters around it.
  bauble: [[0, 0, 0, 0, 0.62], ...ring(7, 0.52, 0.2)],
  // Two antlers over two hooves.
  deer: [[-0.1, -0.05, -0.38, 0.4, 0.2], [-0.24, 0.18, -0.52, 0.2, 0.16], [0.1, -0.05, 0.38, 0.4, 0.2], [0.24, 0.18, 0.52, 0.2, 0.16], [0, -0.1, 0, -0.1, 0.46], [-0.26, -0.48, -0.26, -0.4, 0.26], [0.26, -0.48, 0.26, -0.4, 0.26]],
  // A splash with drops that run down.
  snow: [[0, 0.1, 0, 0.1, 0.66], [-0.36, 0.34, -0.36, 0.34, 0.22], [0.42, 0.22, 0.42, 0.22, 0.18], [-0.22, 0, -0.22, -0.45, 0.15], [0.05, 0, 0.05, -0.6, 0.15], [0.27, 0, 0.27, -0.36, 0.13]],
  // A flame that burns upward.
  fire: [[0, -0.18, 0, -0.18, 0.62], [0, 0, 0.06, 0.5, 0.28], [-0.2, -0.1, -0.3, 0.3, 0.2], [0.22, -0.1, 0.34, 0.24, 0.18], [-0.14, 0.62, -0.14, 0.62, 0.1], [0.3, 0.52, 0.3, 0.52, 0.09]],
  // An exploding star.
  rocket: [[0, 0, 0, 0, 0.36], ...rays(9, 0.1, 0.56, 0.12), ...ring(9, 0.66, 0.11, 0.35)],
  // A belly, two wings and two feet.
  penguin: [[0, -0.16, 0, 0.18, 0.56], [0, 0.42, 0, 0.42, 0.34], [-0.24, 0.16, -0.52, -0.16, 0.17], [0.24, 0.16, 0.52, -0.16, 0.17], [-0.16, -0.5, -0.26, -0.56, 0.17], [0.16, -0.5, 0.26, -0.56, 0.17]],
  // Rails.
  train: [[-0.85, 0.2, 0.85, 0.2, 0.2], [-0.85, -0.2, 0.85, -0.2, 0.2], ...[-0.68, -0.34, 0, 0.34, 0.68].map((x): Stroke => [x, -0.36, x, 0.36, 0.13])],
  // Five points.
  wand: Array.from({ length: 5 }, (_, i): Stroke => { const p = (n: number) => [Math.cos(Math.PI / 2 + (n * 4 * Math.PI) / 5) * 0.62, Math.sin(Math.PI / 2 + (n * 4 * Math.PI) / 5) * 0.62]; return [...p(i), ...p(i + 1), 0.17] as Stroke; }).concat([[0, 0, 0, 0, 0.42]]),
  // The word HO.
  sleigh: [[-0.58, -0.4, -0.58, 0.4, 0.2], [-0.16, -0.4, -0.16, 0.4, 0.2], [-0.58, 0, -0.16, 0, 0.18], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Stroke => { const p = (n: number) => [0.4 + Math.cos((n / 8) * 6.283) * 0.24, Math.sin((n / 8) * 6.283) * 0.4]; return [...p(i), ...p(i + 1), 0.2] as Stroke; })],
  // A crescent with a small star.
  moon: [...[-3, -2, -1, 0, 1, 2].map((i): Stroke => { const p = (n: number) => [-0.08 - Math.cos(n * 0.42) * 0.44, Math.sin(n * 0.42) * 0.52]; return [...p(i), ...p(i + 1), 0.4 - Math.abs(i + 0.5) * 0.09] as Stroke; }), ...rays(5, 0, 0.2, 0.1, 1.57).map(([a, b, c, d, w]): Stroke => [a + 0.34, b + 0.1, c + 0.34, d + 0.1, w])],
  // A galaxy with three arms.
  globe: [[0, 0, 0, 0, 0.34], ...spiral(0), ...spiral(2.094), ...spiral(4.189)],
};
/** Every shape is made as big as a round hole of the same width, so a pretty hole is worth the same. */
const FITTED = Object.fromEntries(Object.entries(SHAPES).map(([id, list]) => {
  const N = 90, R = 1.1;
  let hit = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i / N - 0.5) * 2 * R, y = (j / N - 0.5) * 2 * R;
    if (list.some(([a, b, c, d, w]) => { const dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a - dx * t, y - b - dy * t) < w / 2; })) hit++;
  }
  const k = Math.sqrt(Math.PI / 4 / (hit * ((2 * R) / N) ** 2));
  return [id, list.map((s) => s.map((v) => v * k) as Stroke)];
})) as Partial<Record<Tool["id"], Stroke[]>>;
/** The strokes of one hit on a side. `spin` from 0 to 1 turns it, so two holes never look the same. Shapes with an up and a down only lean a little. */
export function impact(id: Tool["id"], x: number, y: number, wide: number, spin: number): Stroke[] {
  const a = (spin - 0.5) * (["bauble", "rocket", "globe"].includes(id) ? 6.283 : 0.5), c = Math.cos(a), s = Math.sin(a), list = (FITTED[id] ?? [[0, 0, 0, 0, 1]]).map(([x0, y0, x1, y1, w]): Stroke => [x + (x0 * c - y0 * s) * wide, y + (x0 * s + y0 * c) * wide, x + (x1 * c - y1 * s) * wide, y + (x1 * s + y1 * c) * wide, w * wide]);
  // Close to the end one hit is bigger than the side, and nothing may stay between the strokes.
  if (wide > 0.95) list.push([x, y, x, y, wide - 0.35]);
  return list;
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

/** Red cookies come while the present is angry. More than half of them are sweet, the others are sticky. They never cost money: a prize for a stake would be gambling. */
export const redPrize = (roll: number, goal: number): { kind: "sweet"; cash: number } | { kind: "clot" } =>
  roll < 0.55 ? { kind: "sweet", cash: Math.round(goal * 0.3) } : { kind: "clot" };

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
export const BOSS = { every: 200, warn: 30, stay: 50, life: 13, prize: 0.3, takes: 0.1, /** What a hit knocks out of your pockets, as a part of your money. */ coal: 0.08, slap: 0.06 };
/** Every boss but the first can be hurt by one tool only. */
export const BOSSES: { id: string; name: string; weak?: Tool["id"]; how: string; seconds: number; /** What you take from him when you win. It stays for GIFT_LASTS seconds. */ gift: { name: string; about: string; color: string } }[] = [
  { id: "king", name: "King Krampus", how: "Throw anything at him", seconds: 1, gift: { name: "Royal pockets", about: "All money x2", color: "#ffd05a" } },
  { id: "tree", name: "Mad Christmas Tree", weak: "saw", how: "Only the chainsaw cuts it", seconds: 0.62, gift: { name: "Wild branches", about: "Your tool rips 70% wider", color: "#5fe08a" } },
  { id: "tangle", name: "The Tangle", weak: "scissors", how: "Only scissors cut the cable", seconds: 0.62, gift: { name: "Live wire", about: "Your tool rips twice as strong", color: "#7fe0ff" } },
  { id: "golem", name: "Fire Golem", weak: "snow", how: "Only snow puts him out", seconds: 1, gift: { name: "Fire speed", about: "Your tool works 80% faster", color: "#ff7a2a" } },
  { id: "frosty", name: "Old Snowbeard", weak: "fire", how: "Only fire melts him", seconds: 1, gift: { name: "Deep freeze", about: "The paper cracks: half a side is enough", color: "#bfe6ff" } },
  { id: "nut", name: "Iron Nutcracker", weak: "rocket", how: "Only fireworks crack him", seconds: 1, gift: { name: "Marching orders", about: "Helpers work 2.5 times as fast", color: "#ff6a5a" } },
];
/** Seconds that the power of a boss stays with you. */
export const GIFT_LASTS = 40;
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
