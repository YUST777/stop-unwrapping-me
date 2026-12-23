/** The first and smallest file. The menu works at once, and the game loads behind it. */
import "@fontsource/fredoka/400.css";
import "@fontsource/fredoka/600.css";
import { fetchShapes } from "./baked";
import shapes from "./baked/shapes.bin?url";
import { seen, tell } from "./intro";
import { ALONE, glance } from "./keys";
import { setVolume, startSound } from "./sound";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const loud = () => { try { return Number(localStorage.getItem(`${ALONE}-volume`) ?? 0.6); } catch { return 0.6; } };
const play = $("#play"), card = $<HTMLDialogElement>("#card"), old = glance();
if (old) (play.textContent = "Keep ripping", $("#progress").textContent = `${Math.ceil(old.left).toLocaleString("en")} layers to go`);

const loading = Promise.all([import("./main"), fetchShapes(shapes)]).then(([game]) => game.prepare());
let game: Awaited<typeof loading> | undefined;
loading.then((g) => { game = g; document.body.classList.add("ready"); }, (e) => { console.error(e); $("#progress").textContent = "The game could not load. Reload the page to try again."; });

play.onclick = async () => {
  startSound();
  setVolume(loud());
  $("#menu").inert = true;
  if (!old && !seen()) await tell();
  if (!game) (play.textContent = "Wrapping it…", play.classList.add("busy"));
  (await loading).begin();
};
$("#howto").onclick = () => card.showModal();
$("#watch").onclick = () => { card.close(); startSound(); setVolume(loud()); tell(); };
// A button that needs the game waits for it.
$("#menu").addEventListener("click", early, true);
$("#gear").addEventListener("click", early, true);
function early(e: Event) {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button");
  if (game || !b || b === play || b.id === "howto") return;
  e.stopPropagation();
  loading.then(() => b.click());
}
