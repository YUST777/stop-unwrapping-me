import { SANTA, TOOLS } from "./rules";
/** What the game counts. Everything here is saved. */
export const freshCounts = () => ({ cookies: 0, perfect: 0, burnt: 0, beaten: 0, videos: 0, bosses: 0, storms: 0, cocoa: 0, pets: 0 });
export type Counts = ReturnType<typeof freshCounts>;
type Now = Counts & { ripped: number; owned: number; hired: number; chair: boolean; santa: number };
/** Achievements, like in Cookie Clicker. Each one makes the kitten stronger. */
export const GOALS: { id: string; name: string; how: string; done: (n: Now) => boolean }[] = [
  { id: "tickle", name: "It tickles", how: "Rip 100 layers", done: (n) => n.ripped >= 100 },
  { id: "tools", name: "Toy collector", how: "Own 3 tools", done: (n) => n.owned >= 3 },
  { id: "boss", name: "Small boss", how: "Hire 3 helpers", done: (n) => n.hired >= 3 },
  { id: "cookie", name: "Sweet tooth", how: "Catch a golden cookie", done: (n) => n.cookies >= 1 },
  { id: "lawn", name: "Get off my lawn", how: "Beat Krampus", done: (n) => n.beaten >= 1 },
  { id: "chair", name: "Taking a break", how: "Buy the fire chair", done: (n) => n.chair },
  { id: "chef", name: "Chef", how: "Roast a perfect marshmallow", done: (n) => n.perfect >= 1 },
  { id: "coal", name: "Charcoal", how: "Burn a marshmallow", done: (n) => n.burnt >= 1 },
  { id: "scroll", name: "Doomscroller", how: "Watch 8 videos", done: (n) => n.videos >= 8 },
  { id: "10k", name: "Paper cut", how: "Rip 10,000 layers", done: (n) => n.ripped >= 10_000 },
  { id: "100k", name: "Paper storm", how: "Rip 100,000 layers", done: (n) => n.ripped >= 100_000 },
  { id: "all", name: "Christmas union", how: "Hire every helper", done: (n) => n.hired >= 12 },
  { id: "monster", name: "Cookie monster", how: "Catch 10 golden cookies", done: (n) => n.cookies >= 10 },
  { id: "fear", name: "Krampus fears you", how: "Beat Krampus 5 times", done: (n) => n.beaten >= 5 },
  { id: "half", name: "Half the present", how: "Rip 500,000 layers", done: (n) => n.ripped >= 500_000 },
  { id: "box", name: "Full toolbox", how: "Own every tool", done: (n) => n.owned >= TOOLS.length },
  { id: "big", name: "Boss of the boss", how: "Beat a mini boss", done: (n) => n.bosses >= 1 },
  { id: "bigger", name: "Garden hero", how: "Beat 4 mini bosses", done: (n) => n.bosses >= 4 },
  { id: "storm", name: "Bad weather, good cookies", how: "Stand in a cookie storm", done: (n) => n.storms >= 1 },
  { id: "cocoa", name: "Peace talks", how: "Calm the present with cocoa", done: (n) => n.cocoa >= 1 },
  { id: "friend", name: "Best friend", how: "Pet the kitten for 10 seconds", done: (n) => n.pets >= 10 },
  { id: "claus", name: "Final Claus", how: "Feed Santa until he is full", done: (n) => n.santa >= SANTA },
];
export const KITTEN = 400;
/** The kitten adds 2% money for every achievement. */
export const purr = (kitten: boolean, goals: number) => (kitten ? 1 + goals * 0.02 : 1);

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
