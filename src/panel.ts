import { type Item, SECTIONS, dollars } from "./shop";
/** Only the cheapest upgrades show, so the list stays short. */
const SHOWN = 6;

/** The shop at the side of the screen. The garden goes on next to it. */
export class Panel {
  open = false;
  /** How many you buy with one click. */
  many = 1;
  private rows = new Map<string, HTMLButtonElement>();
  private order = "";
  private lists: HTMLElement[];
  constructor(private box: HTMLElement, private art: Record<string, string>, private buy: (id: string, many: number) => void) {
    const amounts = [1, 10, 100].map((n) => `<button data-many="${n}" aria-pressed="${n === 1}">x${n}</button>`).join("");
    box.innerHTML = `<header><h2>Shop</h2><p></p><span role="group" aria-label="How many to buy">${amounts}</span></header><div>${[[0, 3], [2, 1]].map((col) => `<div>${col.map((k) => `<section data-in="${k}"><h3>${SECTIONS[k]}<small></small></h3><div></div></section>`).join("")}</div>`).join("")}</div>`;
    this.lists = SECTIONS.map((_, k) => box.querySelector<HTMLElement>(`[data-in="${k}"] > div`)!);
    box.addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest("button");
      if (!b) return;
      if (b.dataset.many) {
        this.many = Number(b.dataset.many);
        box.querySelectorAll("[data-many]").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      } else if (b.dataset.id) {
        this.buy(b.dataset.id, this.many);
        b.classList.remove("hit");
        void b.offsetWidth;
        b.classList.add("hit");
      }
      // After a mouse click the keys belong to the game again.
      if (e.detail) b.blur();
    });
  }
  show(open: boolean) {
    this.open = open;
    this.box.hidden = !open;
    document.body.classList.toggle("shopping", open);
  }
  update(items: Item[], cash: number, info: string) {
    const more = SECTIONS.map(() => 0), list = items.filter((it) => it.in || ++more[0] <= SHOWN), order = list.map((it) => it.id).join();
    if (order !== this.order) {
      this.order = order;
      const old = new Map(this.rows);
      this.rows.clear();
      for (const it of list) {
        let b = old.get(it.id);
        if (!b) {
          b = document.createElement("button");
          b.dataset.id = it.id;
          b.innerHTML = `<img src="${this.art[it.art]}" alt=""><span><b></b><small></small></span><em></em><i></i>`;
        }
        this.rows.set(it.id, b);
      }
      this.lists.forEach((box, k) => box.replaceChildren(...list.filter((it) => it.in === k).map((it) => this.rows.get(it.id)!)));
      this.box.querySelector("section small")!.textContent = more[0] > SHOWN ? `${more[0] - SHOWN} more waiting` : "";
    }
    const put = (e: Element, text: string) => { if (e.textContent !== text) e.textContent = text; };
    for (const it of list) {
      const b = this.rows.get(it.id)!, look = it.locked ? "locked" : cash >= it.price ? "can" : "";
      for (const c of ["locked", "can"]) b.classList.toggle(c, c === look);
      put(b.querySelector("b")!, it.name);
      put(b.querySelector("small")!, it.about);
      put(b.querySelector("em")!, dollars(it.price));
      put(b.querySelector("i")!, it.level ? String(it.level) : "");
    }
    put(this.box.querySelector("header p")!, info);
  }
}
