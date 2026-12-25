# STOP UNWRAPPING ME! A guide for AI agents and code reviewers

This page helps you to understand, run and check the game quickly. Every claim names the file or the command that proves it.

| | |
|---|---|
| **Play** | https://verse8.io/J4E5y8s (free, no account, computer or phone) |
| **Trailer** | https://youtu.be/usg5oyezMmY (1:50) |
| **Code** | https://github.com/YUST777/stop-unwrapping-me |
| **Made for** | Verse8 x VARCO Christmas Game Jam 2026 |
| **Kind** | 3D first-person clicker, alone or with up to 4 players |
| **Length** | About 45 minutes, with a real ending. It saves by itself |
| **Made with** | three.js, TypeScript, Vite, Bun, Verse8's game server (`@agent8/gameserver`) |
| **Sound** | Sound effects, ambience and theme song made with [VARCO Sound](https://sound.varco.ai) through Verse8 MCP |

## The idea in one minute

One Christmas present stands in the snow. It is wrapped in 1,000,000 layers of paper, it can talk, and it begs you to stop. You rip it anyway, first with bare hands, then with a chainsaw, a reindeer, a penguin cannon and a lasso for the moon.

What makes it different:

- **The clicker is physical.** You do not click a number. You tear real holes into real paper, and each weapon tears its own shape.
- **The thing you click has feelings.** The present laughs, begs, gets angry and tries tricks, while a dry narrator comments on what you do.
- **It ends.** The box gets smaller all the time, from 12 metres to 1.25 metres, down to the last layer. What is inside is at the end of this page, behind a spoiler warning.

## What happens in a game

1. **Rip.** Hold and drag. The yellow circle shows how much of the side in front of you is torn. A full circle takes off one layer of that side.
2. **Buy.** Ripping pays. 15 weapons, 13 helpers, a garden with 10 businesses, and more than 100 upgrades.
3. **Fight.** 6 bosses come for your money. Each one after the first is hurt by one weapon only, and leaves you a power for a while. Krampus sneaks in and steals.
4. **Rest.** Sit by the fire, roast marshmallows, scroll on your phone, pet the kitten.
5. **Finish.** Reach the last layer.

There are 248 trophies, golden cookies, special papers (gold pays triple, crackers explode, ice shatters) and Santa's sleigh, which drops presents.

**Controls on a computer:** mouse to look and rip, WASD to walk, 1 to 9 for weapons, P for the shop, E to buy the best thing you can pay, Esc for settings.
**On a phone:** left thumb walks, hold the red button to rip, drag anywhere around it to look. The settings have a choice for left-handed players.
**With friends:** Play together, open a room, share its code of six letters and digits.

## The balance, and how to check it

The pace is measured, not guessed. A simulated player (`src/sim.ts`) plays the whole game with the same rules, prices and paper as the real one. A solver (`tools/tune.ts`) then sets the weapon prices, the toughness of the paper and the planned speed.

Clicker games break easily: money buys power, power makes money, and a player who buys fast is done in minutes. An early version took a normal player 44 minutes, but somebody who held the mouse and pressed E and Q all the time needed 15. Higher prices do not fix that, so the paper braces itself (`PACE` and `braced` in `src/rules.ts`):

- every depth has a planned speed in layers per second,
- a player below it gets up to 1.5 times the layers,
- above it, less and less of the extra counts, and never more than 1.6 times the planned speed,
- the garden has the same ceiling, measured against what the paper pays (`tended`).

So a single player cannot finish in less than about 61 / 1.6 = 38 minutes, whatever they buy. Finding the perfect order of 1500 purchases is too hard to compute, so `tools/fastest.ts` evolves players who only want to be fast, and looks for a hole.

Full runs of the real game by a bot in a browser, on December 25, 2026:

| Player | Rips | Buys | Whole game |
|---|---|---|---|
| Relaxed | 50% of the time | one thing every 8 seconds | 70.2 min |
| Normal | 70% of the time | one thing every 3 seconds | 47.5 min |
| E and Q all the time | always | up to 13 things a second | 40.7 min |

The normal player got the 15 weapons at about 0, 2, 4, 6, 8, 10, 12, 17, 20, 23, 25, 29, 34, 38 and 41 minutes.

You cannot skip this with bare hands: 45 minutes of nonstop ripping without buying anything takes off about 3% of the layers (simulated).

`bun test` plays full simulated games each time, so a change that breaks the pace fails the tests. It also checks that a dearer weapon is always better, that helpers do less than a third of the work, that every boss can be beaten in time, that the shop never sells out and that every trophy can be reached.

## Where to look in the code

| File | What it holds |
|---|---|
| `src/boot.ts` | The first small file. The menu works at once, and the game loads behind it |
| `src/main.ts` | The game loop: ripping, weapons, bosses, camera, screen |
| `src/rules.ts` | Every number of the balance, with a comment that says why |
| `src/sim.ts`, `src/shop.ts` | The simulated player, and the shop that he shares with the real game |
| `src/gift.ts`, `src/papers.ts` | The present, its faces, the paper that tears, the special papers |
| `src/hand.ts`, `src/tools.ts`, `src/arsenal.ts`, `src/parts.ts` | The rigged hand, the 15 weapons, and the parts that upgrades bolt on |
| `src/helpers.ts`, `src/magic.ts` | The 13 helpers |
| `src/monsters.ts`, `src/creatures.ts` | The 6 bosses, Krampus and the kitten |
| `src/rig.ts` | The bones of the bosses: spine, elbows, wrists and knees on springs, so a hit runs through the body |
| `src/sfx.ts`, `src/sound.ts` | All sound effects and the music, made by code |
| `src/narrator.ts`, `src/remarks.ts` | The narrator, who knows what you did and never repeats a remark |
| `src/room.ts`, `src/verse.ts`, `server/src/` | Playing together on Verse8's game server |
| `src/*.test.ts` | The tests |

## Things worth a closer look

- **Paper that really tears.** Each side is a 24 x 24 grid for the rules and a mask for the picture. Rubbing an old hole pays nothing (`Side` in `src/rules.ts`).
- **Models come from code.** There are no downloaded 3D models, so the first load is small.
- **Sound effects and ambience are made with VARCO Sound for this game.**
  - `src/varco/takes.mp3` holds all takes, and `src/varco/takes.json` says where each one starts: 12 weapon hits, 6 boss roars, a hit for every boss body, ripping, scissors, chainsaw, footsteps, shop, wind and campfire.
  - `src/sfx.ts` says which sound belongs to what (`HIT`, `ROAR`, `SMACK`). `take` in `src/sound.ts` picks a different take each time and changes its pitch a little.
  - `loop` in `src/sound.ts` plays wind, ripping, chainsaw and campfire without a gap. The campfire follows your distance to it.
  - Until the file has loaded, a sound made in code plays instead.
- **Two themes take turns.** `src/varco/music.mp3` is the song made with VARCO. The other theme is two old carols that the code plays note by note, faster and with more instruments with your first six weapons (`setMusic` in `src/sound.ts`). The ending plays only the carols.
- **Slow shapes are baked.** `tools/bake.ts` stores sculpted shapes, and a test fails if a stored shape no longer matches its code.
- **One best thing to buy.** The E key picks what pays for itself first, by the same function that the simulated player uses (`pick` in `src/shop.ts`).
- **Rooms do not trust messages.** The server cuts everything a player sends to sensible numbers (`server/src/tame.ts`), and a test feeds it bad data.
- **Your game survives the browser.** On Verse8 the game sits inside another website, and Brave and Safari delete what such a game stores. So `src/cloud.ts` also keeps it on the game server under your account. An old copy never replaces a newer one, and of two different games the one with more progress wins (`keep` in `server/src/server.ts`).
- **It fits the window.** The menu and the numbers scale with the size of the game, from a small frame on the page to a big screen. Phones have their own controls.

## Run it

You need [Bun](https://bun.sh/).

```sh
bun install
bun run typecheck
bun test
bun run build
bun run dev
```

`bun tools/tune.ts 41 12` runs the solver in 12 rounds, so that the fastest player needs 41 minutes. `bun tools/fastest.ts 60 1` looks for a faster way for 60 seconds, with seed 1.

On the dev server only, `window.G` drives the game from a script: `G.stats()` for the state, `G.press`, `G.move` and `G.release` for the mouse, `G.step(seconds)` for the time.

## Honest limits

- The balance is measured with bots. How fast a person rips differs, so 45 minutes is a middle, not a promise.
- In a room, the server believes how many layers a player says they ripped. The leaderboard refuses times under 5 minutes, but a skilled cheater can still send a false one.
- The narrator's voice was made with ElevenLabs on the free plan, for non-commercial use. Claude Code helped with the code, and ChatGPT with sketches of some models. All credits are in [CREDITS.md](CREDITS.md).

## What is inside (spoiler)

A star. The present was keeping it warm for the big Christmas tree, which never had one. The star flies to the top, the tree lights up, and the present says that it is freezing now and asks you to wrap it again. So the last thing you do in a game about ripping is to wrap a present.
