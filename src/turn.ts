/** Phones play sideways. Android turns by itself in full screen; an iPhone gets a card that asks for it. */
const box = document.querySelector("#turn") as HTMLDialogElement, now = box.querySelector("#turnit") as HTMLElement;
const tall = matchMedia("(pointer: coarse) and (orientation: portrait) and (max-width: 700px)");
let started = false, upright = false, go = () => {};

const show = () => { if (started && !upright && tall.matches && !box.open) box.showModal(); };
/** Must run inside a tap: the browser allows full screen only then. */
async function lock() {
  const s = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  if (!s?.lock) return void (now.hidden = true);
  (async () => {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    await s.lock!("landscape");
  })().catch(() => (now.hidden = true));
  // Some phones turn but never answer, so the game looks at its own shape and never waits for them.
  for (let i = 0; i < 30 && tall.matches && !now.hidden; i++) await new Promise((r) => setTimeout(r, 50));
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
  if (box.open) await new Promise<void>((r) => (go = r));
}
