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

Drag to rip, WASD to walk, P or Tab for the shop, 1 to 9 for tools, E to buy the best thing you can pay, F to sit by the fire (hold the mouse to roast, Q for the phone, scroll for the next video), Q to buy the next thing, M to mute.

## Playing together

Up to 4 players share one present through a small room server in `server/` (a Cloudflare Worker with a Durable Object).
The game shows "Play together" only when `VITE_ROOMS` holds the address of that server.
Local test: `bunx wrangler dev --config server/wrangler.jsonc`, then `bun server/rooms.check.ts`, and put `VITE_ROOMS=http://localhost:8787` in `.env.local`.
Publish: `bunx wrangler deploy --config server/wrangler.jsonc`, `VITE_ROOMS=https://stop-unwrapping-me.pages.dev bun run build`, then `bunx wrangler pages deploy --branch main` in `pages/`.
