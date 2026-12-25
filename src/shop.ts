import { CATCH_UP, HELPERS, PARTS, TOOLS, hirePrice, leveled, levelPrice, steps, tended } from "./rules";

/** Businesses in the garden. They earn money every second, you can buy as many as you like, and each one costs 20% more than the last. */
export const STANDS = [
  { id: "cocoa", name: "Cocoa stand", price: 40, earns: 0.4 },
  { id: "scraps", name: "Scrap paper shop", price: 500, earns: 3 },
  { id: "bakery", name: "Cookie bakery", price: 6000, earns: 24 },
  { id: "firs", name: "Tree farm", price: 65_000, earns: 190 },
  { id: "school", name: "Snowman school", price: 600_000, earns: 1300 },
  { id: "hotel", name: "Gingerbread hotel", price: 5_000_000, earns: 8500 },
  { id: "toys", name: "Toy factory", price: 40_000_000, earns: 52_000 },
  { id: "bells", name: "Bell choir", price: 320_000_000, earns: 330_000 },
  { id: "globes", name: "Snow globe bank", price: 2_600_000_000, earns: 2_100_000 },
  { id: "wishes", name: "Wish office", price: 21_000_000_000, earns: 13_000_000 },
] as const;

export const KITTEN = 400;
/** Everything you own. The simulator and the game use the same shape. */
export type Mine = { owned: number; levels: number[]; team: number[]; train: number[]; stands: number[]; ups: Set<string>; cat: boolean; ripped: number; won: number; /** The most tools a friend in your room owns. */ friend?: number };
export const fresh = (): Mine => ({ owned: 1, levels: TOOLS.map(() => 0), team: HELPERS.map(() => 0), train: HELPERS.map(() => 0), stands: STANDS.map(() => 0), ups: new Set(), cat: false, ripped: 0, won: 0 });

/** Things you buy once. `open` tells when they show up. */
type Up = { id: string; name: string; about: string; price: number; art: string; open: (m: Mine) => boolean };
const row = (key: string, art: string, about: string, first: number, grow: number, open: (m: Mine, i: number) => boolean, names: string[]): Up[] =>
  names.map((name, i) => ({ id: `${key}${i}`, name, about, art, price: nice(first * grow ** i), open: (m) => (i === 0 || m.ups.has(`${key}${i - 1}`)) && open(m, i) }));
/** Prices without strange digits. */
function nice(n: number) { const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return Math.round(n / k) * k; }
/** How many of a stand you need for its next better version. */
const NEED = [1, 5, 15, 30, 50, 75, 100, 150];
const BETTER = ["A sign", "A second pair of hands", "Music", "A night shift", "A celebrity guest", "Its own app", "A theme park", "A Hollywood movie"];
export const UPS: Up[] = [
  ...row("paper", "present", "+12% paper money", 250, 3.6, (m, i) => m.ripped > 60 * 1.72 ** i, ["Plain brown paper", "Dotted paper", "Striped paper", "Paper with tiny Santas", "Glitter that never comes off", "Velvet paper", "Scented paper: pine", "Scented paper: grandma", "Paper made of more paper", "Marble paper", "Silk paper", "Paper with a barcode", "Holographic paper", "Signed paper", "Paper from the year 1800", "Paper that says thank you", "Moon paper", "Illegal paper"]),
  ...row("grip", "hands", "+15% ripping", 400, 5, (m, i) => m.owned >= Math.min(TOOLS.length, 1 + Math.ceil(i / 2)), ["Crack your knuckles", "Warm-up video", "Better gloves", "Morning push-ups", "Elbow grease", "Anger management, skipped", "Protein cocoa", "Second morning push-ups", "Forearms of a lumberjack", "Forearms of two lumberjacks", "A coach who shouts", "No mercy", "Really no mercy", "It was me or the present"]),
  ...row("cat", "kitten", "Trophies pay more", 3000, 14, (m, i) => m.cat && m.won >= 10 + i * 12, ["Kitten with a scarf", "Kitten with a clipboard", "Kitten with a tie", "Kitten with an office", "Kitten on the board of directors", "Kitten in charge", "Kitten of the universe"]),
  ...row("jar", "cookie", "More cookies", 2500, 22, (m) => m.ripped > 400, ["Cookie bell", "Cookie radar", "Cookie magnet", "Cookies know your address"]),
  ...row("milk", "cookie", "Longer bonuses", 9000, 25, (m) => m.ripped > 2500, ["A glass of milk", "A bucket of milk", "A lake of milk", "The milky way"]),
  ...row("union", "elf", "Garden earns more", 20_000, 40, (m) => m.team[0] > 2, ["Elves sell cocoa", "Snowmen carry bags", "Bears do security", "Everybody does everything"]),
  ...row("share", "saw", "Tools rip more", 45_000, 40, (m) => m.stands[2] > 0, ["Free cocoa for workers", "Free cookies for workers", "Free trees for workers", "A gym in the hotel"]),
  ...STANDS.flatMap((s, i) => NEED.map((need, k): Up => ({ id: `${s.id}${k}`, name: BETTER[k], about: `${s.name} x2`, art: s.id, price: nice(s.price * [10, 60, 800, 25_000, 2e6, 4e8, 8e10, 2e15][k]), open: (m) => m.stands[i] >= need }))),
];
const names = new Map<string, string[]>();
const has = (m: Mine, key: string, most = 20) => {
  let list = names.get(key), n = 0;
  if (!list) names.set(key, (list = Array.from({ length: 20 }, (_, i) => `${key}${i}`)));
  while (n < most && m.ups.has(list[n])) n++;
  return n;
};
const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

/** Every trophy makes you richer and stronger, and the kitten helps. */
export const perTrophy = (m: Mine) => 0.01 + (m.cat ? 0.005 : 0) + has(m, "cat") * 0.0025;
export const richer = (m: Mine) => 1.12 ** has(m, "paper") * (1 + m.won * perTrophy(m));
/** Every level of any tool also makes all the others a little better, so nothing you bought is lost. */
export const stronger = (m: Mine) => 1.15 ** has(m, "grip") * (1 + m.won * 0.003) * (1 + sum(m.levels) * 0.01) * (1 + has(m, "share") * 0.002 * sum(m.stands));
export const sooner = (m: Mine) => 1 + 0.12 * has(m, "jar"), longer = (m: Mine) => 1 + 0.15 * has(m, "milk");
/** What one helper does compared with you, after its training. */
export const trained = (m: Mine, k: number) => HELPERS[k].power * steps(m.train[k], 0.025, 1.2);
const helpedOut = (m: Mine) => 1 + has(m, "union") * 0.01 * (sum(m.train) + sum(m.team));
const allStands = (m: Mine) => STANDS.reduce((n, s, i) => n + m.stands[i] * s.earns * 2 ** has(m, s.id), 0) * helpedOut(m) * richer(m);
export const perSecond = (m: Mine) => { const all = allStands(m); return all * tended(all, m.ripped, richer(m)); };
/** What one more of this stand adds right now. */
export const standEarns = (m: Mine, i: number) => perSecond({ ...m, stands: m.stands.map((n, k) => n + +(k === i)) }) - perSecond(m);

export const SECTIONS = ["Upgrades", "Tools", "Helpers", "Garden"] as const;
/** One row in the shop. A locked row shows only that there is more to come. */
export type Item = { id: string; in: number; name: string; about: string; price: number; art: string; level?: number; locked?: boolean; /** The price of the one after `k` more, for things you can buy many of at once. */ next?: (k: number) => number; /** Its fixed place in the tab. */ place?: number };
const standPrice = (i: number, n: number) => Math.round(STANDS[i].price * 1.2 ** n);
const trainPrice = (k: number, n: number) => nice(HELPERS[k].price * 8 * 1.42 ** n);
/** Everybody has their own money and tools. What a friend already owns is cheaper, so you catch up. */
export const toolPrice = (m: Mine, i: number) => Math.round((TOOLS[i]?.price ?? Infinity) * (i < (m.friend ?? 0) ? CATCH_UP : 1));
/** What the next level gives, in a few words. */
const better = (level: number, part: number, jump?: number) => `+${Math.round((steps(level + 1, part, jump) / steps(level, part, jump) - 1) * 100)}% ripping`;
export const sharper = (i: number, level: number) => `+${Math.round((leveled(level + 1) / leveled(level) - 1) * 100)}%, ${PARTS[TOOLS[i].id][level]?.toLowerCase() ?? "more power"}`;
export function stock(m: Mine): Item[] {
  const list: Item[] = [];
  if (!m.cat && m.ripped > 30) list.push({ id: "cat", in: 0, name: "Kitten", about: "Trophies pay more", price: KITTEN, art: "kitten" });
  list.push(...UPS.filter((u) => !m.ups.has(u.id) && u.open(m)).map(({ id, name, about, price, art }) => ({ id, in: 0, name, about, price, art })).sort((a, b) => a.price - b.price));
  const next = TOOLS[m.owned];
  if (next) list.push({ id: `tool${m.owned}`, in: 1, name: next.name, about: m.owned < (m.friend ?? 0) ? "Half price: a friend has it" : "New tool, x3", price: toolPrice(m, m.owned), art: next.id, place: m.owned });
  for (let i = m.owned - 1; i >= 0; i--) list.push({ id: `tool${i}`, in: 1, name: TOOLS[i].name, about: sharper(i, m.levels[i]), place: i, price: levelPrice(i, m.levels[i]), next: (k) => levelPrice(i, m.levels[i] + k), art: TOOLS[i].id, level: m.levels[i] });
  if (TOOLS[m.owned + 1]) list.push({ id: "tool?", in: 1, name: "???", about: "Later", place: m.owned + 1, price: toolPrice(m, m.owned + 1), art: TOOLS[m.owned + 1].id, locked: true });
  HELPERS.forEach((h, k) => {
    // One card for each helper: first you fill the team, then the team goes to school.
    const team = m.team[k], lead = Math.max(-1, m.team.findLastIndex((n) => n > 0));
    if (!team && k > lead + 1) { if (k === lead + 2) list.push({ id: `hire${k}?`, in: 2, name: "???", about: "Later", place: k, price: h.price, art: h.id, locked: true }); }
    else if (team < h.max) list.push({ id: `hire${k}`, in: 2, name: h.name, about: team ? `Hire ${team + 1} of ${h.max}` : h.about, place: k, price: hirePrice(h, team), next: (n) => (team + n < h.max ? hirePrice(h, team + n) : Infinity), art: h.id, level: team });
    else list.push({ id: `train${k}`, in: 2, name: h.name, about: `School: ${better(m.train[k], 0.025, 1.2)}`, place: k, price: trainPrice(k, m.train[k]), next: (n) => trainPrice(k, m.train[k] + n), art: h.id, level: m.train[k] });
  });
  STANDS.forEach((s, i) => {
    if (i && !m.stands[i - 1]) { if (i === 1 || m.stands[i - 2]) list.push({ id: `stand${i}?`, in: 3, name: "???", about: "Later", place: i, price: s.price, art: s.id, locked: true }); return; }
    list.push({ id: `stand${i}`, in: 3, name: s.name, about: `+${dollars(Math.max(1, standEarns(m, i)))}/s`, price: standPrice(i, m.stands[i]), next: (k) => standPrice(i, m.stands[i] + k), place: i, art: s.id, level: m.stands[i] });
  });
  return list;
}
/** How many of a thing you get when you ask for `many`: as many as you can pay for, and what they cost together. If you cannot pay for one, it is the price of one. */
export function bulk(it: Item, many: number, cash: number) {
  let n = 0, price = 0;
  while (it.next && n < many && price + it.next(n) <= cash) price += it.next(n++);
  return n ? { n, price } : { n: 1, price: it.price };
}
/** Money per second with these things, for somebody who rips half of the time. Golden cookies are about a fifth of it. */
export function worth(m: Mine) {
  const i = m.owned - 1, crew = m.team.reduce((n, l, k) => n + l * trained(m, k), 0);
  return TOOLS[i].power * leveled(m.levels[i]) * stronger(m) * (0.5 + crew) * (1.2 + 0.3 * sooner(m) * longer(m)) * richer(m) + perSecond(m);
}
const copy = (m: Mine): Mine => ({ ...m, levels: [...m.levels], team: [...m.team], train: [...m.train], stands: [...m.stands], ups: new Set(m.ups) });
/** The best thing to buy next: the one that has paid for itself first. That is the time you still save up for it, plus the time until it has earned its price back.
 *  So a cheap thing goes first when it brings the dear one closer, and you save when it does not. */
export function pick(items: Item[], cash: number, m: Mine): Item | undefined {
  // A new tool comes first as soon as you can pay for it. Else an old one could get better forever.
  const next = items.find((it) => it.id === `tool${m.owned}`);
  if (next && next.price <= cash) return next;
  const now = worth(m);
  let best: Item | undefined, least = Infinity;
  for (const it of items) {
    if (it.locked || (it.in === 1 && it.place! < m.owned - 1)) continue;
    const then = copy(m);
    let price = it.price;
    take(then, it.id);
    // A new tool starts at level 0, and its first levels are cheap. So it is worth what it can do with them.
    for (let k = 0; ; k++) {
      const time = Math.max(0, price - cash) / now + price / Math.max(1e-9, worth(then) - now);
      if (time < least) (least = time, best = it);
      if (then.owned === m.owned || k === 10) break;
      price += levelPrice(then.owned - 1, then.levels[then.owned - 1]++);
    }
  }
  return best;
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
