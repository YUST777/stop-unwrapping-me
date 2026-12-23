/** Playing together: every player has their own tools and money, and all rip the same million layers. */
export type Cut = [wall: number, x0: number, y0: number, x1: number, y1: number, width: number, /** A thrown tool leaves its own shape: its place in TOOLS. Then x1 is how far it is turned. */ shape?: number];
/** Which tool flew at which side and where. Side 4 is the boss. */
export type Shot = [tool: number, wall: number, x: number, y: number];
/** The fight: 0 waiting, 1 he is here, 2 beaten, 3 he got away. Then which boss, his life, his full life, the seconds left and his place next to the present. */
export type Fight = [state: number, which: number, life: number, max: number, t: number, x: number, z: number];
/** Rooms from an older server leave out the newer things. */
export type At = { id: number; x: number; z: number; yaw: number; hold: boolean; n: number; cuts: Cut[]; done: boolean; tool?: number; lv?: number; owned?: number; shots?: Shot[]; hit?: number; boss?: Fight };
type News = ({ t: "hi"; id: number; left: number; done: boolean; who: number[] }) | { t: "join" | "leave"; id: number } | ({ t: "at" } & At);

/** Where the rooms live: on Verse8 always on Verse8's own game server, anywhere else at VITE_ROOMS. Without both there is no button. */
const VERSE: string = import.meta.env?.VITE_AGENT8_VERSE ?? "";
export const SERVER: string = VERSE || (import.meta.env?.VITE_ROOMS ?? "");
const verse = () => import("./verse");
export const NAMES = ["Red", "Green", "Blue", "Gold"];

/** What a friend's computer sent becomes a save on this one, so only plain numbers and short words may pass. */
export function tidy(text: string): string {
  const plain = (v: unknown, deep: number): boolean =>
    v === null || typeof v === "boolean" || (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && /^[\w .:-]{0,60}$/.test(v)) ||
    (deep < 3 && typeof v === "object" && Object.keys(v!).length <= 400 && Object.entries(v!).every(([k, x]) => /^\w{1,30}$/.test(k) && plain(x, deep + 1)));
  try {
    const s = JSON.parse(text);
    if (!plain(s, 0) || !s || Array.isArray(s)) return "";
    if (!["left", "cash", "owned", "tool", "mile", "played"].every((k) => typeof s[k] === "number" && s[k] >= 0)) return "";
    if (!["owned", "tool", "mile"].every((k) => Number.isInteger(s[k])) || !Array.isArray(s.depth) || !s.depth.every((d: unknown) => Number.isInteger(d) && (d as number) >= 0)) return "";
    return JSON.stringify(s);
  } catch { return ""; }
}

const link = () => new URLSearchParams(globalThis.location?.search ?? "");
/** The room of this page. It is empty when you play alone. */
export const room = { code: "", kit: "", problem: "" };
export async function findRoom() {
  const code = (link().get("room") ?? "").toUpperCase();
  if (!code) return;
  try {
    if (!SERVER) throw 0;
    if (VERSE) {
      const kit = await (await verse()).kitOf(code);
      if (kit === null) room.problem = `There is no room ${code.slice(0, 6)}. Check the code.`;
      else { room.kit = tidy(kit); room.code = code; }
      return;
    }
    const r = await fetch(`${SERVER}/room/${encodeURIComponent(code)}`, { signal: AbortSignal.timeout(6000) });
    if (r.status === 404) room.problem = `There is no room ${code.slice(0, 6)}. Check the code.`;
    else if (!r.ok) throw 0;
    else { room.kit = tidy((await r.json()).kit); room.code = code; }
  } catch { room.problem = "The room did not answer. Try again in a moment."; }
}
/** Opens this page in a room, or alone. */
export function visit(code: string) {
  const u = new URL(location.href);
  if (code) u.searchParams.set("room", code);
  else u.searchParams.delete("room");
  // "?test=" and "?test" are the same page.
  location.href = u.href.replace("test=", "test");
}
export async function makeRoom(save: string): Promise<string> {
  if (VERSE) return (await verse()).openRoom(tidy(save));
  const r = await fetch(`${SERVER}/room`, { method: "POST", body: tidy(save), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("no room");
  return (await r.json()).code;
}

type Hear = { hi: (left: number, done: boolean, who: number[], id: number) => void; join: (id: number) => void; leave: (id: number) => void; at: (m: At) => void; lost: (why: string) => void };
export class Link {
  /** Layers you ripped that the room does not know yet. */
  owe = 0;
  cuts: Cut[] = [];
  shots: Shot[] = [];
  /** Damage you did to the boss that the leader does not know yet. */
  hit = 0;
  id = 9;
  done = false;
  ready = false;
  private say?: (text: string) => void;
  private tries = 0;
  private sent = "";
  private sentAt = 0;
  private me = crypto.randomUUID();
  constructor(private code: string, private hear: Hear) { this.connect(); }
  private connect() {
    if (VERSE) return void verse().then((v) => v.join(this.code, (m) => this.heard(m as News), (code) => this.closed(code))).then((say) => (this.say = say), () => this.closed());
    const ws = new WebSocket(`${SERVER.replace(/^http/, "ws")}/room/${this.code}/ws?me=${this.me}`);
    this.say = (text) => { if (ws.readyState === WebSocket.OPEN) ws.send(text); };
    ws.onmessage = (e) => this.heard(JSON.parse(e.data) as News);
    ws.onclose = (e) => this.closed(e.code);
  }
  private heard(m: News) {
    if (m.t === "hi") { this.tries = 0; this.ready = true; this.sent = ""; this.id = m.id; this.hear.hi(m.left, m.done, m.who, m.id); }
    else if (m.t === "at") this.hear.at(m);
    else this.hear[m.t](m.id);
  }
  private closed(code = 0) {
    const was = this.ready;
    this.ready = false;
    this.say = undefined;
    if (code === 4001) return this.hear.lost("This room is full. You rip alone here");
    if (code === 4004) return this.hear.lost("This room is gone. You rip alone here");
    if (code === 4400) return this.hear.lost("This room is open in another window. You rip alone here");
    if (was) this.hear.lost("Connection lost. Trying again");
    setTimeout(() => this.connect(), Math.min(10_000, 800 * 2 ** this.tries++));
  }
  /** Call it in every frame: it sends about six times a second while something changes, and every two seconds as a sign of life. */
  send(now: number, at: { x: number; z: number; yaw: number; hold: boolean; tool: number; lv: number; owned: number }, boss?: Fight) {
    if (!this.ready || !this.say || now - this.sentAt < 160) return;
    const key = `${at.x.toFixed(1)} ${at.z.toFixed(1)} ${at.yaw.toFixed(1)} ${at.hold} ${at.tool} ${at.lv} ${at.owned}`;
    if (key === this.sent && !this.owe && !this.cuts.length && !this.done && !this.shots.length && !this.hit && !boss?.[0] && now - this.sentAt < 2000) return;
    const round = (n: number) => Math.round(n * 1000) / 1000;
    this.say(JSON.stringify({ x: round(at.x), z: round(at.z), yaw: round(at.yaw), hold: at.hold, n: this.owe || undefined, cuts: this.cuts.length ? this.cuts.slice(-12).map((c) => c.map((n) => round(n ?? 0))) : undefined, done: this.done || undefined, tool: at.tool, lv: at.lv, owned: at.owned, shots: this.shots.length ? this.shots.slice(-8).map((s) => s.map(round)) : undefined, hit: this.hit ? round(this.hit) : undefined, boss: boss?.map(round) }));
    this.sent = key;
    this.sentAt = now;
    this.owe = 0;
    this.cuts.length = this.shots.length = this.hit = 0;
    this.done = false;
  }
}
