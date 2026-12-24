/** Phones play sideways. Android turns by itself in full screen; an iPhone gets a card that asks for it. */
const box = document.querySelector("#turn") as HTMLDialogElement, now = box.querySelector("#turnit") as HTMLElement;
const tall = matchMedia("(pointer: coarse) and (orientation: portrait) and (max-width: 700px)");
let started = false, upright = false, go = () => {};

const show = () => { if (started && !upright && tall.matches && !box.open) box.showModal(); };
/** Must run inside a tap: the browser allows full screen only then. */
async function lock() {
  const s = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  try {
    if (!s?.lock) throw new Error("This browser cannot turn the screen");
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await s.lock("landscape");
    // The lock answers a moment before the page has its new shape.
    for (let i = 0; i < 20 && tall.matches; i++) await new Promise((r) => setTimeout(r, 50));
  } catch { now.hidden = true; }
}
tall.addEventListener("change", () => (tall.matches ? show() : box.close()));
now.onclick = lock;
box.querySelector<HTMLElement>("#upright")!.onclick = () => box.close();
box.onclose = () => { upright ||= tall.matches; go(); };

/** Resolves when the phone lies on its side, or when the player wants to stay upright. */
export async function sideways() {
  started = true;
  if (!tall.matches) return;
  await lock();
  if (!tall.matches) return;
  show();
  await new Promise<void>((r) => (go = r));
}
