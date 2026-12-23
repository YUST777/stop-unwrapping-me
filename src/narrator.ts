let voice: SpeechSynthesisVoice | undefined, volume = 0.6;
const LIKED = [/Google UK English Male/, /Daniel|George|Ryan|Guy|David|Alex/, /\bmale/i, /en.GB/i, /^en/i];
const pick = () => { const all = speechSynthesis.getVoices(); for (const like of LIKED) if ((voice = all.find((v) => like.test(v.name) || like.test(v.lang)))) return; };
if ("speechSynthesis" in window) { pick(); speechSynthesis.addEventListener?.("voiceschanged", pick); }
export const setNarratorVolume = (v: number) => { volume = v; if (!v) hushNarrator(); };
export const hushNarrator = () => { if ("speechSynthesis" in window) speechSynthesis.cancel(); };
/** Reads a line with the browser's own voice. shortcut: the voice differs on each computer and some have none, use recorded lines when we have them. */
export function narrate(text: string) {
  if (!voice || !volume) return;
  hushNarrator();
  const s = new SpeechSynthesisUtterance(text);
  s.voice = voice; s.lang = voice.lang; s.rate = 0.92; s.pitch = 0.85; s.volume = Math.min(1, volume * 1.3);
  speechSynthesis.speak(s);
}
