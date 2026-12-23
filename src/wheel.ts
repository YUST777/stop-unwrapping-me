/** How one slice looks right now. */
export type Slice = { name: string; note: string; about: string; look: "on" | "ready" | "can" | "locked"; pips?: [number, number] };
const NS = "http://www.w3.org/2000/svg", SIZE = 640, OUT = 306, IN = 128;
const at = (a: number, r: number) => [SIZE / 2 + Math.sin(a) * r, SIZE / 2 - Math.cos(a) * r] as const;
/** Which slice a direction points at, counted clockwise from the top. Short moves pick nothing. */
export const sliceAt = (x: number, y: number, count: number) => (Math.hypot(x, y) < 14 ? -1 : Math.round((Math.atan2(x, -y) / (Math.PI * 2)) * count + count) % count);

/** The round menu. Hold a key, push the mouse toward a slice, let go. */
export class Wheel {
  open = false;
  pick = -1;
  private x = 0;
  private y = 0;
  private slices: Slice[] = [];
  private shown = "";
  private parts: SVGGElement[];
  constructor(private box: HTMLElement, icons: string[], private choose: (i: number) => void) {
    const svg = document.createElementNS(NS, "svg"), n = icons.length;
    svg.setAttribute("viewBox", `0 0 ${SIZE} ${SIZE}`);
    this.parts = icons.map((icon, i) => {
      const g = document.createElementNS(NS, "g"), mid = (i / n) * Math.PI * 2, half = Math.PI / n - 0.018;
      const [a, b, c, d] = [at(mid - half, OUT), at(mid + half, OUT), at(mid + half * 0.96, IN), at(mid - half * 0.96, IN)], [x, y] = at(mid, 222);
      g.innerHTML = `<path d="M${a} A${OUT} ${OUT} 0 0 1 ${b} L${c} A${IN} ${IN} 0 0 0 ${d} Z"/><image href="${icon}" x="${x - 31}" y="${y - 44}" width="62" height="62"/><text x="${x}" y="${y + 36}"></text>`;
      g.addEventListener("pointermove", () => this.aim(i));
      g.addEventListener("click", () => { this.aim(i); this.close(true); });
      svg.append(g);
      return g;
    });
    box.prepend(svg);
    box.addEventListener("click", (e) => { if (e.target === box) this.close(false); });
  }
  show(slices: Slice[]) {
    this.open = true;
    this.x = this.y = 0;
    this.pick = -1;
    this.box.hidden = false;
    this.update(slices);
    this.point();
  }
  /** Follows the hidden mouse while it is locked to the game. */
  move(dx: number, dy: number) {
    this.x += dx;
    this.y += dy;
    const far = Math.hypot(this.x, this.y);
    if (far > 36) (this.x *= 36 / far, this.y *= 36 / far);
    this.point();
    this.aim(sliceAt(this.x, this.y, this.parts.length));
  }
  private aim(i: number) { this.pick = i; this.draw(); }
  update(slices: Slice[]) { this.slices = slices; this.draw(); }
  /** With a locked mouse the wheel shows its own pointer. */
  private point() {
    const hand = this.box.querySelector<SVGElement>("#hand")!, reach = this.parts[0].ownerSVGElement!.clientWidth * 0.36;
    hand.style.display = document.pointerLockElement ? "" : "none";
    hand.style.transform = `translate(${(this.x / 36) * reach}px, ${(this.y / 36) * reach}px)`;
  }
  private draw() {
    const key = `${this.pick}${JSON.stringify(this.slices)}`;
    if (key === this.shown) return;
    this.shown = key;
    this.slices.forEach((s, i) => { this.parts[i].setAttribute("class", `${s.look}${i === this.pick ? " aim" : ""}`); this.parts[i].querySelector("text")!.textContent = s.note === "ready" ? "" : s.note; });
    const s = this.slices[this.pick], card = this.box.querySelector("div")!;
    card.innerHTML = s ? `<b>${s.name}</b><small>${s.about}</small>${s.pips ? `<i>${"<u></u>".repeat(s.pips[0])}${"<s></s>".repeat(s.pips[1] - s.pips[0])}</i>` : ""}<em class="${s.look}">${s.look === "can" ? `Buy ${s.note}` : s.note}</em>` : "<b>Pick one</b><small>Push the mouse toward a slice, then let go</small>";
  }
  close(use: boolean) {
    if (!this.open) return;
    this.open = false;
    this.box.hidden = true;
    if (use && this.pick >= 0) this.choose(this.pick);
  }
}
