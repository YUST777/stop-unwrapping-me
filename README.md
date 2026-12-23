# Stop Unwrapping Me!

One present. A million layers. It has asked you very nicely to go home.

A first-person Christmas game for the browser. Rip the paper, buy sillier tools, hire elves, snowmen and polar bears, and find out what is inside. A full run takes about half an hour.

Made for the Verse8 x VARCO Christmas Game Jam 2026 with three.js, TypeScript and Vite. Every model, texture and sound is made in code. Built with the help of Claude Code.

## Run it

```
bun install
bun run dev
```

`bun test` checks the rules and simulates a full run, so the balance stays honest.

On the dev server the game also logs real play (keys, clicks, position, money, purchases) to `playlogs/` on your own computer. `bun tools/balance.ts` compares the newest log with the simulated run. The built game never records anything.

## Controls

Drag to rip, WASD to walk, hold Tab or the right mouse button for the wheel, 1 to 6 for tools, E to upgrade, F to sit by the fire (hold the mouse to roast, Q for the phone, scroll for the next video), Q to buy the next thing, M to mute.
