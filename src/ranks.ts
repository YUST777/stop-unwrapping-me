/** The leaderboard: whoever unwraps everything can save their time under a name. It lives on Verse8, so other builds have none. */
import { ALONE } from "./keys";

export type Rank = { place: number; name: string; secs: number; me: boolean };
export type Ranks = { rows: Rank[] };
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const verse = () => import("./verse"), REAL = !!import.meta.env.VITE_AGENT8_VERSE, KEY = `${ALONE}-name`;
export const clock = (secs: number) => { const s = Math.floor(secs), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(s % 60).padStart(2, "0")}`; };

const box = $<HTMLDialogElement>("#ranks"), list = $("#ranklist"), note = $("#ranknote"), tabs = [...box.querySelectorAll<HTMLInputElement>(".pick input")];
let asked = 0;
function draw({ rows }: Ranks) {
  note.textContent = rows.length ? "" : "Nobody is here yet. Unwrap it all and be the first!";
  list.replaceChildren(...rows.map((r) => {
    const li = document.createElement("li"), cells = [`${r.place}`, r.name, clock(r.secs)].map((text) => Object.assign(document.createElement("span"), { textContent: text }));
    li.className = r.me ? "me" : "";
    li.append(...cells);
    return li;
  }));
  list.querySelector(".me")?.scrollIntoView({ block: "center" });
}
async function show(team: boolean, have?: Ranks) {
  const mine = ++asked;
  tabs[+team].checked = true;
  if (!box.open) box.showModal();
  if (have) return draw(have);
  list.replaceChildren();
  note.textContent = "Loading...";
  try { const got = await (await verse()).ranks(team); if (mine === asked) draw(got); } catch { if (mine === asked) note.textContent = "The list did not load. Try again in a moment."; }
}
if (REAL) {
  $("#toranks").hidden = false;
  $("#toranks").onclick = () => show(false);
  tabs.forEach((t, i) => (t.onchange = () => show(!!i)));
}

/** The end of the game: type a name, save the time, see your place. */
export function finished(secs: number, team: boolean) {
  if (!REAL) return;
  const form = $<HTMLFormElement>("#saverank"), name = $<HTMLInputElement>("#myname"), button = form.querySelector("button")!, says = $("#savenote");
  form.hidden = false;
  try { name.value = localStorage.getItem(KEY) ?? ""; } catch { /* Then you type it again. */ }
  let saved = false;
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (saved) return void show(team);
    if (!name.value.trim()) return name.focus();
    button.disabled = true;
    says.textContent = "Saving...";
    try {
      const got = await (await verse()).saveRank(name.value, secs, team), me = got.rows.find((r) => r.me);
      try { localStorage.setItem(KEY, name.value.trim()); } catch { /* Private windows cannot save. */ }
      saved = true;
      name.disabled = true;
      button.textContent = "Leaderboard";
      says.textContent = me ? `You are number ${me.place}!` : "Saved!";
      show(team, got);
    } catch (e) { says.textContent = /another name/.test(String(e)) ? "Please choose another name." : "That did not work. Try again."; }
    button.disabled = false;
  };
}
