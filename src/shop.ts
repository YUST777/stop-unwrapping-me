import { HELPERS, TOOLS, hirePrice, levelPrice, steps } from "./rules";

/** Businesses in the garden. They earn money every second, you can buy as many as you like, and each one costs 20% more than the last. */
export const STANDS = [
  { id: "cocoa", name: "Cocoa stand", about: "Sells cocoa to people who came to stare", price: 40, earns: 0.4 },
  { id: "scraps", name: "Scrap paper shop", about: "Sells your mess back to the wrapping company", price: 500, earns: 3 },
  { id: "bakery", name: "Cookie bakery", about: "Not those cookies. Legally different cookies", price: 6000, earns: 24 },
  { id: "firs", name: "Tree farm", about: "They grow, you sell, nobody tells the trees", price: 65_000, earns: 190 },
  { id: "school", name: "Snowman school", about: "Classes end in March. Everybody passes away", price: 600_000, earns: 1300 },
  { id: "hotel", name: "Gingerbread hotel", about: "Guests eat the walls and pay for the damage", price: 5_000_000, earns: 8500 },
  { id: "toys", name: "Toy factory", about: "Makes toys for presents you will rip next year", price: 40_000_000, earns: 52_000 },
  { id: "bells", name: "Bell choir", about: "People pay them to stop", price: 320_000_000, earns: 330_000 },
  { id: "globes", name: "Snow globe bank", about: "Shake it and the interest goes up", price: 2_600_000_000, earns: 2_100_000 },
  { id: "wishes", name: "Wish office", about: "Your wish is important to us. Please hold", price: 21_000_000_000, earns: 13_000_000 },
] as const;

export const KITTEN = 400;
/** Everything you own. The simulator and the game use the same shape. */
export type Mine = { owned: number; levels: number[]; team: number[]; train: number[]; stands: number[]; ups: Set<string>; cat: boolean; ripped: number; won: number };
export const fresh = (): Mine => ({ owned: 1, levels: TOOLS.map(() => 0), team: HELPERS.map(() => 0), train: HELPERS.map(() => 0), stands: STANDS.map(() => 0), ups: new Set(), cat: false, ripped: 0, won: 0 });

/** Things you buy once. `open` tells when they show up. */
type Up = { id: string; name: string; about: string; price: number; art: string; open: (m: Mine) => boolean };
const row = (key: string, art: string, about: string, first: number, grow: number, open: (m: Mine, i: number) => boolean, names: string[]): Up[] =>
  names.map((name, i) => ({ id: `${key}${i}`, name, about, art, price: nice(first * grow ** i), open: (m) => (i === 0 || m.ups.has(`${key}${i - 1}`)) && open(m, i) }));
/** Prices without strange digits. */
function nice(n: number) { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k; }
/** How many of a stand you need for its next better version. */
const NEED = [1, 5, 15, 30, 50, 75, 100, 150];
const BETTER = ["a sign", "a second pair of hands", "music", "a night shift", "a celebrity guest", "its own app", "a theme park", "a Hollywood movie"];
export const UPS: Up[] = [
  ...row("paper", "present", "All paper pays 12% more", 250, 3.6, (m, i) => m.ripped > 60 * 1.72 ** i, ["Plain brown paper", "Dotted paper", "Striped paper", "Paper with tiny Santas", "Glitter that never comes off", "Velvet paper", "Scented paper: pine", "Scented paper: grandma", "Paper made of more paper", "Marble paper", "Silk paper", "Paper with a barcode", "Holographic paper", "Signed paper", "Paper from the year 1800", "Paper that says thank you", "Moon paper", "Illegal paper"]),
  ...row("grip", "hands", "All tools rip 15% more", 400, 5, (m, i) => m.owned >= Math.min(TOOLS.length, 1 + Math.ceil(i / 2)), ["Crack your knuckles", "Warm-up video", "Better gloves", "Morning push-ups", "Elbow grease", "Anger management, skipped", "Protein cocoa", "Second morning push-ups", "Forearms of a lumberjack", "Forearms of two lumberjacks", "A coach who shouts", "No mercy", "Really no mercy", "It was me or the present"]),
  ...row("cat", "kitten", "Every trophy counts a quarter percent more", 3000, 14, (m, i) => m.cat && m.won >= 10 + i * 12, ["Kitten with a scarf", "Kitten with a clipboard", "Kitten with a tie", "Kitten with an office", "Kitten on the board of directors", "Kitten in charge", "Kitten of the universe"]),
  ...row("jar", "cookie", "Golden cookies come 12% sooner", 2500, 22, (m) => m.ripped > 400, ["Cookie bell", "Cookie radar", "Cookie magnet", "Cookies know your address"]),
  ...row("milk", "cookie", "Bonuses last 15% longer", 9000, 25, (m) => m.ripped > 2500, ["A glass of milk", "A bucket of milk", "A lake of milk", "The milky way"]),
  ...row("union", "elf", "Stands earn 1% more for every helper level", 20_000, 40, (m) => m.team[0] > 2, ["Elves sell cocoa", "Snowmen carry bags", "Bears do security", "Everybody does everything"]),
  ...row("share", "saw", "All tools rip 1% more for every 5 stands", 45_000, 40, (m) => m.stands[2] > 0, ["Free cocoa for workers", "Free cookies for workers", "Free trees for workers", "A gym in the hotel"]),
  ...STANDS.flatMap((s, i) => NEED.map((need, k): Up => ({ id: `${s.id}${k}`, name: `${s.name}: ${BETTER[k]}`, about: `${s.name} earns twice as much`, art: s.id, price: nice(s.price * [10, 60, 800, 25_000, 2e6, 4e8, 8e10, 2e15][k]), open: (m) => m.stands[i] >= need }))),
];
const has = (m: Mine, key: string, most = 20) => { let n = 0; while (n < most && m.ups.has(`${key}${n}`)) n++; return n; };
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

/** Every trophy makes you richer and stronger, and the kitten helps. */
export const perTrophy = (m: Mine) => 0.01 + (m.cat ? 0.005 : 0) + has(m, "cat") * 0.0025;
export const richer = (m: Mine) => 1.12 ** has(m, "paper") * (1 + m.won * perTrophy(m));
/** Every level of any tool also makes all the others a little better, so nothing you bought is lost. */
export const stronger = (m: Mine) => 1.15 ** has(m, "grip") * (1 + m.won * 0.003) * (1 + sum(m.levels) * 0.01) * (1 + has(m, "share") * 0.002 * sum(m.stands));
export const sooner = (m: Mine) => 1 + 0.12 * has(m, "jar"), longer = (m: Mine) => 1 + 0.15 * has(m, "milk");
/** What one helper does compared with you, after its training. */
export const trained = (m: Mine, k: number) => HELPERS[k].power * steps(m.train[k], 0.025, 1.2);
export const standEarns = (m: Mine, i: number) => m.stands[i] * STANDS[i].earns * 2 ** has(m, STANDS[i].id) * (1 + has(m, "union") * 0.01 * (sum(m.train) + sum(m.team))) * richer(m);
export const perSecond = (m: Mine) => STANDS.reduce((n, _, i) => n + standEarns(m, i), 0);

export const SECTIONS = ["Upgrades", "Tools", "Helpers", "Garden"] as const;
/** One row in the shop. A locked row shows only that there is more to come. */
export type Item = { id: string; in: number; name: string; about: string; price: number; art: string; level?: number; locked?: boolean };
const standPrice = (i: number, n: number) => Math.round(STANDS[i].price * 1.2 ** n);
const trainPrice = (k: number, n: number) => nice(HELPERS[k].price * 8 * 1.42 ** n);
const nextStep = (n: number) => { const at = [10, 25, 50].find((s) => s > n) ?? (Math.floor(n / 50) + 1) * 50; return at - n === 1 ? "Next level: a big jump" : `Big jump at level ${at}`; };
export function stock(m: Mine): Item[] {
  const list: Item[] = [];
  if (!m.cat && m.ripped > 30) list.push({ id: "cat", in: 0, name: "Kitten", about: "Turns trophies into even more money", price: KITTEN, art: "kitten" });
  list.push(...UPS.filter((u) => !m.ups.has(u.id) && u.open(m)).map(({ id, name, about, price, art }) => ({ id, in: 0, name, about, price, art })).sort((a, b) => a.price - b.price));
  const next = TOOLS[m.owned];
  if (next) list.push({ id: `tool${m.owned}`, in: 1, name: next.name, about: next.about, price: next.price, art: next.id });
  // The newest tool comes first.
  for (let i = m.owned - 1; i >= 0; i--) list.push({ id: `tool${i}`, in: 1, name: TOOLS[i].name, about: nextStep(m.levels[i]), price: levelPrice(i, m.levels[i]), art: TOOLS[i].id, level: m.levels[i] });
  if (TOOLS[m.owned + 1]) list.push({ id: "tool?", in: 1, name: "???", about: `Buy the ${next.name.toLowerCase()} first`, price: TOOLS[m.owned + 1].price, art: TOOLS[m.owned + 1].id, locked: true });
  HELPERS.forEach((h, k) => {
    if (k && !m.team[k - 1]) { if (k === 1 || m.team[k - 2]) list.push({ id: `hire${k}?`, in: 2, name: "???", about: "Hire the one before first", price: h.price, art: h.id, locked: true }); return; }
    if (m.team[k] < h.max) list.push({ id: `hire${k}`, in: 2, name: `${m.team[k] ? "One more" : "Hire"}: ${h.name}`, about: h.about, price: hirePrice(h, m.team[k]), art: h.id, level: m.team[k] });
    if (m.team[k]) list.push({ id: `train${k}`, in: 2, name: `${h.name} school`, about: nextStep(m.train[k]), price: trainPrice(k, m.train[k]), art: h.id, level: m.train[k] });
  });
  STANDS.forEach((s, i) => {
    if (i && !m.stands[i - 1]) { if (i === 1 || m.stands[i - 2]) list.push({ id: `stand${i}?`, in: 3, name: "???", about: "Something bigger", price: s.price, art: s.id, locked: true }); return; }
    list.push({ id: `stand${i}`, in: 3, name: s.name, about: s.about, price: standPrice(i, m.stands[i]), art: s.id, level: m.stands[i] });
  });
  return list;
}
/** Puts something you paid for on your side. */
export function take(m: Mine, id: string) {
  const [, kind, n] = /^(tool|hire|train|stand)(\d+)$/.exec(id) ?? [], i = Number(n);
  if (kind === "tool") i === m.owned ? m.owned++ : m.levels[i]++;
  else if (kind === "hire") m.team[i]++;
  else if (kind === "train") m.train[i]++;
  else if (kind === "stand") m.stands[i]++;
  else if (id === "cat") m.cat = true;
  else m.ups.add(id);
}
/** $950, $12,400, $1.25M, $3.1B. */
export function dollars(n: number) {
  if (n < 1e6) return `$${Math.floor(n).toLocaleString("en-US")}`;
  const k = Math.min(6, Math.floor(Math.log10(n) / 3)), x = n / 1000 ** k;
  return `$${(Math.floor(x * 100) / 100).toFixed(x < 100 ? 2 : 1)}${["", "", "M", "B", "T", "Qa", "Qi"][k]}`;
}
