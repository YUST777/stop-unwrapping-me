import type { Helper, Tool } from "./rules";
import { bell, puff, take, tone, type Take } from "./sound";

/** Small sounds for everything that happens. `v` is how loud, 1 is right next to you. */
type Play = (v?: number) => void;
const later = (ms: number, f: () => void) => setTimeout(f, ms);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const row = (notes: number[], gap: number, f: (n: number, i: number) => void) => notes.forEach((n, i) => later(i * gap, () => f(n, i)));
const thud = (low: number, v: number) => { tone(low * 2, low, 0.22, 0.5 * v, "sine", 0.3); puff(320, 0.12, 0.35 * v, 90, 0.2); };
const glass = (v: number, n = 5) => { for (let i = 0; i < n; i++) later(i * rand(12, 34), () => tone(rand(2400, 5200), rand(1800, 3600), rand(0.05, 0.16), 0.06 * v, "triangle", 0.6)); };
const creak = (from: number, to: number, long: number, v: number) => { for (let i = 0; i < 9; i++) later((i / 9) * long * 1000, () => tone(from + ((to - from) * i) / 9 + rand(-8, 8), from * 0.9, 0.05, 0.1 * v, "sawtooth", 0.2)); };
const growl = (low: number, long: number, v: number) => { tone(low * 1.5, low, long, 0.26 * v, "sawtooth", 0.5); tone(low * 1.53, low * 0.97, long, 0.2 * v, "square", 0.4); puff(low * 6, long, 0.35 * v, low * 3, 0.4); };
const crackle = (v: number, n = 8) => { for (let i = 0; i < n; i++) later(rand(0, 420), () => puff(rand(900, 3600), rand(0.012, 0.04), rand(0.1, 0.3) * v)); };
/** The sound made with VARCO, or the one made in code while that is still loading. */
const real = (name: Take, mix: number, made: Play): Play => (v = 1) => { if (!take(name, mix * v)) made(v); };
export const coins: Play = (v = 1) => { for (let i = 0; i < 9; i++) later(i * rand(28, 60), () => { const f = rand(2300, 3900); tone(f, f * 0.985, 0.09, 0.07 * v, "square", 0.3); tone(f * 1.5, f * 1.48, 0.14, 0.05 * v, "sine", 0.4); }); };
/** An old till: a drawer and a bell. */
export const till: Play = real("till", 0.45, (v = 1) => { puff(1800, 0.05, 0.25 * v, 900); tone(170, 90, 0.07, 0.18 * v, "square"); later(60, () => bell(2093, 0.07 * v)); });
export const click: Play = (v = 1) => { tone(820, 520, 0.035, 0.09 * v, "triangle"); puff(2600, 0.018, 0.1 * v); };
export const step: Play = real("step", 0.06, (v = 1) => { puff(rand(800, 1300), 0.07, 0.11 * v, 420); later(45, () => puff(rand(1900, 2900), 0.035, 0.05 * v)); });
export const ouch: Play = (v = 1) => { thud(52, v); tone(420, 120, 0.28, 0.16 * v, "sawtooth", 0.3); later(70, () => coins(v)); };
export const swish: Play = (v = 1) => puff(380, 0.32, 0.5 * v, 2200, 0.3);

/** Together: the code gives the deep punch, the recording gives the fur, wood or iron. */
const both = (name: Take, mix: number, made: Play): Play => (v = 1) => { made(take(name, mix * v) ? 0.6 * v : v); };
/** The sound of each hole. It plays together with the bang. */
export const HIT: Partial<Record<Tool["id"], Play>> = {
  cane: real("cane", 0.6, (v = 1) => { tone(1500, 900, 0.05, 0.16 * v, "square"); tone(760, 700, 0.16, 0.12 * v, "triangle", 0.4); puff(2600, 0.12, 0.3 * v, 900); }),
  bauble: real("bauble", 0.4, (v = 1) => glass(1.4 * v, 9)),
  deer: real("deer", 0.8, (v = 1) => { thud(60, v); row([0, 1, 2, 3], 55, () => thud(110, 0.35 * v)); later(120, () => { tone(520, 760, 0.12, 0.09 * v, "sawtooth", 0.5); later(130, () => tone(700, 430, 0.25, 0.09 * v, "sawtooth", 0.5)); }); }),
  snow: real("snow", 0.45, (v = 1) => { puff(1500, 0.1, 0.35 * v, 380); tone(230, 90, 0.07, 0.2 * v); }),
  fire: real("fire", 0.25, (v = 1) => { puff(500, 0.3, 0.32 * v, 1700, 0.2); crackle(0.7 * v, 4); }),
  rocket: real("rocket", 0.25, (v = 1) => { crackle(1.6 * v, 14); later(150, () => crackle(1.2 * v, 12)); row([1568, 1976, 2637], 60, (f) => tone(f, f * 0.7, 0.2, 0.04 * v, "sine", 0.7)); }),
  penguin: real("penguin", 0.6, (v = 1) => { tone(300, 110, 0.12, 0.3 * v, "triangle"); later(90, () => tone(900, 1350, 0.08, 0.08 * v, "square", 0.2)); later(190, () => tone(1250, 720, 0.16, 0.08 * v, "square", 0.2)); }),
  train: real("train", 0.6, (v = 1) => { row([0, 1, 2, 3, 4, 5], 75, (_, i) => { thud(74, 0.5 * v); tone(i % 2 ? 1900 : 1500, 1300, 0.05, 0.09 * v, "square", 0.3); }); later(470, () => puff(4200, 0.7, 0.3 * v, 2200, 0.5)); }),
  wand: real("wand", 0.35, (v = 1) => { row([1047, 1319, 1568, 2093, 2637, 3136], 42, (f) => bell(f, 0.06 * v)); glass(v, 6); }),
  sleigh: real("sleigh", 0.6, (v = 1) => { row([0, 1, 2, 3, 4], 70, () => { tone(4300, 4100, 0.12, 0.07 * v, "sine", 0.6); puff(7200, 0.05, 0.16 * v); }); later(110, () => { tone(175, 130, 0.22, 0.24 * v, "sawtooth", 0.5); later(280, () => tone(165, 105, 0.4, 0.24 * v, "sawtooth", 0.5)); }); }),
  moon: real("moon", 1.1, (v = 1) => { tone(64, 24, 1.3, 0.6 * v, "sine", 0.7); creak(140, 60, 0.6, v); later(220, () => bell(196, 0.16 * v)); }),
  globe: real("globe", 0.6, (v = 1) => { tone(36, 420, 0.5, 0.3 * v, "sine", 0.6); later(420, () => { glass(1.6 * v, 14); tone(1800, 60, 0.5, 0.14 * v, "sawtooth", 0.6); }); }),
};
/** You take a tool into your hand. */
export const DRAW: Record<Tool["id"], Play> = {
  hands: () => { puff(900, 0.06, 0.25, 500); later(80, () => puff(1200, 0.05, 0.25, 700)); }, scissors: () => { tone(3400, 2600, 0.05, 0.08, "triangle", 0.2); later(90, () => tone(3900, 3000, 0.06, 0.09, "triangle", 0.2)); }, saw: () => { creak(60, 120, 0.25, 1); later(230, () => tone(70, 190, 0.35, 0.16, "sawtooth")); },
  cane: () => row([784, 988], 60, (f) => tone(f, f, 0.12, 0.08, "triangle", 0.3)), bauble: () => glass(0.8, 3), deer: () => row([0, 1, 2], 70, () => { tone(4300, 4100, 0.1, 0.06, "sine", 0.5); }), snow: () => { puff(400, 0.25, 0.3, 1500); }, fire: () => { puff(500, 0.3, 0.25, 1500); crackle(0.8, 6); }, rocket: () => { tone(900, 1500, 0.08, 0.07, "square"); crackle(0.5, 5); }, penguin: () => { tone(800, 1300, 0.09, 0.08, "square", 0.1); later(110, () => tone(1200, 760, 0.12, 0.08, "square", 0.1)); },
  train: () => { puff(3200, 0.12, 0.25, 1800); later(170, () => puff(3000, 0.12, 0.25, 1700)); }, wand: () => row([1568, 2093, 2637], 55, (f) => bell(f, 0.05)), sleigh: () => row([0, 1, 2, 3], 60, () => puff(7200, 0.05, 0.14)), moon: () => { tone(90, 180, 0.5, 0.18, "sine", 0.5); bell(392, 0.05); }, globe: () => { tone(300, 60, 0.4, 0.13, "sine", 0.5); glass(0.6, 4); },
};
/** What each helper sounds like when it starts a job, and when you hire it. */
export const WORK: Record<Helper["id"], Play> = {
  elf: (v = 1) => row([1175, 1568], 70, (f) => tone(f, f * 1.12, 0.07, 0.05 * v, "triangle", 0.2)),
  flyer: (v = 1) => row([0, 1, 2], 95, () => { tone(3600, 2500, 0.04, 0.08 * v, "triangle", 0.2); puff(5200, 0.03, 0.12 * v); }),
  snowman: (v = 1) => puff(500, 0.12, 0.12 * v, 200),
  ginger: (v = 1) => row([0, 1, 2, 3, 4], 80, (_, i) => tone(i % 2 ? 620 : 520, 330, 0.05, 0.08 * v, "triangle")),
  broom: (v = 1) => row([0, 1, 2, 3], 150, (_, i) => puff(i % 2 ? 2600 : 1700, 0.13, 0.16 * v, i % 2 ? 1500 : 2700)),
  bear: (v = 1) => growl(70, 0.4, 0.5 * v),
  owl: (v = 1) => { tone(430, 370, 0.16, 0.11 * v, "sine", 0.6); later(230, () => tone(440, 350, 0.34, 0.12 * v, "sine", 0.7)); },
  robot: (v = 1) => { row([660, 880, 550], 75, (f) => tone(f, f, 0.05, 0.05 * v, "square")); later(240, () => tone(190, 230, 0.7, 0.05 * v, "sawtooth")); },
  ghost: (v = 1) => { tone(330, 620, 0.5, 0.08 * v, "sine", 0.9); later(420, () => tone(620, 290, 0.7, 0.08 * v, "sine", 0.9)); },
  fairy: (v = 1) => row([2093, 2637, 3136, 3951], 60, (f) => bell(f, 0.035 * v)),
  gnome: (v = 1) => { puff(6000, 0.05, 0.3 * v, 2200); tone(1900, 120, 0.2, 0.1 * v, "sawtooth", 0.5); },
  dragon: (v = 1) => { puff(420, 0.55, 0.3 * v, 1500, 0.2); tone(520, 300, 0.2, 0.06 * v, "sawtooth", 0.3); crackle(0.6 * v, 6); },
  yeti: (v = 1) => { thud(46, 0.8 * v); tone(150, 210, 0.25, 0.1 * v, "sawtooth", 0.4); },
};
type BossId = "king" | "tree" | "tangle" | "golem" | "frosty" | "nut";
/** The bosses shout when they land and when they throw. */
export const ROAR: Record<BossId, Play> = {
  king: real("king", 0.9, (v = 1) => { growl(58, 1.1, v); later(260, () => tone(330, 180, 0.5, 0.12 * v, "sawtooth", 0.6)); later(500, () => bell(262, 0.12 * v)); }),
  tree: real("tree", 0.9, (v = 1) => { creak(150, 60, 0.8, 1.6 * v); growl(74, 0.9, 0.7 * v); puff(3800, 0.6, 0.25 * v, 1800, 0.4); }),
  tangle: real("tangle", 0.9, (v = 1) => { for (let i = 0; i < 12; i++) later(i * 55, () => { tone(120, 118, 0.045, 0.2 * v, "square", 0.2); puff(rand(4000, 7000), 0.03, 0.25 * v); }); tone(60, 58, 0.8, 0.2 * v, "sawtooth", 0.3); }),
  golem: real("golem", 0.9, (v = 1) => { growl(42, 1.2, 1.1 * v); crackle(1.6 * v, 16); thud(40, v); }),
  frosty: real("frosty", 0.55, (v = 1) => { glass(1.3 * v, 10); tone(520, 170, 0.9, 0.14 * v, "sawtooth", 0.8); puff(700, 1, 0.4 * v, 2400, 0.6); }),
  nut: real("nut", 0.55, (v = 1) => { row([0, 1, 2, 3, 4], 110, () => { tone(480, 220, 0.05, 0.28 * v, "square", 0.2); puff(1900, 0.03, 0.4 * v); }); later(600, () => row([392, 392, 523], 110, (f) => tone(f, f, 0.12, 0.1 * v, "sawtooth", 0.5))); }),
};
/** His power moves into your tool. */
export const POWER: Record<BossId, Play> = {
  king: (v = 1) => { coins(1.4 * v); row([523, 659, 784, 1047], 90, (f) => tone(f, f, 0.22, 0.09 * v, "sawtooth", 0.5)); },
  tree: (v = 1) => { creak(70, 190, 0.7, 1.4 * v); row([392, 494, 587, 784], 120, (f) => bell(f, 0.09 * v)); },
  tangle: (v = 1) => { tone(70, 900, 0.6, 0.12 * v, "sawtooth", 0.5); for (let i = 0; i < 10; i++) later(i * 60, () => puff(rand(4000, 7500), 0.03, 0.28 * v)); later(620, () => bell(1568, 0.12 * v)); },
  golem: (v = 1) => { puff(240, 0.8, 0.5 * v, 2600, 0.4); crackle(1.6 * v, 14); tone(110, 440, 0.7, 0.14 * v, "sawtooth", 0.5); },
  frosty: (v = 1) => { glass(1.4 * v, 14); puff(6000, 0.9, 0.2 * v, 1500, 0.7); row([2637, 2093, 1568], 140, (f) => bell(f, 0.06 * v)); },
  nut: (v = 1) => { row([0, 1, 2, 3, 4, 5, 6, 7], 85, (_, i) => puff(1900, 0.03, (i % 4 ? 0.25 : 0.5) * v)); later(700, () => row([523, 523, 784], 130, (f) => tone(f, f, 0.16, 0.11 * v, "sawtooth", 0.5))); },
};
/** Its power is used up. */
export const fade: Play = (v = 1) => { tone(620, 210, 0.45, 0.09 * v, "triangle", 0.6); puff(1800, 0.35, 0.12 * v, 500, 0.4); };
/** You press buy and cannot pay. */
export const nope: Play = (v = 1) => row([196, 165], 90, (f) => tone(f, f * 0.96, 0.09, 0.1 * v, "square", 0.1));
/** Heavy feet, each boss with his own ground sound. */
export const STOMP: Record<BossId, Play> = { king: (v = 1) => thud(58, v), tree: (v = 1) => { thud(66, 0.7 * v); puff(3000, 0.15, 0.15 * v, 1500); }, tangle: (v = 1) => { puff(1300, 0.12, 0.25 * v, 500); glass(0.35 * v, 2); }, golem: (v = 1) => { thud(40, 1.3 * v); puff(260, 0.25, 0.4 * v, 120); }, frosty: (v = 1) => { thud(52, 0.9 * v); puff(1500, 0.12, 0.3 * v, 500); }, nut: (v = 1) => { tone(300, 160, 0.06, 0.24 * v, "square", 0.2); thud(80, 0.5 * v); } };
export const HURT: Record<BossId, Play> = { king: (v = 1) => tone(rand(230, 300), 150, 0.16, 0.13 * v, "sawtooth", 0.3), tree: (v = 1) => creak(190, 130, 0.14, 1.2 * v), tangle: (v = 1) => { tone(180, 90, 0.07, 0.18 * v, "square"); glass(0.6 * v, 2); }, golem: (v = 1) => puff(4200, 0.3, 0.35 * v, 2000, 0.3), frosty: (v = 1) => { puff(3000, 0.25, 0.3 * v, 1200, 0.3); tone(700, 420, 0.12, 0.07 * v, "triangle", 0.4); }, nut: (v = 1) => tone(rand(500, 700), 240, 0.06, 0.24 * v, "square", 0.3) };
/** What his body sounds like when something hits it: a deep punch, and then fur, wood, cable, stone, snow or iron. */
export const SMACK: Record<BossId, Play> = {
  king: both("fur", 1, (v = 1) => { thud(62, 1.5 * v); puff(1100, 0.09, 0.8 * v, 240); tone(210, 70, 0.1, 0.3 * v, "triangle"); }),
  tree: both("wood", 1, (v = 1) => { thud(84, 1.2 * v); tone(rand(520, 640), 170, 0.05, 0.3 * v, "square"); puff(2600, 0.07, 0.8 * v, 700); later(55, () => puff(4200, 0.16, 0.3 * v, 1800)); }),
  tangle: both("scissors", 1, (v = 1) => { thud(78, 1.1 * v); tone(120, 70, 0.11, 0.26 * v, "sawtooth"); later(20, () => puff(rand(4500, 6500), 0.05, 0.7 * v, 2500)); glass(0.8 * v, 3); }),
  golem: both("stone", 1.3, (v = 1) => { thud(46, 1.7 * v); puff(520, 0.11, 1 * v, 150); later(60, () => puff(1700, 0.06, 0.5 * v, 500)); crackle(0.9 * v, 5); }),
  frosty: both("snow", 1, (v = 1) => { thud(60, 1.3 * v); puff(2100, 0.13, 0.9 * v, 480); later(40, () => puff(3300, 0.09, 0.5 * v, 1300)); }),
  nut: both("iron", 0.9, (v = 1) => { thud(70, 1.2 * v); tone(rand(610, 660), 590, 0.3, 0.2 * v, "triangle", 0.5); tone(1730, 1690, 0.16, 0.1 * v, "square", 0.4); puff(2900, 0.04, 0.6 * v, 1200); }),
};
/** Your hands and blades on a boss. */
export const CHOP: Partial<Record<Tool["id"], Play>> = {
  hands: (v = 1) => { puff(1500, 0.05, 0.8 * v, 500); tone(180, 80, 0.08, 0.35 * v, "triangle"); },
  scissors: (v = 1) => { tone(3600, 2500, 0.05, 0.18 * v, "triangle", 0.2); puff(5200, 0.035, 0.6 * v, 2600); later(70, () => { tone(4100, 3100, 0.04, 0.14 * v, "triangle", 0.2); puff(4300, 0.03, 0.5 * v); }); },
  saw: (v = 1) => { tone(rand(118, 150), 84, 0.14, 0.24 * v, "sawtooth"); puff(rand(2400, 3400), 0.13, 0.55 * v, 1500); },
};
/** He falls over. */
export const FALL: Play = both("fall", 1.1, (v = 1) => { thud(34, 2 * v); puff(210, 0.5, 1 * v, 70, 0.5); later(170, () => thud(44, 0.9 * v)); });
/** Far away sounds of the night. They make the garden bigger. */
export const NIGHT: Play[] = [
  () => { WORK.owl(0.45); later(1500, () => WORK.owl(0.3)); }, () => row([523, 440, 349], 900, (f) => bell(f / 2, 0.035)), () => creak(90, 70, 0.7, 0.35), () => glass(0.35, 4), () => puff(300, 2.4, 0.12, 700, 0.8), () => row([0, 1, 2, 3, 4, 5], 190, () => tone(4300, 4150, 0.12, 0.014, "sine", 0.9)), () => { tone(520, 700, 0.12, 0.02, "sawtooth", 0.9); later(180, () => tone(690, 480, 0.4, 0.02, "sawtooth", 0.9)); }, () => { puff(420, 0.3, 0.12, 160, 0.6); later(180, () => puff(900, 0.25, 0.08, 300, 0.6)); },
];
