/** The rooms on Verse8's game server (server/src/server.ts). Only a Verse8 build loads this. */
// The package's front door also loads React, which this game does not have.
import { GameServer } from "@agent8/gameserver/dist/src/server/GameServer.js";
import type { Ranks } from "./ranks";

const id = import.meta.env.VITE_AGENT8_VERSE!;
/** The preview has its own server, so tests never touch the real rooms. */
const verse = import.meta.env.DEV ? `${id}-preview` : id;
/** The server ended the connection for good, for example because of a second window. The diary must not fight about it. */
let ended = false;
let game: GameServer | undefined, dropped = (_code?: number) => {};
async function server() {
  game ??= new GameServer({ verse });
  if (!game.connected) {
    const gone = (code?: number) => { if (code && code >= 4400 && code < 4500) ended = true; dropped(code); }, config = { verse, onDisconnect: gone, onRsDisconnect: gone, onError: () => gone(), onRsError: () => gone() };
    if (!(await game.connect(config))) throw new Error("no connection");
  }
  return game;
}
const soon = <T>(work: Promise<T>) => Promise.race([work, new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), 12_000))]);
export const openRoom = (kit: string): Promise<string> => soon(server().then((s) => s.remoteFunction("openRoom", [kit])));
export const kitOf = (code: string): Promise<string | null> => soon(server().then((s) => s.remoteFunction("kitOf", [code])));
/** Anonymous play stats. */
export const diary = async (row: object) => { if (ended) throw new Error("ended"); return soon(server().then((s) => s.remoteFunction("diary", [row]))); };

/** Your own game, kept under your account. `at` is its version. */
export const kept = (code: string): Promise<{ at: number; text: string; rest: string } | null> => soon(server().then((s) => s.remoteFunction("kept", [code])));
export const keep = (code: string, text: string, rest: string, base: number): Promise<{ ok: true; at: number } | { ok: false; at: number; text: string }> => soon(server().then((s) => s.remoteFunction("keep", [code, text, rest, base])));

/** The fastest full unwraps, alone or together. */
export const ranks = (team: boolean): Promise<Ranks> => soon(server().then((s) => s.remoteFunction("ranks", [team])));
export const saveRank = (name: string, secs: number, team: boolean): Promise<Ranks> => soon(server().then((s) => s.remoteFunction("saveRank", [name, secs, team])));

/** Joins a room and returns how to talk to it. `closed` is called once: 4001 full, 4004 gone, 4400 do not try again. */
export async function join(code: string, news: (m: object) => void, closed: (code?: number) => void) {
  const s = await server();
  await s.joinRoom(code);
  let open = true, early: object[] | null = [];
  const off = s.onRoomMessage(code, "news", (m) => { if (early) early.push(m); else if (open) news(m); });
  const end = (why?: number) => { if (!open) return; open = false; dropped = () => {}; off(); closed(why && why >= 4400 && why < 4500 ? 4400 : why); };
  dropped = end;
  const hi = await s.remoteFunction("enter").catch(() => null);
  if (hi?.t !== "hi") { s.leaveRoom(); end(hi ? (hi.why === "full" ? 4001 : 4004) : 0); return; }
  if (!open) return;
  news(hi);
  // What the others did while you came in.
  early.forEach(news);
  early = null;
  return (text: string) => { if (open) s.remoteFunction("at", [JSON.parse(text)], { needResponse: false }).catch(() => {}); };
}
