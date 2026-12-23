import { BACK, EVENTS, THOUGHTS } from "./remarks";
import { STORY } from "./voice";
/** Every file in src/voice is one recorded line, named after its id. A line without a file is only shown as text, so he always has one voice. */
const files = import.meta.glob<string>("./voice/*.mp3", { eager: true, query: "?url", import: "default" });
const ids = new Map<string, string>([
  ...Object.entries(STORY).map(([id, t]) => [t, id] as [string, string]),
  ...BACK.map((t, i) => [t, `back${i}`] as [string, string]),
  ...Object.entries(EVENTS).flatMap(([id, all]) => all!.map((t, i) => [t, `${id}${i}`] as [string, string])),
  ...THOUGHTS.map(([, t], i) => [t, `t${i}`] as [string, string]),
]);
let now: HTMLAudioElement | undefined, volume = 0.6, long = 0;
export const setNarratorVolume = (v: number) => { volume = v; if (now) now.volume = Math.min(1, v * 1.5); };
export const hushNarrator = () => { now?.pause(); now = undefined; };
/** How many letters he says in a second, so the text keeps up with the voice. */
export const narratorPace = () => (now && now.duration > 0 ? long / now.duration : 14);
/** Plays the recording of a line. */
export function narrate(text: string) {
  hushNarrator();
  const file = files[`./voice/${ids.get(text)}.mp3`];
  if (!file) return;
  long = text.length;
  now = new Audio(file);
  setNarratorVolume(volume);
  // The browser refuses sound before the first click. Then you only see the text.
  now.play().catch(() => {});
}
