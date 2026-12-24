/** One visit of one player: collects what happens and sends it in rows. */
type Row = { who: string; s: string; n: number; text: string; sum: string };
const MARKS = [999_999, 900_000, 750_000, 500_000, 250_000, 100_000, 10_000, 1];
/** What a visit looks like in one row. The report (tools/plays.ts) reads this. */
export type Sum = { secs: number; stage: string; from?: number; left?: number; cash?: number; played?: number; started?: number; facts: Record<string, unknown>; first: Record<string, number>; buys: number; marks: Record<string, number>; last: string[]; fps?: number; low?: number; still: number; hidden: number; bought?: number; error?: string };

export class Diary {
  private lines: string[] = [];
  private n = 0;
  private busy = false;
  private fails = 0;
  private changed = false;
  private frames = 0;
  private place = "";
  private since = 0;
  sum: Sum = { secs: 0, stage: "opened", facts: {}, first: {}, buys: 0, marks: {}, last: [], still: 0, hidden: 0 };
  /** Nothing leaves the page before the player presses play, which accepts the terms. */
  agreed = false;
  constructor(private who: () => string, private s: string, private post: (row: Row) => Promise<unknown>, private clock: () => number, public on = true) {}

  /** One thing that happened, or one sample. */
  write(line: Record<string, any>) {
    if (!this.on || this.fails > 4) return;
    const sum = this.sum, at = (sum.secs = Math.round(this.clock()));
    this.changed = true;
    // Too long without a connection: the oldest details go, the summary stays.
    if (this.lines.length > 3000) this.lines.splice(0, 500);
    this.lines.push(JSON.stringify({ at, ...line }));
    if (line.stage) sum.stage = line.stage;
    if (line.hidden) sum.hidden++;
    if (line.error) sum.error = line.error;
    if (line.device) Object.assign(sum.facts, line.device);
    if (line.left === undefined) return;
    Object.assign(sum, { left: line.left, cash: line.cash, played: line.t });
    if (line.start) { sum.from = line.left; sum.started = line.t; Object.assign(sum.facts, line.start); }
    for (const m of MARKS) if (line.left <= m && (sum.from ?? 0) > m) sum.marks[m] ??= line.t;
    if (line.what === "buy") (sum.buys++, (sum.bought = line.t), (sum.first[line.to] ??= line.t));
    else if (line.what && line.what !== "message" && line.what !== "reward") sum.facts[line.what] = line.to;
    if (line.what) sum.last = [...sum.last.slice(-7), `${Math.round(line.t)}s ${line.what} ${String(line.to).slice(0, 60)}`];
    if (line.fps !== undefined) {
      const spot = `${line.x},${line.z},${line.yaw},${line.pitch}`;
      sum.still = spot === this.place && !line.hold ? sum.still + line.real : 0;
      this.place = spot;
      this.frames += line.fps * line.real;
      this.since += line.real;
      sum.fps = Math.round(this.frames / this.since);
      sum.low = Math.min(sum.low ?? 999, line.fps);
    }
  }
  /** A row keeps its number until the server has it, so sending it twice does no harm. */
  async send() {
    if (!this.on || !this.agreed || this.busy || !this.changed || this.fails > 4) return;
    this.busy = true;
    this.changed = false;
    const part = this.lines.splice(0, 250);
    // A row stays small. The rest goes with the next one.
    while (part.length > 1 && part.join("\n").length > 30_000) this.lines.unshift(part.pop()!);
    try { await this.post({ who: this.who(), s: this.s, n: this.n, text: part.join("\n"), sum: JSON.stringify(this.sum) }); this.n++; this.fails = 0; }
    catch { this.lines.unshift(...part); this.fails++; this.changed = true; }
    this.busy = false;
  }
  stop() { this.on = false; this.lines = []; }
}
