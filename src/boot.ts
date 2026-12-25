/** The first and smallest file. The menu works at once, and the game loads behind it. */
import "@fontsource/fredoka/400.css";
import "@fontsource/fredoka/600.css";
import { fetchShapes } from "./baked";
import shapes from "./baked/shapes.bin?url";
import { pulled } from "./cloud";
import { agree, diary, watch } from "./diary";
import { open } from "./gate";
import { seen, tell, wrapping } from "./intro";
import { ALONE, glance, link } from "./keys";
import { setVolume, startSound } from "./sound";
import "./ranks";
import { sideways } from "./turn";

/** How big the menu, the numbers and the buttons are. Touch screens and narrow windows have their own sizes in the page. */
const scale = () => {
  const w = innerWidth, h = innerHeight, k = matchMedia("(pointer: coarse)").matches || w <= 700 ? 1 : Math.min(1.6, Math.max(0.7, Math.min(w / 1150, h / 640, 1), Math.min(w / 1920, h / 1080)));
  document.documentElement.style.setProperty("--ui", k.toFixed(3));
};
addEventListener("resize", scale);
scale();

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const loud = () => { try { return Number(localStorage.getItem(`${ALONE}-volume`) ?? 0.6); } catch { return 0.6; } };
const play = $("#play"), card = $<HTMLDialogElement>("#card");
let old = glance();
const greet = () => { old = glance(); if (old) (play.textContent = "Keep ripping", $("#progress").textContent = `${Math.ceil(old.left).toLocaleString("en")} layers to go`); };
greet();

watch();
const loading = Promise.all([import("./main"), fetchShapes(shapes)]).then(([game]) => game.prepare());
// Whoever has played before gets the living garden behind the menu. A friend with a room link needs the game at once.
if (old || seen() || link.has("room")) open();
pulled.then(() => { greet(); if (old || seen()) open(); });
let game: Awaited<typeof loading> | undefined;
loading.then((g) => { game = g; document.body.classList.add("ready"); diary?.write({ stage: "loaded" }); }, (e) => { console.error(e); diary?.write({ error: `load: ${String(e).slice(0, 180)}` }); $("#progress").textContent = "The game could not load. Reload the page to try again."; });

play.onclick = async () => {
  diary?.write({ stage: "pressed play" });
  agree();
  startSound();
  setVolume(loud());
  $("#menu").inert = true;
  await sideways();
  // Your game may still be on its way from the server.
  await pulled;
  const fresh = !old && !seen();
  if (fresh) await tell(loud());
  // The paper has to move first. Then the heavy work may start.
  const wrapped = game ? undefined : await wrapping();
  open();
  try { (await loading).begin(fresh); diary?.write({ stage: "playing" }); } catch { $("#menu").inert = false; }
  wrapped?.();
};
$("#howto").onclick = () => card.showModal();
$("#watch").onclick = () => { card.close(); startSound(); tell(loud()); };
// A button that needs the game waits for it.
$("#menu").addEventListener("click", early, true);
$("#gear").addEventListener("click", early, true);
function early(e: Event) {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (game || !b || b === play || b.id === "howto" || b.id === "toranks" || b.id === "toterms") return;
  e.stopPropagation();
  wrapping().then((wrapped) => { open(); loading.then(() => b.click(), () => {}).then(wrapped); });
}
