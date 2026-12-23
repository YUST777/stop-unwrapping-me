// The rooms for playing together. A room keeps one number, the layers that are left, and passes messages on.
// shortcut: the server believes how much a player says they ripped, check it when there are scores to win.
import { DurableObject } from "cloudflare:workers";

const TOTAL = 1_000_000, PLACES = 4, WEEK = 7 * 24 * 3600_000, KIT = 60_000, SILENT = 30_000;
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
// The game runs on more than one website, and a room holds nothing private.
const HEAD = { "access-control-allow-origin": "*", "content-type": "application/json", "cache-control": "no-store" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEAD });
const num = (v, a, b) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a);

export default {
  async fetch(req, env) {
    const [, room, code, ws] = new URL(req.url).pathname.split("/");
    if (room !== "room") return json({ error: "not found" }, 404);
    if (req.method === "POST" && !code) {
      if (Number(req.headers.get("content-length")) > KIT) return json({ error: "too big" }, 413);
      const kit = await req.text();
      if (kit.length > KIT) return json({ error: "too big" }, 413);
      let left = TOTAL;
      try { left = num(JSON.parse(kit || "{}").left ?? TOTAL, 1, TOTAL); } catch { return json({ error: "bad" }, 400); }
      for (let i = 0; i < 5; i++) {
        const name = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => LETTERS[n % 32]).join("");
        if (await env.ROOMS.getByName(name).open(kit, left)) return json({ code: name });
      }
      return json({ error: "busy" }, 503);
    }
    if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code ?? "")) return json({ error: "no room" }, 404);
    const it = env.ROOMS.getByName(code);
    if (ws === "ws") return req.headers.get("upgrade") === "websocket" ? it.fetch(req) : json({ error: "websocket only" }, 426);
    const kit = req.method === "GET" ? await it.kit() : null;
    return kit === null ? json({ error: "no room" }, 404) : json({ kit });
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => { this.room = await ctx.storage.get("room"); });
  }
  async open(kit, left) {
    if (this.room) return false;
    this.room = { left, done: false };
    await this.ctx.storage.put({ kit, room: this.room });
    await this.ctx.storage.setAlarm(Date.now() + WEEK);
    return true;
  }
  async kit() { return this.room ? ((await this.ctx.storage.get("kit")) ?? "") : null; }
  /** A room disappears after a week without players. */
  async alarm() {
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + WEEK);
    await this.ctx.storage.deleteAll();
    this.room = undefined;
  }
  async fetch(req) {
    const [mine, theirs] = Object.values(new WebSocketPair()), me = (new URL(req.url).searchParams.get("me") ?? "").slice(0, 40);
    const refuse = (code, why) => { theirs.accept(); theirs.close(code, why); return new Response(null, { status: 101, webSocket: mine }); };
    if (!this.room) return refuse(4004, "no room");
    let there = this.players();
    // The same player again after a lost connection, or somebody silent in a full room, gives up the place.
    const old = there.filter((p) => p.me === me || (there.length >= PLACES && Date.now() - p.at > SILENT));
    old.forEach((p) => this.leave(p.ws));
    there = there.filter((p) => !old.includes(p));
    if (there.length >= PLACES) return refuse(4001, "full");
    const id = [0, 1, 2, 3].find((n) => !there.some((p) => p.id === n));
    this.ctx.acceptWebSocket(theirs);
    theirs.serializeAttachment({ id, me, at: Date.now() });
    theirs.send(JSON.stringify({ t: "hi", id, left: this.room.left, done: this.room.done, who: there.map((p) => p.id) }));
    this.tell(theirs, { t: "join", id });
    await this.ctx.storage.setAlarm(Date.now() + WEEK);
    return new Response(null, { status: 101, webSocket: mine });
  }
  players() { return this.ctx.getWebSockets().map((ws) => ({ ws, ...ws.deserializeAttachment() })).filter((p) => !p.gone); }
  tell(from, o) {
    const text = JSON.stringify(o);
    for (const p of this.players()) if (p.ws !== from) try { p.ws.send(text); } catch { /* It is closing. */ }
  }
  async webSocketMessage(ws, text) {
    const p = ws.deserializeAttachment();
    if (p.gone) return;
    if (typeof text !== "string" || text.length > 3000) return this.leave(ws, 1009);
    // Nobody needs more than 20 messages in a second.
    const now = Date.now(), slot = Math.floor(now / 1000);
    if (p.slot === slot ? ++p.many > 20 : ((p.slot = slot), (p.many = 1), false)) return this.leave(ws, 1008);
    p.at = now;
    ws.serializeAttachment(p);
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (!m || typeof m !== "object") return;
    const n = num(m.n, 0, TOTAL), done = m.done === true && this.room.left - n <= 1.5 && !this.room.done;
    if (n || done) {
      this.room.left = Math.max(1, this.room.left - n);
      this.room.done ||= done;
      // Saving a few times a minute is enough, and the last layer is saved at once.
      if (done || now - (this.saved ?? 0) > 10_000) { this.saved = now; this.ctx.storage.put("room", this.room); }
    }
    const cuts = Array.isArray(m.cuts) ? m.cuts.slice(0, 12).filter(Array.isArray).map((c) => [num(c[0], 0, 3) | 0, ...[1, 2, 3, 4].map((i) => num(c[i], 0, 1)), num(c[5], 0, 3), num(c[6], 0, 63) | 0]) : [];
    // The tool in the hand, its level, how many tools, what was thrown at which side (4 is the boss), and the fight.
    const shots = Array.isArray(m.shots) ? m.shots.slice(0, 8).filter(Array.isArray).map((s) => [num(s[0], 0, 63) | 0, num(s[1], 0, 4) | 0, num(s[2], 0, 1), num(s[3], 0, 1)]) : [];
    const boss = Array.isArray(m.boss) && m.boss.length === 7 ? m.boss.map((v) => num(v, -1000, 1000)) : undefined;
    this.tell(ws, { t: "at", tool: num(m.tool, 0, 63) | 0, lv: num(m.lv, 0, 999) | 0, owned: num(m.owned, 1, 64) | 0, shots, hit: num(m.hit, 0, 30), boss, id: p.id, x: num(m.x, -60, 60), z: num(m.z, -60, 60), yaw: num(m.yaw, -1e4, 1e4), hold: m.hold === true, n, cuts, done: this.room.done });
  }
  leave(ws, code = 1000) {
    const p = ws.deserializeAttachment();
    if (!p || p.gone) return;
    ws.serializeAttachment({ ...p, gone: true });
    try { ws.close(code); } catch { /* Closed already. */ }
    this.tell(ws, { t: "leave", id: p.id });
    this.ctx.storage.put("room", this.room);
  }
  async webSocketClose(ws) { this.leave(ws); }
  async webSocketError(ws) { this.leave(ws); }
}
