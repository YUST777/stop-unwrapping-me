import "./intro.css";
import { ALONE } from "./keys";
import { ICONS, PAPERS, PICTURES } from "./pictures";
import { bell, boom, puff } from "./sound";
import voice from "./voice/start.mp3?url";

const touch = matchMedia("(pointer: coarse)").matches, box = document.querySelector<HTMLDialogElement>("#story")!;
const art = (name: string, kind = "") => `<img class="art ${kind}" src="${PICTURES[name]}" alt="">`, icon = (name: string, i: number) => `<img src="${ICONS[name]}" alt="" style="--i:${i}">`;
const many = (n: number, one: (i: number) => string) => Array.from({ length: n }, (_, i) => one(i)).join("");
/** Each scene: its picture, what it says, how long it stays, and its sound. The last one waits for you. */
const SCENES: { name: string; picture: string; title: string; text: string; long: number; sound: () => void }[] = [
  { name: "hello", picture: `${art("gift-happy", "drop")}<q>Oh, hi!</q>`, title: "This is a present.", text: "", long: 3600, sound: () => setTimeout(boom, 420, 0.5) },
  { name: "layers", picture: `${art("gift-ouch", "shiver")}${many(12, (i) => `<i class="strip" style="--i:${i}"></i>`)}<q>Please don't.</q>`, title: "It has a million layers.", text: "", long: 4200, sound: () => puff(2400, 0.5, 0.2) },
  { name: "rip", picture: `<div class="paper"><i></i><img src="${ICONS.hands}" alt="">${many(4, (i) => `<b style="--i:${i}">+$${[1, 2, 5, 9][i]}</b>`)}</div>`, title: touch ? "Rub the paper to rip it." : "Hold the mouse and drag to rip.", text: "Every layer pays.", long: 4600, sound: () => [0, 500, 1000, 1500].forEach((t, i) => setTimeout(() => (puff(2600, 0.3, 0.2), bell(784 + i * 130, 0.06)), t + 500)) },
  { name: "tools", picture: `<div class="row">${["scissors", "saw", "deer", "rocket", "wand", "globe"].map(icon).join("")}</div>`, title: "Buy bigger tools.", text: "They get silly quickly.", long: 3800, sound: () => many(6, (i) => (setTimeout(() => bell(523 * 2 ** (i / 6), 0.07), 150 + i * 170), "")) },
  { name: "helpers", picture: `<div class="row">${["elf", "snowman", "bear", "dragon", "fairy", "robot"].map(icon).join("")}</div>`, title: "Hire helpers.", text: "They rip while you rest.", long: 3600, sound: () => many(6, (i) => (setTimeout(() => puff(900 + i * 200, 0.12, 0.16), 150 + i * 170), "")) },
  { name: "bosses", picture: `${art("king", "loom")}${art("tree", "loom two")}`, title: "Fight what wants your money.", text: "Beat a boss, and you get his power.", long: 3800, sound: () => boom(0.9) },
  { name: "end", picture: `${art("gift-angry", "shake")}<q>STOP UNWRAPPING ME!</q>`, title: "What is inside?", text: "One way to find out.", long: 0, sound: () => boom(0.7) },
];
for (const url of [...Object.values(PICTURES)]) new Image().src = url;

const SEEN = `${ALONE}-intro`;
export const seen = () => { try { return !!localStorage.getItem(SEEN); } catch { return false; } };
/** Tells the game in half a minute. A click goes on, Esc or Skip ends it. */
export function tell(loud: number) {
  return new Promise<void>((done) => {
    const talk = new Audio(voice);
    let at = -1, timer = 0;
    talk.volume = Math.min(1, loud * 1.5);
    talk.play().catch(() => {});
    box.innerHTML = `<div class="bars">${SCENES.map(() => "<i></i>").join("")}</div><button id="skip">Skip</button><div class="scene"></div>`;
    const scene = box.querySelector<HTMLElement>(".scene")!, bars = [...box.querySelectorAll<HTMLElement>(".bars i")];
    const next = () => {
      clearTimeout(timer);
      if (++at >= SCENES.length) return box.close();
      const s = SCENES[at], last = at === SCENES.length - 1;
      scene.className = `scene ${s.name}`;
      scene.innerHTML = `<div class="picture">${s.picture}</div><h2>${s.title}</h2><p>${s.text}</p>${last ? '<button class="go">Unwrap it</button>' : ""}`;
      // A new element starts its animations from the beginning.
      scene.replaceWith(scene);
      bars.forEach((b, i) => { b.className = i < at ? "full" : i === at ? "now" : ""; b.style.setProperty("--long", `${s.long || 1}ms`); });
      s.sound();
      if (last) scene.querySelector<HTMLElement>(".go")!.focus();
      else timer = window.setTimeout(next, s.long);
    };
    box.onclick = (e) => { if ((e.target as HTMLElement).id === "skip") box.close(); else next(); };
    box.onkeydown = (e) => { if (["ArrowRight", " ", "Enter"].includes(e.key) && (e.target as HTMLElement).tagName !== "BUTTON") next(); };
    box.onclose = () => {
      clearTimeout(timer);
      talk.pause();
      box.innerHTML = "";
      try { localStorage.setItem(SEEN, "1"); } catch { /* Private windows see it every time. */ }
      done();
    };
    box.showModal();
    next();
  });
}

const SHEETS = [1, 2, 4, 7, 12, 0], EVERY = 550;
const paper = (n: number) => `background-image:url(${PAPERS[n]})`;
/** Sheet after sheet of wrapping paper covers the screen while the game is built. Resolves when everything moves, so that the heavy work cannot stop it, with what rips it open. */
export async function wrapping() {
  const el = document.createElement("div");
  el.id = "wrapping";
  el.setAttribute("role", "status");
  el.setAttribute("style", paper(0));
  el.innerHTML = `${SHEETS.map((n, i) => `<i class="sheet ${["left", "top", "right", "low"][i % 4]}" style="--i:${i};${paper(n)}"></i>`).join("")}
    <div class="hang"><div class="card">${["happy", "sad", "shut"].map((f, i) => `<img src="${PAPERS[`face-${f}`]}" alt="" style="--i:${i}">`).join("")}<b>Wrapping a million layers</b></div></div>`;
  // Pictures that are not ready yet would leave the first sheets empty.
  await Promise.all([...SHEETS.map((n) => PAPERS[n]), ...["happy", "sad", "shut"].map((f) => PAPERS[`face-${f}`])].map((src) => { const p = new Image(); p.src = src; return p.decode().catch(() => {}); }));
  document.body.append(el);
  const born = performance.now();
  await Promise.race([Promise.all(el.getAnimations({ subtree: true }).map((a) => a.ready)), new Promise((r) => setTimeout(r, 400))]);
  await new Promise((r) => setTimeout(r, 120));
  return async () => {
    // Less than three sheets would only be a flash.
    await new Promise((r) => setTimeout(r, Math.max(0, born + EVERY * 3.4 - performance.now())));
    const top = SHEETS[Math.max(0, Math.floor((performance.now() - born - 200) / EVERY)) % SHEETS.length];
    const edge = Array.from({ length: 23 }, (_, i) => [50 + (i % 2 ? 1 : -1) * (0.5 + Math.random() * 1.6) + Math.sin(i) * 1.5, (i / 22) * 100]);
    const side = (k: number, far: number) => `clip-path:polygon(${[...edge.map(([x, y]) => `${(x + far).toFixed(2)}% ${y.toFixed(1)}%`), `${k}% 100%`, `${k}% 0`].join()})`;
    el.innerHTML = `${[0, 100].map((k) => `<div class="half" style="--to:${k ? 1 : -1}"><i style="${side(k, k ? -0.9 : 0.9)}"></i><i style="${side(k, 0)};${paper(top)}"></i></div>`).join("")}${el.querySelector(".hang")!.outerHTML}`;
    el.className = "open";
    el.removeAttribute("style");
    puff(2600, 0.5, 0.5, 500, 0.4);
    setTimeout(() => el.remove(), 900);
  };
}
