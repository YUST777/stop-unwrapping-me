/** Anonymous play stats, only on Verse8, to see where the game is too slow, too hard or broken. No name and no account is sent. */
import { pulled } from "./cloud";
import { ALONE } from "./keys";
import { Diary } from "./visit";

const id = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join("");
const keep = (key: string, make: () => string) => { try { const old = localStorage.getItem(key) ?? make(); localStorage.setItem(key, old); return old; } catch { return make(); } };
const OFF = `${ALONE}-stats`;
const allowed = () => { try { return (localStorage.getItem(OFF) ?? ((navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ? "0" : "1")) === "1"; } catch { return true; } };

/** The visit of this player. Without Verse8 there is nobody to tell, so nothing is kept. */
export const diary = import.meta.env?.VITE_AGENT8_VERSE
  ? new Diary(() => keep(`${ALONE}-who`, id), id(), async (row) => (await import("./verse")).diary(row), () => performance.now() / 1000)
  : undefined;

const hasSave = () => { try { return !!localStorage.getItem(ALONE); } catch { return false; } };
/** Pressing play accepts the terms. From then on the visit is saved, with what happened before it. */
export function agree() {
  if (!diary || diary.agreed) return;
  const d = diary;
  // Your choice in the settings may still be on its way from the server, and nothing may be sent before it.
  pulled.then(() => {
    d.agreed = true;
    d.send();
    for (const ms of [5000, 10_000]) setTimeout(() => d.send(), ms);
  });
}
/** Starts with the page, to know how long the loading took. */
export function watch() {
  const box = document.querySelector<HTMLElement>("#stats");
  if (!diary || !box) return;
  const d = diary, input = box.querySelector("input")!;
  box.hidden = false;
  const terms = document.querySelector<HTMLDialogElement>("#terms")!;
  document.querySelector<HTMLElement>("#agree")!.hidden = false;
  document.querySelector<HTMLElement>("#toterms")!.onclick = () => terms.showModal();
  input.checked = allowed();
  pulled.then(() => { if (!(input.checked = allowed())) d.stop(); });
  input.onchange = () => {
    try { localStorage.setItem(OFF, input.checked ? "1" : "0"); if (!input.checked) localStorage.removeItem(`${ALONE}-who`); } catch { /* Private windows cannot save. */ }
    // On again counts from the next visit.
    if (!input.checked) d.stop();
  };
  d.write({ stage: "opened", device: { phone: matchMedia("(pointer: coarse)").matches, w: innerWidth, h: innerHeight, lang: navigator.language, cores: navigator.hardwareConcurrency, back: hasSave() } });
  window.addEventListener("error", (e) => d.write({ error: String(e.message).slice(0, 200) }));
  window.addEventListener("unhandledrejection", (e) => d.write({ error: String(e.reason).slice(0, 200) }));
  // A phone gives no other sign that the player leaves.
  document.addEventListener("visibilitychange", () => { d.write(document.hidden ? { hidden: true } : { shown: true }); if (document.hidden) d.send(); });
  addEventListener("pagehide", () => { d.write({ closed: true }); d.send(); });
  setInterval(() => d.send(), 15_000);
}
