export const link = new URLSearchParams(location.search);
/** Tests open the page with ?test, so they never touch a real save. */
export const ALONE = `stop-unwrapping-me${import.meta.env.DEV && link.has("test") ? "-test" : ""}`;
/** Every room has its own save, so your own present stays as it was. */
export const saveOf = (room: string) => (room ? `${ALONE}-room-${room}` : ALONE);
/** What the menu can say about your game before the game itself is loaded. */
export function glance(): { left: number } | undefined {
  try { const s = JSON.parse(localStorage.getItem(saveOf((link.get("room") ?? "").toUpperCase())) || "null"); return s?.left > 1 && s.left < 999_995 ? s : undefined; } catch { return undefined; }
}
