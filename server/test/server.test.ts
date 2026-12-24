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
