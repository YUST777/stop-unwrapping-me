<p align="center"><a href="https://verse8.io/J4E5y8s"><img src="https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/header.webp" alt="Stop Unwrapping Me! A screaming present between its bosses, with a yeti, a polar bear, a dragon and an elf watching" width="100%"></a></p>

<h3 align="center">One present. One million layers. It would really like you to stop.</h3>

<p align="center"><b><a href="https://verse8.io/J4E5y8s">Play it free on Verse8</a></b> · <b><a href="https://youtu.be/usg5oyezMmY">Watch the trailer</a></b><br>No account. Computer or phone. Alone or with friends. About 45 minutes, and it saves by itself.</p>

<p align="center"><a href="https://verse8.io/J4E5y8s"><img src="https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/play.webp" alt="Ripping the present with a chainsaw, a toy train and fireworks" width="100%"></a></p>

## 15 weapons

You start with your bare hands. A new weapon comes every three or four minutes, and they get sillier.

![Hands, scissors, chainsaw, candy cane, bauble bombs, reindeer, snow cannon, fireplace, fireworks, penguin cannon, toy train, star wand, Santa's bell, moon lasso and snow globe](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/all-weapons.webp)

## 13 pets

They rip while you rest. You still do most of the work.

![Ghost, scissor swarm, snowman, gnome, polar bear, broom, elf, yeti, gingerbread man, dragon, fairy, robot and snow owl](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/all-pets.webp)

## 6 bosses

They come for your money. Find what hurts them, and their power is yours for a while.

![Old Snowbeard, The Tangle, Fire Golem, King Krampus, Mad Christmas Tree and Iron Nutcracker](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/all-bosses.webp)

<details>
<summary><b>What hurts them, and what they leave you</b> (spoilers)</summary>

| Boss | What hurts him | What he leaves you |
|---|---|---|
| King Krampus | Anything you throw | All money x2 |
| Mad Christmas Tree | The chainsaw | Your tool rips 70% wider |
| The Tangle | Scissors | Your tool rips twice as strong |
| Fire Golem | Snow | Your tool works 80% faster |
| Old Snowbeard | Fire | Half a side is enough |
| Iron Nutcracker | Fireworks | Helpers work 2.5 times as fast |

</details>

## The sound: made with VARCO

The sound effects, the ambience and the theme song were made for this game with [VARCO Sound](https://sound.varco.ai), through Verse8 MCP.

| | What you hear |
|---|---|
| **12 weapons** | Each has its own hit, from a cracking candy cane to the falling moon |
| **By hand** | Paper that tears, scissors that snip, a chainsaw that runs |
| **6 bosses** | Each has its own roar, and sounds like fur, wood, cable, stone, snow or iron when you hit him |
| **The garden** | Wind, footsteps in the snow, and a campfire that gets louder when you walk up to it |

Most hits and all footsteps have several takes, so they do not repeat at once.

Two themes take turns: the new song from VARCO, and the old carols "Deck the Halls" and "Jingle Bells", played by the game's own code. The carols get faster and richer with your first six weapons.

## How to play

1. **Rip.** Hold the mouse on the paper and drag. The yellow circle fills as the paper tears. When it is full, that side loses a layer.
2. **Buy.** Every weapon has a number. Press it to buy the weapon, then again to use it.
3. **Grow.** Hire pets, upgrade your weapons, beat the bosses.
4. **Reach the last layer.** What is inside stays a secret here.

On a phone, the left thumb walks. Hold the red button to rip, and drag anywhere around it to look.

**With friends:** press **Play together**, and share the room code. Up to four of you rip the same present.

<details>
<summary><b>All keys</b></summary>

| Key | What it does |
|---|---|
| Mouse, WASD | Look and rip, walk |
| 1 to 9 | Buy or take a weapon |
| R | Change the weapon on key 9 |
| 0 | Buy the next weapon, from the tenth on |
| I | Drag weapons to other slots |
| P or Tab | Shop |
| E | Buy the best thing you can pay |
| F | Sit by the fire and roast marshmallows |
| T, M, Esc | Trophies, sound, settings |

</details>

## How it is made

Made for the **Verse8 x VARCO Christmas Game Jam 2026** with [three.js](https://threejs.org/), TypeScript, [Vite](https://vite.dev/) and [Bun](https://bun.sh/). A tour of the code and the balance is in [index.md](index.md). Rooms run on [Verse8](https://verse8.io/)'s game server, or on a small [Cloudflare Worker](https://workers.cloudflare.com/).

Every model and texture is made in code. The small sounds between the VARCO ones are made in code too. The paper is real: each side has a mask that your weapon tears into, so a side is done when the paper is gone, not when a timer says so.

<details>
<summary><b>Run it yourself</b></summary>

You need [Bun](https://bun.sh/).

```sh
bun install
bun run dev
```

| Command | What it does |
|---|---|
| `bun run dev` | Start the game while you edit |
| `bun run build` | Build it into `dist/` |
| `bun run typecheck` | Type-check |
| `bun test` | Check the rules and simulate a full run, so the balance stays honest |
| `bun tools/balance.ts` | Compare your newest real run with the simulated one |
| `bun tools/tune.ts` | Solve the prices, the paper and the planned speed |
| `bun tools/fastest.ts` | Evolve players who try to finish too fast |

On the dev server the game logs your play (keys, clicks, position, money, purchases) to `playlogs/` on your own computer. On Verse8 the game saves anonymous play stats (progress, purchases, bosses, position, speed, errors, screen size and language, with a random number instead of a name), to find where it is too slow or too hard. It starts when you press play, which accepts the terms in the menu, and you can turn it off in the settings. No other build records anything.

</details>

<details>
<summary><b>Project layout</b></summary>

```
src/
  boot.ts     the first small file: menu, intro, loading screen
  main.ts     the game: ripping, weapons, bosses, camera, screen
  rules.ts    all numbers: prices, power, how tough the paper is
  sim.ts      plays a full run without pictures, to test the balance
  world.ts    the garden, the snow, the sky
  verse.ts    rooms on Verse8
  cloud.ts    keeps your game on Verse8, because some browsers forget it
server/       the game server for Verse8
cloud/        the same rooms as a Cloudflare Worker
tools/        builds the icons, pictures and shapes
submission/   cover, preview video and texts for the jam
```

</details>

<details>
<summary><b>Rooms and publishing</b></summary>

On Verse8 the rooms run on Verse8's own game server, in `server/`. A build with `VITE_AGENT8_VERSE` uses it and never another one. `bunx @agent8/gameserver-node test` checks it.

Outside Verse8 the game can use the Worker in `cloud/`, when `VITE_ROOMS` holds its address. Without either, the **Play together** button is hidden.

- **Test it:** `bunx wrangler dev --config cloud/wrangler.jsonc`, then `bun cloud/rooms.check.ts`, and put `VITE_ROOMS=http://localhost:8787` in `.env.local`.
- **Publish it:** `bunx wrangler deploy --config cloud/wrangler.jsonc`, then `VITE_ROOMS=https://stop-unwrapping-me.pages.dev bun run build`, then `bunx wrangler pages deploy --branch main` in `pages/`.

</details>

## Credits

The narrator's voice was made with [ElevenLabs](https://elevenlabs.io) on the free plan (non-commercial terms). Sound effects, ambience and the new theme song were made with [VARCO Sound](https://sound.varco.ai) (non-commercial use). The other theme is two old carols, "Deck the Halls" and "Jingle Bells". Claude Code helped with the code, and ChatGPT with sketches of some models. The game is free, with no ads or purchases. See [CREDITS.md](CREDITS.md).
