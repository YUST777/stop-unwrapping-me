/** The first and smallest file. The menu works at once, and the game loads behind it. */
import "@fontsource/fredoka/400.css";
import "@fontsource/fredoka/600.css";
import { fetchShapes } from "./baked";
import shapes from "./baked/shapes.bin?url";
import { open } from "./gate";
import { seen, tell, wrapping } from "./intro";
import { ALONE, glance, link } from "./keys";
import { setVolume, startSound } from "./sound";
import { sideways } from "./turn";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const loud = () => { try { return Number(localStorage.getItem(`${ALONE}-volume`) ?? 0.6); } catch { return 0.6; } };
const play = $("#play"), card = $<HTMLDialogElement>("#card"), old = glance();
if (old) (play.textContent = "Keep ripping", $("#progress").textContent = `${Math.ceil(old.left).toLocaleString("en")} layers to go`);

const loading = Promise.all([import("./main"), fetchShapes(shapes)]).then(([game]) => game.prepare());
// Whoever has played before gets the living garden behind the menu. A friend with a room link needs the game at once.
if (old || seen() || link.has("room")) open();
let game: Awaited<typeof loading> | undefined;
loading.then((g) => { game = g; document.body.classList.add("ready"); }, (e) => { console.error(e); $("#progress").textContent = "The game could not load. Reload the page to try again."; });

play.onclick = async () => {
  startSound();
  setVolume(loud());
  const fresh = !old && !seen();
  $("#menu").inert = true;
  await sideways();
  if (fresh) await tell(loud());
  // The paper has to move first. Then the heavy work may start.
  const wrapped = game ? undefined : await wrapping();
  open();
  try { (await loading).begin(fresh); } catch { $("#menu").inert = false; }
  wrapped?.();
};
$("#howto").onclick = () => card.showModal();
$("#watch").onclick = () => { card.close(); startSound(); tell(loud()); };
// A button that needs the game waits for it.
$("#menu").addEventListener("click", early, true);
$("#gear").addEventListener("click", early, true);
function early(e: Event) {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (game || !b || b === play || b.id === "howto") return;
  e.stopPropagation();
  wrapping().then((wrapped) => { open(); loading.then(() => b.click(), () => {}).then(wrapped); });
}
