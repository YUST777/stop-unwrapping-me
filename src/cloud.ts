/**
 * Keeps your game on Verse8's server too. There the game sits inside another website, and Brave and Safari forget everything such a game stores as soon as you leave.
 * The browser still holds the copy that the game reads. This file fills it before the game starts, and sends it away while you play.
 */
import { ALONE, link, saveOf } from "./keys";

const ON = !!import.meta.env.VITE_AGENT8_VERSE, EVERY = 10_000;
const code = (link.get("room") ?? "").toUpperCase(), SAVE = saveOf(code), BASE = `${SAVE}-cloud`;
const get = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const set = (key: string, text: string) => { try { localStorage.setItem(key, text); } catch { /* Private windows cannot save. */ } };
/** Settings, keys and your name. Never the random number of the play stats, because it must not stand next to an account. */
const settings = () => { try { return JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k]) => k.startsWith(`${ALONE}-`) && !/-(who|run|cloud)$|-room-/.test(k)))); } catch { return "{}"; } };
const left = (text: string | null) => { try { return Number(JSON.parse(text || "null")?.left) || 1e6; } catch { return 1e6; } };

/** The version on the server that the copy in this browser comes from. */
let base = Number(get(BASE)) || 0, sent = "", last = 0, busy = false, stopped = false;
const based = (at: number) => { base = at; set(BASE, String(at)); };

async function pull() {
  const there = await (await import("./verse")).kept(code);
  if (!there) return;
  for (const [k, v] of Object.entries(JSON.parse(there.rest || "{}"))) if (k.startsWith(`${ALONE}-`) && typeof v === "string" && get(k) === null) set(k, v);
  const here = get(SAVE);
  // Two games that went different ways, for example on two devices: the one with more progress wins.
  if (here === null || (base !== there.at && left(there.text) < left(here))) set(SAVE, there.text);
  based(there.at);
}
/** Your game is back. It never fails: without an answer you play with what the browser has. */
export const pulled: Promise<void> = ON ? pull().catch(() => {}) : Promise.resolve();

/** Sends the game, not more often than every 10 seconds unless it is urgent. A closing page has no time to send, so these seconds can get lost. */
export async function push(urgent = false) {
  const text = get(SAVE), rest = settings();
  if (!ON || busy || stopped || text === null || text + rest === sent || (!urgent && Date.now() - last < EVERY)) return;
  busy = true;
  last = Date.now();
  try {
    const r = await (await import("./verse")).keep(code, text, rest, base);
    if (r.ok) (based(r.at), (sent = text + rest));
    // Somebody saved in between. Go on from there, but never write over a game with more progress.
    else if (left(text) <= left(r.text)) (based(r.at), (last = 0));
    else stopped = true;
  } catch { /* The next one tries again. */ }
  busy = false;
}
