import { TOTAL, bestTime, nick, num, tame, visit } from "./tame";

/**
 * The rooms for playing together, on Verse8's own game server.
 * A room keeps one number, the layers that are left, and passes messages on. Nothing here survives between two calls except $room and $global.
 * Every method of this class can be called by anybody, so helpers live outside it.
 * shortcut: the server believes how much a player says they ripped, check it when there are scores to win.
 */
const PLACES = 4, KIT = 60_000, KEEP = 5, SAVE_EVERY = 10_000, /** So many rows of play stats may one player write, about 40 hours. */ ROWS = 10_000;
const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", CODE = /^[A-HJ-NP-Z2-9]{6}$/;
/** Every place counts its own layers, so two players never write the same number. */
const leftOf = (s: any) => Math.max(1, (s.base ?? TOTAL) - [0, 1, 2, 3].reduce((sum, i) => sum + (s[`ripped${i}`] ?? 0), 0));
const places = (s: any): [string, number][] => Object.entries(s.places ?? {});
/** Tells everybody in the room except one. */
const tell = (s: any, but: string, news: object) => Promise.all(places(s).filter(([who]) => who !== but).map(([who]) => $room.sendMessageToUser("news", who, news)));
/** Without its kit a room is over, so nothing is written for a code that was never opened. */
const keep = async (code: string, s: any) => { if (s.open) await $global.updateCollectionItem("rooms", { __id: code, left: leftOf(s), done: !!s.done }); };
const find = async (code: string): Promise<any> => {
  try { return await $global.getCollectionItem("rooms", code); } catch (e) { if (/not found/i.test(String(e))) return null; throw e; }
};
const goodbye = (code: string, account: string) =>
  $lock(`places:${code}`, async () => {
    const s = await $room.getRoomState(), id = s.places?.[account];
    if (id === undefined) return;
    const { [account]: _, ...rest } = s.places;
    await $room.updateRoomState({ places: rest });
    await tell(s, account, { t: "leave", id });
    await keep(code, s);
  });

/** Friends are faster together, so they have their own list. */
const listOf = (team: boolean) => (team ? "fastest-together" : "fastest-alone");
/** The best 50, and you below them when you are slower. `mine` is new, so a query may not know it yet. */
const fastest = async (team: boolean, mine?: any) => {
  const list = listOf(team), me = $sender.account, found: any[] = await $global.getCollectionItems(list, { orderBy: [{ field: "secs", direction: "asc" }], limit: 50 });
  mine ??= found.find((r) => r.account === me) ?? (await $global.getCollectionItems(list, { filters: [{ field: "account", operator: "==", value: me }] }))[0];
  const rows = [...found.filter((r) => r.account !== me), ...(mine ? [mine] : [])].sort((a, b) => a.secs - b.secs);
  const last = mine && rows.length > 50 && rows[50].account === me ? 1 + (await $global.countCollectionItems(list, { filters: [{ field: "secs", operator: "<", value: mine.secs }] })) : 0;
  // Names are checked again here, so a new word on the list also hides old names.
  return rows.slice(0, last ? 51 : 50).map((r, i) => ({ place: i === 50 ? last : i + 1, name: nick(r.name) ?? "Secret Elf", secs: r.secs, me: r.account === me }));
};

/** Where the game of the caller is kept. Every room has its own. */
const mySave = async (code: unknown) => {
  if (code === "") return $sender.account;
  if (typeof code !== "string" || !CODE.test(code) || !(await find(code))) throw new Error("no such room");
  return `${$sender.account}-${code}`;
};
const readSave = async (id: string): Promise<any> => { try { return await $global.getCollectionItem("saves", id); } catch (e) { if (/not found/i.test(String(e))) return null; throw e; } };

export class Server {
  /** Your own game, or null. Nobody can ask for the game of somebody else. */
  async kept(code: string): Promise<object | null> {
    const it = await readSave(await mySave(code));
    return it && { at: it.at, text: it.text, rest: it.rest };
  }
  /** Keeps your game. `base` is the version it comes from. When another one was saved in between, nothing changes and you get that one. */
  async keep(code: string, text: string, rest: string, base: number): Promise<object> {
    if (typeof text !== "string" || text.length > KIT || typeof rest !== "string" || rest.length > 8000) throw new Error("too big");
    const id = await mySave(code);
    return $lock(`save:${id}`, async () => {
      const old = await readSave(id);
      if (old && old.at !== base) return { ok: false, at: old.at, text: old.text };
      const at = Math.max(Date.now(), (old?.at ?? 0) + 1);
      await $global.addCollectionItem("saves", { text, rest, at }, { id });
      return { ok: true, at };
    });
  }
  /** Opens a room with a copy of your save, and gives you its code. Your oldest rooms make space for new ones. */
  async openRoom(kit: string): Promise<string> {
    if (typeof kit !== "string" || kit.length > KIT) throw new Error("too big");
    const start = kit ? JSON.parse(kit) : {};
    return $lock(`open:${$sender.account}`, async () => {
      const mine: string[] = (await $global.getMyState(["rooms"])).rooms ?? [];
      let code = "";
      do code = Array.from({ length: 6 }, () => LETTERS[Math.floor(Math.random() * 32)]).join("");
      while (await find(code));
      await $global.addCollectionItem("rooms", { kit, left: num(start?.left ?? TOTAL, 1, TOTAL), done: false }, { id: code });
      for (const old of mine.slice(0, Math.max(0, mine.length + 1 - KEEP))) await $global.deleteCollectionItem("rooms", old);
      await $global.updateMyState({ rooms: [...mine, code].slice(-KEEP) });
      return code;
    });
  }
  /** The save a room started with, or null when there is no such room. */
  async kitOf(code: string): Promise<string | null> {
    return typeof code === "string" && CODE.test(code) ? ((await find(code))?.kit ?? null) : null;
  }

  async onRoomCreate(code: string): Promise<void> {
    const it = CODE.test(code) ? await find(code) : null;
    await $room.updateRoomState({ open: typeof it?.kit === "string", base: it?.left ?? TOTAL, done: !!it?.done, places: {}, ripped0: 0, ripped1: 0, ripped2: 0, ripped3: 0 });
  }
  /** Takes a place in the room you are in. */
  async enter(): Promise<object> {
    const me = $sender.account, code = $room.getId();
    return $lock(`places:${code}`, async () => {
      const s = await $room.getRoomState();
      if (!s.open) return { t: "no", why: "gone" };
      const there = places(s).filter(([who]) => s.$users.includes(who) && who !== me), before = s.places?.[me];
      const id = before ?? [0, 1, 2, 3].find((n) => !there.some(([, p]) => p === n));
      if (id === undefined || there.length >= PLACES) return { t: "no", why: "full" };
      await $room.updateRoomState({ places: Object.fromEntries([...there, [me, id]]) });
      if (before === undefined) await tell(s, me, { t: "join", id });
      return { t: "hi", id, left: leftOf(s), done: !!s.done, who: there.map(([, p]) => p) };
    });
  }
  /** What you did since the last message. */
  async at(m: any): Promise<void> {
    const me = $sender.account, code = $room.getId();
    if (!m || typeof m !== "object") return;
    const clean = tame(m), n = clean.n;
    let s = await $room.getRoomState();
    const id = s.places?.[me];
    if (id === undefined) return;
    if (n || m.done === true) {
      s = await $lock(`ripped:${code}:${me}`, async () => {
        const now: any = await $room.getRoomState(), mine = `ripped${id}`;
        now[mine] = (now[mine] ?? 0) + n;
        const done = !!now.done || (m.done === true && leftOf(now) <= 1.5), late = Date.now() - (now.saved ?? 0) > SAVE_EVERY;
        await $room.updateRoomState({ [mine]: now[mine], ...(done && { done }), ...(late && { saved: Date.now() }) });
        if (late || done !== !!now.done) await keep(code, { ...now, done });
        return { ...now, done };
      });
    }
    await tell(s, me, { t: "at", id, ...clean, done: !!s.done });
  }
  /** The fastest full unwraps. Accounts stay on the server. */
  async ranks(team: boolean): Promise<object> { return { rows: await fastest(team === true) }; }
  /** Saves your time under a name. A slower run keeps your best time and only changes the name. */
  async saveRank(name: unknown, secs: unknown, team: unknown): Promise<object> {
    const called = nick(name), time = bestTime(secs), list = listOf(team === true), account = $sender.account;
    if (!called) throw new Error("another name");
    if (!time) throw new Error("not possible");
    return $lock(`rank:${account}`, async () => {
      const [old] = await $global.getCollectionItems(list, { filters: [{ field: "account", operator: "==", value: account }] });
      const mine = { account, name: called, secs: Math.min(time, (old?.secs as number) ?? time), at: Date.now() };
      await $global.addCollectionItem(list, mine, { id: account });
      return { rows: await fastest(team === true, mine) };
    });
  }
  /** Anonymous play stats: one row with details, and one row that sums up the visit. The account is never written next to them. */
  async diary(row: unknown): Promise<boolean> {
    const v = visit(row);
    if (!v) throw new Error("bad row");
    return $lock(`diary:${$sender.account}`, async () => {
      const rows = ((await $global.getMyState(["rows"])).rows ?? 0) + 1;
      if (rows > ROWS) return false;
      const { who, s, n, text, sum } = v, at = Date.now();
      if (text) await $global.addCollectionItem("plays", { who, s, n, at, text }, { id: `${s}-${String(n).padStart(4, "0")}` });
      await $global.addCollectionItem("visits", { who, s, n, at, sum }, { id: s });
      await $global.updateMyState({ rows });
      return true;
    });
  }
  /** A lost connection frees the place at once. Who comes back takes a place again. */
  async onRoomDisconnect(code: string, account: string): Promise<void> { await goodbye(code, account); }
  async onRoomLeave(code: string, account: string): Promise<void> { await goodbye(code, account); }
}
