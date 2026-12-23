import { animate, stagger } from "motion";
import { type Item, SECTIONS, dollars } from "./shop";

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const spring = calm ? { duration: 0 } : ({ type: "spring", stiffness: 420, damping: 38 } as const);
const pop = calm ? { duration: 0 } : ({ type: "spring", stiffness: 600, damping: 16 } as const);
/** Every tab has a fixed number of places, so nothing moves and nothing scrolls. */
const PLACES = [10, 9, 6, 10], TABS = [1, 2, 3, 0], TAB_ART = ["present", "saw", "elf", "cocoa"];
export type Advice = { it: Item; /** Seconds until you can pay for it. Zero means now. */ wait: number } | undefined;
const put = (e: Element, text: string) => { if (e.textContent !== text) e.textContent = text; };

/** The shop slides in from the right. Its handle always stays on the screen. */
export class Panel {
  open = false;
  private tab = 1;
  private picked = false;
  private advice: Advice;
  private items: Item[] = [];
  private cards: HTMLButtonElement[];
  private best: HTMLButtonElement;
  private grid: HTMLElement;
  private holding = 0;
  constructor(private dock: HTMLElement, private art: Record<string, string>, private buy: (id: string) => boolean, toggle: () => void) {
    const box = dock.querySelector<HTMLElement>("#panel")!;
    box.innerHTML = `<header><h2>Shop</h2><p><b></b><span></span></p><button data-close aria-label="Close the shop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/></svg></button></header>
      <button id="best"><img alt=""><span><small></small><b></b><em></em></span><strong></strong><kbd>E</kbd></button>
      <nav role="tablist">${TABS.map((k) => `<button role="tab" data-tab="${k}"><img src="${art[TAB_ART[k]]}" alt=""><b>${SECTIONS[k]}</b><i></i></button>`).join("")}</nav>
      <div id="cards" role="tabpanel">${"<button><img alt=\"\"><i></i><span><b></b><em></em></span><strong></strong></button>".repeat(10)}</div>`;
    this.best = box.querySelector("#best")!;
    this.grid = box.querySelector("#cards")!;
    this.cards = [...this.grid.querySelectorAll("button")];
    dock.querySelector<HTMLElement>("#shop")!.onclick = toggle;
    box.querySelector<HTMLElement>("[data-close]")!.onclick = toggle;
    box.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => (b.onclick = () => { this.picked = true; this.show(Number(b.dataset.tab)); }));
    // One press buys one. Holding goes on buying.
    const stop = () => clearTimeout(this.holding);
    box.addEventListener("pointerdown", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("[data-id]");
      if (!b || e.button) return;
      const id = b.dataset.id!, again = (wait: number) => { this.holding = window.setTimeout(() => { if (b.dataset.id === id && this.order(id, b)) again(80); }, wait); };
      stop();
      if (this.order(id, b)) again(380);
    });
    for (const n of ["pointerup", "pointercancel", "blur"]) window.addEventListener(n, stop);
    // Keyboard presses have no pointer.
    box.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>("button");
      if (b?.dataset.id && !e.detail) this.order(b.dataset.id, b);
      if (e.detail) b?.blur();
    });
    animate(dock, { x: "100%" }, { duration: 0 });
  }
  private order(id: string, b: HTMLElement) {
    const done = this.buy(id), img = b.querySelector("img")!;
    if (done) animate(img, { scale: [1.35, 1], rotate: [-9, 0] }, pop);
    else animate(b, { x: calm ? 0 : [0, -5, 5, -3, 0] }, { duration: 0.25 });
    return done;
  }
  toggle(open: boolean) {
    if (open === this.open) return;
    this.open = open;
    document.body.classList.toggle("shopping", open);
    this.dock.querySelector("#panel")!.toggleAttribute("inert", !open);
    this.dock.querySelector("#shop")!.setAttribute("aria-expanded", String(open));
    clearTimeout(this.holding);
    animate(this.dock, { x: open ? "0%" : "100%" }, spring);
    if (!open) return;
    // It opens where the best thing is, until you choose a tab yourself.
    if (!this.picked && this.advice) this.tab = this.advice.it.in;
    this.show(this.tab);
    animate(this.best, { opacity: [0, 1], y: [14, 0] }, { ...spring, delay: calm ? 0 : 0.08 });
  }
  /** The handle jumps a little when a new tool can be bought. */
  nudge() { if (!this.open && !calm) animate(this.dock.querySelector("#shop")!, { x: [0, -16, 0] }, { duration: 0.7, ease: "easeOut" }); }
  private show(tab: number) {
    const way = Math.sign(TABS.indexOf(tab) - TABS.indexOf(this.tab));
    this.tab = tab;
    this.draw();
    const seen = this.cards.filter((c) => !c.hidden);
    animate(seen, { opacity: [0, 1], x: [way * 22, 0], y: [way ? 0 : 14, 0] }, { ...spring, delay: calm ? 0 : stagger(0.018) });
  }
  update(items: Item[], cash: number, perSecond: number, advice: Advice) {
    this.items = items;
    this.advice = advice;
    this.cash = cash;
    this.perSecond = perSecond;
    if (this.open) this.draw();
  }
  private cash = 0;
  private perSecond = 0;
  private fill(b: HTMLButtonElement, it: Item) {
    const can = !it.locked && this.cash >= it.price, img = b.querySelector("img")!;
    b.dataset.id = it.id;
    b.className = it.locked ? "locked" : can ? "can" : "";
    b.setAttribute("aria-disabled", String(!can));
    if (img.getAttribute("src") !== this.art[it.art]) img.src = this.art[it.art];
    put(b.querySelector("span b")!, it.name);
    put(b.querySelector("em")!, it.about);
    put(b.querySelector("strong")!, it.locked ? "" : dollars(it.price));
    b.style.setProperty("--full", String(it.locked ? 0 : Math.min(1, Math.floor((this.cash / it.price) * 100) / 100)));
  }
  private draw() {
    const box = this.dock.querySelector("#panel")!, a = this.advice;
    put(box.querySelector("p b")!, dollars(this.cash));
    put(box.querySelector("p span")!, this.perSecond >= 1 ? `+${dollars(this.perSecond)} a second` : "");
    this.best.hidden = !a;
    if (a) {
      this.fill(this.best, a.it);
      put(this.best.querySelector("small")!, !a.wait ? "Best to buy now" : a.wait < 600 ? `Saving for this, ready in ${a.wait < 90 ? `${Math.ceil(a.wait)} s` : `${Math.ceil(a.wait / 60)} min`}` : "Rip more to pay for this");
    }
    box.querySelectorAll<HTMLElement>("[data-tab]").forEach((b) => {
      const k = Number(b.dataset.tab), n = this.items.filter((it) => it.in === k && !it.locked && this.cash >= it.price).length;
      b.setAttribute("aria-selected", String(k === this.tab));
      put(b.querySelector("i")!, n ? String(n) : "");
    });
    const mine = this.items.filter((it) => it.in === this.tab), at = (i: number) => (this.tab ? mine.find((it) => it.place === i) : mine[i]);
    this.grid.dataset.tab = String(this.tab);
    this.cards.forEach((c, i) => {
      const it = at(i), was = c.dataset.id;
      c.hidden = i >= PLACES[this.tab] || (!it && !this.tab);
      if (c.hidden) return;
      if (it) this.fill(c, it);
      else { delete c.dataset.id; c.className = "locked"; c.setAttribute("aria-disabled", "true"); c.querySelector("img")!.removeAttribute("src"); put(c.querySelector("span b")!, "???"); put(c.querySelector("em")!, "Later"); put(c.querySelector("strong")!, ""); }
      c.classList.toggle("best", !!it && it.id === a?.it.id);
      put(c.querySelector("i")!, it?.level ? String(it.level) : "");
      // A bought upgrade makes room for the next one.
      if (it && was && was !== it.id && this.tab === 0) animate(c, { opacity: [0, 1], scale: [0.94, 1] }, spring);
    });
  }
}
