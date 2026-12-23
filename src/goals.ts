import { HELPERS, type Helper, SANTA, TOOLS, type Tool } from "./rules";
import { STANDS } from "./shop";
/** What the game counts. Everything here is saved. */
const plain = { cookies: 0, red: 0, jackpots: 0, storms: 0, frenzies: 0, rain: 0, perfect: 0, burnt: 0, sat: 0, videos: 0, beaten: 0, stolen: 0, bosses: 0, clean: 0, coal: 0, cocoa: 0, pets: 0, sides: 0, special: 0, shots: 0, walked: 0, hops: 0, sneezes: 0, money: 0, moon: 0, snowman: 0, still: 0, quiet: 0, broke: 0, eve: 0, drops: 0, missed: 0, bought: 0, shopped: 0, poor: 0, air: 0, far: 0, fled: 0, robbed: 0, bulk: 0 };
/** Layers ripped by each tool and each helper, like `by_saw` and `by_elf`. */
export type By = `by_${Tool["id"] | Helper["id"]}`;
export type Counts = typeof plain & Record<By, number>;
export const freshCounts = (): Counts => ({ ...plain, ...(Object.fromEntries([...TOOLS, ...HELPERS].map((t) => [`by_${t.id}`, 0])) as Record<By, number>) });
type Now = Counts & { ripped: number; owned: number; levels: number[]; team: number[]; train: number[]; stands: number[]; ups: number; cat: number; chair: number; santa: number; played: number; won: number };
/** The groups on the trophy board. */
export const GROUPS = ["Ripping", "Tools", "Helpers", "Cookies", "Bad guys", "By the fire", "Money", "Business", "Garden", "Secrets"] as const;
export type Goal = { id: string; name: string; how: string; group: (typeof GROUPS)[number]; get: (n: Now) => number; need: number; /** The picture: a tool, a helper or something else. */ art: string };
const full = (n: number) => n.toLocaleString("en-US");
/** One thing to do more and more often. `how` gets the number, and "id" keeps old saves valid. */
const ladder = (group: Goal["group"], art: string, key: string, get: Goal["get"], how: (n: string) => string, ...steps: [need: number, name: string, id?: string][]): Goal[] => steps.map(([need, name, id]) => ({ id: id ?? `${key}${need}`, name, how: how(full(need)), group, get, need, art }));
const TOOL_NAMES: Record<Tool["id"], [string, string, string]> = {
  hands: ["Finger food", "Paper fingers", "Bare-handed legend"], scissors: ["Snip snip", "Barber of the garden", "Edward who?"], saw: ["Brrrm", "Lumberjack", "The noise complaint"],
  cane: ["Sweet return", "Candy ninja", "It always comes back"], deer: ["Oh deer", "Red nose, red alert", "The whole herd"], snow: ["Brain freeze", "Snow day", "Winter is here"],
  rocket: ["Ooh! Aah!", "Early New Year", "Rocket scientist"], train: ["All aboard", "Express delivery", "No brakes"], sleigh: ["Ho", "Ho ho", "Ho ho ho"],
  bauble: ["Decorator", "Interior disaster", "Deck the walls"], fire: ["Warm welcome", "Chimney sweep", "Too cosy"], penguin: ["Air penguin", "Slippery business", "March of the penguins"],
  wand: ["Star student", "Wish list", "Written in the stars"], moon: ["Moonwalk", "High tide", "Over the moon"], globe: ["Shake it", "Small universe", "Event horizon"],
};
/** Early tools are weak and you use them for a short time, so they need less. */
const MASTERY: Partial<Record<Tool["id"], number[]>> = { hands: [50, 300, 1500], scissors: [50, 400, 2000], saw: [200, 3000, 12_000], cane: [200, 3000, 12_000], bauble: [200, 3000, 12_000], deer: [200, 3000, 15_000], snow: [200, 4000, 20_000], fire: [200, 4000, 25_000], rocket: [200, 4000, 25_000] };
const HELPER_NAMES: Record<Helper["id"], [string, string, string, string]> = { elf: ["Little helper", "Elf academy", "Tiny hands, big holes", "Elf and safety"], snowman: ["Do you want to hire one?", "Snow team", "Cold blooded", "Avalanche"], bear: ["Bear with me", "Two is a pair", "Unbearable", "Polar express"],
  flyer: ["Look, no hands", "A cut above", "Air force one", "Snip happens"], ginger: ["Fresh from the oven", "Baker's dozen, almost", "Run run run", "You can't catch me"], broom: ["Clean start", "Two witches less", "Swept away", "New brooms"], owl: ["Who? You!", "A parliament", "Night shift", "Wise move"], robot: ["Batteries included", "Assembly line", "Beep boop rip", "Do androids rip paper"], ghost: ["Boo", "Ghosting together", "Holey spirit", "Present and past"],
  fairy: ["Do you believe?", "Pixie dust", "Connect the dots", "Star pupil"], gnome: ["Gnome alone", "Gnome more room", "You shall not wrap", "Gnomebody is perfect"], dragon: ["It followed me home", "One is plenty", "Hot stuff", "How to train your paper"], yeti: ["Yeti or not", "Abominable snow team", "Fist bump", "Bigger foot"] };
const STAND_NAMES: [string, string][] = [["Hot business", "Cocoa nostra"], ["One man's trash", "Another man's yacht"], ["Rolling in dough", "The upper crust"], ["Branching out", "Money does grow on trees"], ["Cold education", "Melting pot of ideas"], ["Room service", "Five edible stars"], ["Toy story", "Batteries not included"], ["That rings a bell", "Please make it stop"], ["Small world", "Too big to shake"], ["Be careful what you wish for", "Your call is number 9,000"]];
export const GOALS: Goal[] = [
  ...ladder("Ripping", "hands", "r", (n) => n.ripped, (n) => (n === "1" ? "Rip one layer" : `Rip ${n} layers`), [1, "The first layer"], [100, "It tickles", "tickle"], [1000, "Just getting started"], [5000, "Paper trail"], [10_000, "Paper cut", "10k"], [25_000, "Wrap star"], [50_000, "Rip van Winkle"], [100_000, "Paper storm", "100k"], [250_000, "A quarter of nothing"], [500_000, "Half the present", "half"], [750_000, "Downhill from here"], [900_000, "Nearly naked"], [990_000, "It is getting small"], [999_999, "One left"]),
  ...ladder("Ripping", "hands", "sides", (n) => n.sides, (n) => (n === "1" ? "Finish one side" : `Finish ${n} sides`), [1, "Clean side"], [25, "Every side has a story"], [100, "On all sides"], [500, "Side hustle"], [2000, "Square dance"]),
  ...ladder("Ripping", "hands", "special", (n) => n.special, (n) => (n === "1" ? "Finish a special paper" : `Finish ${n} special papers`), [1, "Shiny!"], [10, "Gold digger"], [50, "Only the good paper"], [250, "Paper connoisseur"]),
  ...TOOLS.flatMap((t) => ladder("Tools", t.id, `by_${t.id}`, (n) => n[`by_${t.id}`], (n) => `Rip ${n} layers with: ${t.name}`, ...(MASTERY[t.id] ?? [200, 5000, 40_000]).map((need, i): [number, string] => [need, TOOL_NAMES[t.id][i]]))),
  ...ladder("Tools", "saw", "owned", (n) => n.owned, (n) => `Own ${n} tools`, [3, "Toy collector", "tools"], [6, "Tool time"], [TOOLS.length, "Full toolbox", "box"]),
  ...ladder("Tools", "rocket", "up", (n) => n.levels.reduce((a, b) => a + b, 0), (n) => (n === "1" ? "Make a tool stronger" : `Make tools stronger ${n} times`), [1, "A bit better"], [10, "Sharper"], [25, "Overkill"], [TOOLS.length * 5, "Nothing left to improve"], [100, "There was something left"], [200, "Sharp as a grandma's tongue"], [350, "Illegal in nine countries"]),
  ...ladder("Tools", "saw", "max", (n) => Math.max(...n.levels), (n) => `Bring one tool to level ${n}`, [5, "My favourite"], [25, "We are engaged"], [50, "Happily married"]),
  ...ladder("Tools", "rocket", "shots", (n) => n.shots, (n) => `Throw or shoot ${n} times`, [50, "Warm up"], [500, "Trigger happy"], [3000, "Post office of doom"]),
  ...HELPERS.flatMap((h, k) => [...ladder("Helpers", h.id, `team_${h.id}`, (n) => n.team[k], (n) => (n === "1" ? `Hire a helper: ${h.name}` : `Fill the team: ${n} of ${h.name}`), [1, HELPER_NAMES[h.id][0]], [h.max, HELPER_NAMES[h.id][1], `full_${h.id}`]), ...ladder("Helpers", h.id, `by_${h.id}`, (n) => n[`by_${h.id}`], (n) => `Let them rip ${n} layers: ${h.name}`, [1000, HELPER_NAMES[h.id][2]], [50_000, HELPER_NAMES[h.id][3]])]),
  ...ladder("Helpers", "elf", "hired", (n) => n.team.reduce((a, b) => a + b, 0), (n) => `Hire ${n} helpers`, [3, "Small boss", "boss"], [HELPERS.reduce((n, h) => n + h.max, 0), "Christmas union", "all"]),
  ...ladder("Helpers", "kitten", "cat", (n) => n.cat, () => "Adopt the kitten", [1, "Cat person"]),
  ...ladder("Helpers", "kitten", "pets", (n) => n.pets, (n) => `Pet the kitten for ${n} seconds`, [10, "Best friend", "friend"], [60, "Purr machine"], [300, "The kitten owns you"]),
  ...ladder("Cookies", "cookie", "cookies", (n) => n.cookies, (n) => `Catch ${n} golden ${n === "1" ? "cookie" : "cookies"}`, [1, "Sweet tooth", "cookie"], [10, "Cookie monster", "monster"], [25, "Crumbs everywhere"], [77, "Lucky sevens"]),
  ...ladder("Cookies", "cookie", "storms", (n) => n.storms, (n) => (n === "1" ? "Stand in a cookie storm" : `Stand in ${n} cookie storms`), [1, "Bad weather, good cookies", "storm"], [7, "Storm chaser"]),
  ...ladder("Cookies", "cookie", "rain", (n) => n.rain, (n) => `Catch ${n} falling cookies`, [20, "Open wide"], [150, "Vacuum cleaner"]),
  ...ladder("Cookies", "hands", "frenzies", (n) => n.frenzies, (n) => `Get ${n} rip ${n === "1" ? "frenzy" : "frenzies"}`, [1, "One swipe"], [10, "Out of control"]),
  ...ladder("Cookies", "red", "red", (n) => n.red, (n) => `Eat ${n} red ${n === "1" ? "cookie" : "cookies"}`, [1, "Looks fine to me"], [10, "Iron stomach"]),
  ...ladder("Cookies", "red", "jackpots", (n) => n.jackpots, () => "Win a red jackpot", [1, "Worth the risk"]),
  ...ladder("Bad guys", "krampus", "beaten", (n) => n.beaten, (n) => `Beat Krampus ${n === "1" ? "" : `${n} times`}`.trim(), [1, "Get off my lawn", "lawn"], [5, "Krampus fears you", "fear"], [20, "He should change jobs"]),
  ...ladder("Bad guys", "krampus", "stolen", (n) => n.stolen, (n) => `Get $${n} back from his sack`, [5000, "Finders keepers"], [100_000, "Bank robber robber"]),
  ...ladder("Bad guys", "snowman", "bosses", (n) => n.bosses, (n) => (n === "1" ? "Beat a mini boss" : `Beat ${n} mini bosses`), [1, "Boss of the boss", "big"], [4, "Garden hero", "bigger"], [10, "Who is next?"]),
  ...ladder("Bad guys", "krampus", "clean", (n) => n.clean, () => "Beat a boss without being hit by coal", [1, "Not a scratch"]),
  ...ladder("Bad guys", "krampus", "coal", (n) => n.coal, (n) => `Get hit by coal ${n} times`, [5, "On the naughty list"]),
  ...ladder("By the fire", "santa", "chair", (n) => n.chair, () => "Buy the fire chair", [1, "Taking a break", "chair"]),
  ...ladder("By the fire", "santa", "sat", (n) => n.sat, (n) => `Sit by the fire for ${n} seconds`, [60, "Cozy"], [600, "The chair knows you"]),
  ...ladder("By the fire", "santa", "perfect", (n) => n.perfect, (n) => (n === "1" ? "Roast a perfect marshmallow" : `Roast ${n} perfect marshmallows`), [1, "Chef", "chef"], [10, "Golden brown"]),
  ...ladder("By the fire", "santa", "burnt", (n) => n.burnt, (n) => (n === "1" ? "Burn a marshmallow" : `Burn ${n} marshmallows`), [1, "Charcoal", "coal"], [10, "Fire department"]),
  ...ladder("By the fire", "santa", "videos", (n) => n.videos, (n) => `Watch ${n} videos`, [8, "Doomscroller", "scroll"], [50, "Just one more"]),
  ...ladder("By the fire", "santa", "santa", (n) => n.santa, (n) => (n === "1" ? "Feed Santa" : `Feed Santa ${n} times`), [1, "Milk and cookies"], [5, "Bigger belly"], [SANTA, "Final Claus", "claus"]),
  ...ladder("By the fire", "santa", "cocoa", (n) => n.cocoa, (n) => (n === "1" ? "Calm the present with cocoa" : `Calm the present ${n} times`), [1, "Peace talks", "cocoa"], [3, "World peace"]),
  ...ladder("Money", "present", "money", (n) => n.money, (n) => `Earn $${n} in total`, [100, "Pocket money"], [1000, "Paper route"], [10_000, "Paid in paper"], [100_000, "Big wrapper"], [500_000, "Half a millionaire"], [1_000_000, "Millionaire"], [2_000_000, "Richer than Santa"], [25_000_000, "Paper tiger"], [250_000_000, "The one percent"], [2_500_000_000, "Billionaire in a snowstorm"], [50_000_000_000, "Buys the North Pole"], [1_000_000_000_000, "Money has lost its meaning"]),
  ...STANDS.flatMap((s, i) => ladder("Business", s.id, `stand_${s.id}`, (n) => n.stands[i], (n) => `Own ${n}: ${s.name}`, [1, STAND_NAMES[i][0]], [20, STAND_NAMES[i][1]])),
  ...ladder("Business", "scraps", "stands", (n) => n.stands.reduce((a, b) => a + b, 0), (n) => `Own ${n} stands in total`, [10, "Small business"], [50, "Christmas market"], [100, "Christmas monopoly"], [250, "The garden is full"]),
  ...ladder("Business", "present", "ups", (n) => n.ups, (n) => `Buy ${n} upgrades`, [1, "Window shopping"], [10, "Shopping list"], [25, "Impulse control"], [50, "The card is hot"], [80, "Nothing on the shelves"]),
  ...ladder("Business", "santa", "bought", (n) => n.bought, (n) => `Buy ${n} things`, [100, "Loyal customer"], [300, "The shop knows your name"], [700, "You are the economy"]),
  ...ladder("Helpers", "elf", "train", (n) => n.train.reduce((a, b) => a + b, 0), (n) => `Train your helpers ${n} times`, [5, "Teacher"], [25, "Headmaster"], [60, "Doctor Elf"]),
  ...ladder("Garden", "present", "hops", (n) => n.hops, (n) => (n === "1" ? "See the present jump" : `See the present jump ${n} times`), [1, "It can do that?!"], [10, "Kangaroo"]),
  ...ladder("Garden", "present", "sneezes", (n) => n.sneezes, (n) => (n === "1" ? "Get sneezed on" : `Get sneezed on ${n} times`), [1, "Bless you"], [6, "Call a doctor"]),
  ...ladder("Garden", "santa", "drops", (n) => n.drops, (n) => (n === "1" ? "Open a present that Santa dropped" : `Open ${n} presents that Santa dropped`), [1, "Air mail"], [5, "Special delivery"], [15, "Santa's favourite"]),
  ...ladder("Garden", "deer", "walked", (n) => n.walked, (n) => `Walk ${n} metres`, [500, "Fresh air"], [3000, "Snow shoes"], [10_000, "Marathon, almost"]),
  ...ladder("Garden", "present", "played", (n) => n.played / 60, (n) => `Play for ${n} minutes`, [10, "Just looking"], [30, "Dinner can wait"], [60, "What day is it?"]),
  ...ladder("Garden", "present", "won", (n) => n.won, (n) => `Win ${n} trophies`, [10, "Shelf"], [40, "Bigger shelf"], [80, "Trophy room"]),
  ...ladder("Secrets", "secret", "moon", (n) => n.moon, () => "Look at the moon for a while", [4, "Moon watcher"]),
  ...ladder("Secrets", "secret", "snowman", (n) => n.snowman, () => "Visit the snowman family", [1, "Good neighbour"]),
  ...ladder("Secrets", "secret", "still", (n) => n.still, () => "Do nothing for two minutes", [120, "It asked nicely"]),
  ...ladder("Secrets", "secret", "quiet", (n) => n.quiet, () => "Turn the sound off", [1, "Silent night"]),
  ...ladder("Secrets", "secret", "broke", (n) => n.broke, () => "Spend your last dollar", [1, "Living on the edge"]),
  ...ladder("Secrets", "secret", "eve", (n) => n.eve, () => "Play on Christmas Eve or Christmas Day", [1, "Shouldn't you be with family?"]),
];
export const reached = (g: Goal, n: Now) => g.get(n) >= g.need;
/** Krampus is a wrinkler: he eats your money, but gives it back with interest when you hit him three times. */
export const THIEF = { hits: 3, back: 1.2, rate: 0.02 };
/** How much he takes in one moment. He never takes more than a third of everything you have. */
export const steal = (cash: number, stolen: number, dt: number) => Math.max(0, Math.min(cash * THIEF.rate * dt, (cash + stolen) / 3 - stolen));

/** Headlines: the first number is how many layers must be gone. */
const NEWS: [number, string][] = [
  [0, "Local present asks to be left alone."], [0, "Scientists: presents have feelings. Children: we know."], [0, "Weather tonight: snow, then more snow, then paper."],
  [100, "Neighbours report strange ripping noises."], [500, "Tape prices fall. Tape is very sad."], [2000, "Man buys chair, calls it work."], [2000, "Elves ask for a lunch break. Request wrapped and returned."],
  [8000, "Recycling truck driver quits, moves to the beach."], [20_000, "Polar bear passes job interview. Nobody dared to say no."], [40_000, "Garden can now be seen from space. It is mostly paper."],
  [80_000, "Expert: 'I have never seen this many layers.' Expert faints."], [150_000, "Santa's sleigh fails its speed test."], [150_000, "Reindeer nose voted lamp of the year."], [250_000, "World runs out of scissors."],
  [350_000, "Snowman denies throwing snowballs. Is holding a snowball."], [500_000, "Halfway! The present writes its memoirs."], [650_000, "Small present seen carrying a secret."], [800_000, "Everyone is watching. Nobody is working."], [930_000, "The big tree looks up. Something is missing on top."],
];
/** A headline that fits the moment, never the same one twice in a row. */
export function headline(ripped: number, last: string, roll: number) {
  const open = NEWS.filter(([n, t]) => n <= ripped && t !== last);
  // Newer headlines come more often.
  return open[Math.min(open.length - 1, Math.floor(open.length * Math.sqrt(roll)))][1];
}
