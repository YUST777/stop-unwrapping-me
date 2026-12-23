# Stop Unwrapping Me!

One present. A million layers. It has asked you very nicely to go home.

A first-person Christmas game for the browser. Rip the paper, buy sillier tools, hire elves, snowmen and polar bears, and find out what is inside. A full run takes about 45 minutes.

Made for the Verse8 x VARCO Christmas Game Jam 2026 with three.js, TypeScript and Vite. Every model, texture and sound is made in code. Only the narrator is recorded: his voice was made with [elevenlabs.io](https://elevenlabs.io) on the free plan, which allows non-commercial use with this credit. AI tools also helped with the code (Claude Code) and with sketches for some models (ChatGPT). The music is two old carols, "Deck the Halls" and "Jingle Bells". Licences of the font and the libraries are in `public/licenses.txt`.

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

Up to 4 players share one present. On Verse8 the rooms run on Verse8's own game server, in `server/`: a build with `VITE_AGENT8_VERSE` uses it and never another one.
`bunx @agent8/gameserver-node test` checks it.

A copy of the game outside Verse8 can use the small Cloudflare Worker in `cloud/` instead, when `VITE_ROOMS` holds its address. Without either, the Play together button is hidden.
Local test: `bunx wrangler dev --config cloud/wrangler.jsonc`, then `bun cloud/rooms.check.ts`, and put `VITE_ROOMS=http://localhost:8787` in `.env.local`.
Publish: `bunx wrangler deploy --config cloud/wrangler.jsonc`, `VITE_ROOMS=https://stop-unwrapping-me.pages.dev bun run build`, then `bunx wrangler pages deploy --branch main` in `pages/`.
