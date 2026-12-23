import "./canvas";
import { kitten, krampus } from "../src/creatures";
import { elf, hire, portraits } from "../src/helpers";
import { hero } from "../src/hero";
import { monsters } from "../src/monsters";
import { HELPERS } from "../src/rules";
import { HOUSES, cottage, snowman } from "../src/world";
import { heldTools, reindeer, sittingSanta } from "../src/tools";

/** Everything that is sculpted in the game. */
export const everything = () => { heldTools(); reindeer(); sittingSanta(); kitten(); krampus(); hero(0); portraits(); HELPERS.forEach((h) => hire(h.id, 0)); Object.values(monsters).forEach((make) => make()); HOUSES.forEach((h) => cottage(...h)); [0, 1, 2, 3].forEach(elf); [[-1], [-1, 1], [0.6, -0.6]].forEach(snowman); };
