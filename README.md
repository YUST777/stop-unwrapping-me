![Stop Unwrapping Me! A worried present, a ghost, fairies and a small dragon](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/banner.webp)

**A first-person Christmas game about one present with a million layers.** It can talk, and it would really like you to stop. Rip it anyway, buy sillier weapons, and find out what is inside.

[Play in your browser](https://stop-unwrapping-me.pages.dev/) · [How to play](#how-to-play) · [Credits](CREDITS.md)

Free, no account, on a computer or a phone. A full run takes about 45 minutes and saves by itself.

---

## A look around

![A whole sheet of red paper rolls off the present and around the corner](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/peel.webp)

*Swipe from edge to edge, and the whole sheet comes off in one piece.*

![All 15 weapons: hands, scissors, chainsaw, candy cane, bauble bombs, reindeer, snow cannon, fireplace, fireworks, penguin cannon, toy train, star wand, Santa's bell, moon lasso, snow globe](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/weapons.webp)

*A new weapon comes every three or four minutes. Drag any of them onto any key.*

![All 13 pets: ghost, scissor swarm, snowman, gnome, polar bear, broom, elf, yeti, gingerbread man, dragon, fairy, robot, snow owl](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/pets.webp)

*They rip while you rest, but you do most of the work.*

![All 6 bosses: Old Snowbeard, The Tangle, Fire Golem, King Krampus, Mad Christmas Tree, Iron Nutcracker](https://raw.githubusercontent.com/YUST777/stop-unwrapping-me/main/docs/bosses.webp)

*They want your money. Beat one, and you keep his power.*

Play alone, or with up to 4 friends on one present with a room code.

## How to play

1. Open [the game](https://stop-unwrapping-me.pages.dev/) and press **Unwrap it**.
2. **Rip:** hold the mouse on the paper and drag. On a phone, hold the red button.
3. **Buy:** every weapon has a number. Press it once to buy the weapon, then again any time to use it.
4. **Go faster:** hire helpers, upgrade your weapons, and beat the bosses for their powers.
5. **Get to the last layer.** What is inside stays a secret here.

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

On a phone, the left thumb walks, and the right thumb looks and rips. You can swap the sides in the settings.

## The bosses

| Boss | What hurts him | What he leaves you |
|---|---|---|
| King Krampus | Anything you throw | All money x2 |
| Mad Christmas Tree | The chainsaw | Your tool rips 70% wider |
| The Tangle | Scissors | Your tool rips twice as strong |
| Fire Golem | Snow | Your tool works 80% faster |
| Old Snowbeard | Fire | Half a side is enough |
| Iron Nutcracker | Fireworks | Helpers work 2.5 times as fast |

There is also a small Krampus who steals your money, golden cookies, Santa's sleigh, 248 trophies, and a kitten.

## Made for the jam

Made for the **Verse8 x VARCO Christmas Game Jam 2026**. The first commit is from 23 December 2026.

## Built with

- [three.js](https://threejs.org/) for the 3D, in TypeScript, bundled by [Vite](https://vite.dev/).
- [Bun](https://bun.sh/) for packages and tests.
- [Verse8](https://verse8.io/)'s game server for rooms, or a small [Cloudflare Worker](https://workers.cloudflare.com/) outside Verse8.

Every model, texture, sound and song is made in code. Only the narrator is recorded. The paper is real: each side has a mask that your tool tears into, so a side is done when the paper is gone, not when a timer says so.

## Project layout

```
src/
  boot.ts     the first small file: menu, intro, loading screen
  main.ts     the game: ripping, weapons, bosses, camera, screen
  rules.ts    all numbers: prices, power, how tough the paper is
  sim.ts      plays a full run without pictures, to test the balance
  world.ts    the garden, the snow, the sky
  verse.ts    rooms on Verse8
server/       the game server for Verse8
cloud/        the same rooms as a Cloudflare Worker
tools/        builds the icons, pictures and shapes
submission/   cover, preview video and texts for the jam
```

## Running it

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

On the dev server the game logs your play (keys, clicks, position, money, purchases) to `playlogs/` on your own computer. The built game never records anything.

<details>
<summary><b>Rooms and publishing</b></summary>

On Verse8 the rooms run on Verse8's own game server, in `server/`. A build with `VITE_AGENT8_VERSE` uses it and never another one. `bunx @agent8/gameserver-node test` checks it.

Outside Verse8 the game can use the Worker in `cloud/`, when `VITE_ROOMS` holds its address. Without either, the **Play together** button is hidden.

- **Test it:** `bunx wrangler dev --config cloud/wrangler.jsonc`, then `bun cloud/rooms.check.ts`, and put `VITE_ROOMS=http://localhost:8787` in `.env.local`.
- **Publish it:** `bunx wrangler deploy --config cloud/wrangler.jsonc`, then `VITE_ROOMS=https://stop-unwrapping-me.pages.dev bun run build`, then `bunx wrangler pages deploy --branch main` in `pages/`.

</details>

## Credits

The narrator's voice was made with [ElevenLabs](https://elevenlabs.io) on the free plan (non-commercial terms). The songs are two old carols, "Deck the Halls" and "Jingle Bells". Claude Code helped with the code, and ChatGPT with sketches of some models. The game is free, with no ads or purchases. See [CREDITS.md](CREDITS.md).
