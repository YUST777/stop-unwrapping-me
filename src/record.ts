type Now = { left: number; cash: number; tool: string; hold: boolean; wheel: boolean; /** Layers ripped by helpers since the page opened. */ helped: number; /** Money in the sack of Krampus. */ stolen: number; x: number; z: number; yaw: number; pitch: number };
type Facts = Record<string, string | number | boolean>;
/** One line of a play log. A line with `what` is something that happened, `start` opens a session, the others are samples. */
export type Line = { t: number; left: number; cash: number } & ({ start: Facts } | { what: string; to: string | number | boolean; had: number } | { tool: string; real: number; hold: number; wheel: number; helped: number; fps: number; stolen: number; x: number; z: number; yaw: number; pitch: number });

/** Logs a real person playing. On the dev server it writes to playlogs/ (see vite.config.ts), on Verse8 it hands every line to the diary. */
export class Recorder {
  private run: string;
  private lines: Line[] = [];
  private seen?: Facts;
  private cash = 0;
  private helped = 0;
  private at = { t: 0, left: 0, cash: 0 };
  private last = performance.now();
  private real = 0;
  private hold = 0;
  private wheel = 0;
  private frames = 0;
  private samples = 0;
  private busy = false;
  private sign = document.createElement("div");
  constructor(private key: string, private write?: (line: Line) => void, /** Seconds between two samples. */ private every = 1) {
    this.run = "";
    if (write) return;
    // The same run goes on after a reload, as long as the save does.
    const old = localStorage.getItem(`${key}-run`);
    this.run = old && localStorage.getItem(key) ? old : `${key.endsWith("-test") ? "test-" : ""}${new Date().toISOString().slice(0, 19).replace(/\D/g, "-")}`;
    localStorage.setItem(`${key}-run`, this.run);
    this.sign.style.cssText = "position:fixed;left:16px;bottom:12px;font-size:13px;pointer-events:none;text-shadow:0 1px 3px #000";
    document.body.append(this.sign);
  }
  forget() { if (!this.write) localStorage.removeItem(`${this.key}-run`); }
  /** Something the player did or saw. Nothing is logged before the game starts. */
  note(what: string, to: string | number | boolean) { if (this.seen) this.lines.push({ ...this.at, what, to, had: Math.round(this.cash) }); }
  tick(t: number, now: Now, facts: Facts) {
    const time = performance.now(), dt = Math.min(0.5, (time - this.last) / 1000), at = (this.at = { t: +t.toFixed(2), left: Math.round(now.left), cash: Math.round(now.cash) });
    this.last = time;
    if (!this.seen) this.lines.push({ ...at, start: facts });
    else for (const k in facts) if (facts[k] !== this.seen[k]) this.lines.push({ ...at, what: k, to: facts[k], had: Math.round(this.cash) });
    this.seen = facts;
    this.cash = now.cash;
    this.real += dt;
    this.frames++;
    if (now.hold) this.hold += dt;
    if (now.wheel) this.wheel += dt;
    if (this.real < this.every) return this.hand();
    this.lines.push({ ...at, tool: now.tool, real: +this.real.toFixed(2), hold: +this.hold.toFixed(2), wheel: +this.wheel.toFixed(2), helped: Math.round(now.helped - this.helped), fps: Math.round(this.frames / this.real), stolen: Math.round(now.stolen), x: +now.x.toFixed(1), z: +now.z.toFixed(1), yaw: +now.yaw.toFixed(2), pitch: +now.pitch.toFixed(2) });
    this.helped = now.helped;
    this.real = this.hold = this.wheel = this.frames = 0;
    if (this.write) this.hand(); else if (++this.samples % 5 === 0) this.flush();
  }
  private hand() { if (this.write) this.lines.splice(0).forEach(this.write); }
  /** Lines stay here until the server has them, so nothing is lost while it restarts. */
  async flush() {
    if (!this.lines.length || this.busy) return;
    // Small parts, because the server refuses very long texts.
    const part = this.lines.splice(0, 400);
    this.busy = true;
    const ok = await fetch(this.url(), { method: "POST", body: this.text(part) }).then((r) => r.ok, () => false);
    if (!ok) this.lines.unshift(...part);
    this.busy = false;
    this.sign.textContent = ok ? "\u25cf REC   B = boring   G = fun" : "\u25cf NOT RECORDING";
    this.sign.style.color = ok ? "#ff6b5e" : "#ffe14a";
  }
  /** The page is closing, so there is no time to wait for an answer. */
  leave() {
    if (this.write) return this.hand();
    while (this.lines.length) navigator.sendBeacon(this.url(), this.text(this.lines.splice(0, 200)));
  }
  private url = () => `/playlog?run=${this.run}`;
  private text = (lines: Line[]) => lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
}
