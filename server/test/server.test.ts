import { tame } from "../src/tame";

const kit = JSON.stringify({ left: 1000, cash: 5 });
/** Makes this player the one who calls, inside the room. */
const as = (server: any, account: string, roomId = "__no_room__") => server.connect({ account, roomId });
const come = async (server: any, code: string, who: string) => { await server.simulateJoin(code, who); as(server, who, code); return server.enter(); };

describe("rooms", () => {
  test("a room opens and a friend gets the kit", async (server) => {
    as(server, "ann");
    const code = await server.openRoom(kit);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(await server.kitOf(code)).toBe(kit);
    expect(await server.kitOf("AAAAAA")).toBe(null);
    expect(await server.kitOf("no/room")).toBe(null);
  });
  test("a huge kit is refused", async (server) => {
    let refused = false;
    try { await server.openRoom("x".repeat(70_000)); } catch { refused = true; }
    expect(refused).toBe(true);
  });
  test("only the newest five rooms of a player stay", async (server) => {
    as(server, "ann");
    const codes: string[] = [];
    for (let i = 0; i < 6; i++) codes.push(await server.openRoom(kit));
    expect(await server.kitOf(codes[0])).toBe(null);
    expect(await server.kitOf(codes[1])).toBe(kit);
  });
  test("four places, everybody counts together, and the number stays when all leave", async (server) => {
    as(server, "ann");
    const code = await server.openRoom(kit);
    expect(await come(server, code, "ann")).toEqual({ t: "hi", id: 0, left: 1000, done: false, who: [] });
    expect((await come(server, code, "bob")).id).toBe(1);
    await server.at({ n: 200 });
    as(server, "ann", code);
    await server.at({ n: 300, done: true });
    await server.at({ n: "9" });
    await server.at({ n: -50 });
    const cat = await come(server, code, "cat");
    expect(cat.left).toBe(500);
    expect(cat.done).toBe(false);
    await come(server, code, "dan");
    expect((await come(server, code, "eve")).why).toBe("full");
    await server.simulateLeave(code, "eve");
    await server.simulateDisconnect(code, "bob");
    expect((await come(server, code, "fay")).id).toBe(1);
    for (const who of ["ann", "bob", "cat", "dan", "fay"]) await server.simulateLeave(code, who);
    expect((await come(server, code, "ann")).left).toBe(500);
  });
  test("the last layer opens for everybody", async (server) => {
    as(server, "ann");
    const code = await server.openRoom(kit);
    await come(server, code, "ann");
    await server.at({ n: 999 });
    await server.at({ done: true });
    expect((await come(server, code, "bob")).done).toBe(true);
  });
  test("your game is kept, only for you, and an old copy never replaces it", async (server) => {
    as(server, "ann");
    expect(await server.kept("")).toBe(null);
    const one = await server.keep("", kit, "{}", 0);
    expect(one.ok).toBe(true);
    const two = await server.keep("", "second", "{}", one.at);
    expect(two.ok).toBe(true);
    const late = await server.keep("", "from an old window", "{}", one.at);
    expect(late.ok).toBe(false);
    expect(late.text).toBe("second");
    expect((await server.kept("")).text).toBe("second");
    const code = await server.openRoom(kit);
    expect((await server.keep(code, "room game", "{}", 0)).ok).toBe(true);
    expect((await server.kept("")).text).toBe("second");
    as(server, "bob");
    expect(await server.kept("")).toBe(null);
    expect(await server.kept(code)).toBe(null);
    let refused = 0;
    for (const bad of [["AAAAAA", kit, "{}", 0], ["", "x".repeat(70_000), "{}", 0], ["", 5, "{}", 0], ["ann", kit, "{}", 0]]) try { await server.keep(...bad); } catch { refused++; }
    expect(refused).toBe(4);
  });
  test("play stats: good rows count, bad rows do not", async (server) => {
    as(server, "ann");
    const row = { who: "abcdefghij12", s: "abcdefghij34", n: 0, text: "{}", sum: "{}" };
    expect(await server.diary(row)).toBe(true);
    for (const bad of [null, "x", { ...row, who: "ann" }, { ...row, s: "../rooms" }, { ...row, n: -1 }, { ...row, text: "x".repeat(40_001) }, { ...row, sum: {} }]) {
      let refused = false;
      try { await server.diary(bad); } catch { refused = true; }
      expect(refused).toBe(true);
    }
  });
  test("leaderboard: best time stays, bad names and times do not get in", async (server) => {
    as(server, "ann");
    await server.saveRank("Ann", 3000, false);
    as(server, "bob");
    const both = await server.saveRank("  B0b   <b>", 2000, false);
    expect(both.rows).toEqual([{ place: 1, name: "B0b b", secs: 2000, me: true }, { place: 2, name: "Ann", secs: 3000, me: false }]);
    const slower = await server.saveRank("Bobby", 5000, false);
    expect(slower.rows[0]).toEqual({ place: 1, name: "Bobby", secs: 2000, me: true });
    expect((await server.ranks(true)).rows).toEqual([]);
    // A real player did it in 14:55.
    expect((await server.saveRank("duck", 895, false)).rows[0].secs).toBe(895);
    for (const [name, secs] of [["Sh1t", 2000], ["", 2000], ["<>", 2000], [5, 2000], ["Eve", 60], ["Eve", NaN], ["Eve", "2000"]]) {
      let refused = false;
      try { await server.saveRank(name, secs, false); } catch { refused = true; }
      expect(refused).toBe(true);
    }
    as(server, "ali");
    expect((await server.saveRank("\u064a\u0648\u0633\u0641", 2500, false)).rows[1].name).toBe("\u064a\u0648\u0633\u0641");
  });
  test("a code nobody opened is no room", async (server) => {
    expect((await come(server, "BBBBBB", "ann")).why).toBe("gone");
    expect(await server.kitOf("BBBBBB")).toBe(null);
  });
  test("wild numbers are cut", async () => {
    const m: any = tame({ hold: 1, x: 999, n: "9", cuts: [[1, 0, 0, 9, 1, 0.2], "no"], tool: 6, lv: 5000, shots: [[6, 9, 0.5, -3], "no"], hit: 99, boss: [1, 2] });
    expect([m.x, m.n, m.hold, m.lv, m.hit]).toEqual([60, 0, false, 999, 30]);
    expect(m.cuts).toEqual([[1, 0, 0, 1, 1, 0.2, 0]]);
    expect(m.shots).toEqual([[6, 4, 0.5, 0]]);
    expect(m.boss).toBeUndefined();
  });
});
