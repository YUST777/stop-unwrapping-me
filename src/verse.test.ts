import { expect, mock, test } from "bun:test";

/** A stand-in for Verse8's client: what the server answers, and a way to push news. */
let answer: any, push = (_m: object) => {}, left = 0, asked: any[] = [], hang: any;
mock.module("@agent8/gameserver/dist/src/server/GameServer.js", () => ({
  GameServer: class {
    connected = false;
    async connect(config: any) { hang = config.onRsDisconnect; return (this.connected = true); }
    async joinRoom() {}
    leaveRoom() { left++; }
    onRoomMessage(_code: string, _type: string, f: (m: object) => void) { push = f; return () => {}; }
    async remoteFunction(name: string, args: any[] = []) { asked.push([name, ...args]); if (name === "enter") push({ t: "join", id: 2 }); return answer; }
  },
}));
process.env.VITE_AGENT8_VERSE = "test";
const { join } = await import("./verse");
const come = async () => { const news: any[] = [], closed: any[] = []; return { news, closed, say: await join("ABCDEF", (m) => news.push(m), (c) => closed.push(c)) }; };

test("hello comes first, then what happened while you came in, and a lost line is told once", async () => {
  answer = { t: "hi", id: 0 };
  const a = await come();
  push({ t: "at", id: 2 });
  expect(a.news.map((m) => m.t)).toEqual(["hi", "join", "at"]);
  a.say!(JSON.stringify({ n: 3 }));
  expect(asked.at(-1)).toEqual(["at", { n: 3 }]);
  hang(1006); hang(1006);
  expect(a.closed).toEqual([1006]);
});
test("a full room, a missing room and a second window end it for good", async () => {
  for (const [why, code] of [["full", 4001], ["gone", 4004]]) { answer = { t: "no", why }; const a = await come(); expect([a.closed, a.news, a.say]).toEqual([[code], [], undefined]); }
  expect(left).toBe(2);
  answer = { t: "hi", id: 0 };
  const b = await come();
  hang(4409);
  expect(b.closed).toEqual([4400]);
});
