export const TOTAL = 1_000_000;
export const num = (v: any, a: number, b: number) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : a);
const list = (v: any, many: number): any[][] => (Array.isArray(v) ? v.slice(0, many).filter(Array.isArray) : []);
/** Cuts everything a player sends to sensible numbers, before the others get it. */
export function tame(m: any) {
  const boss = Array.isArray(m.boss) && m.boss.length === 7 ? m.boss.map((v: any) => num(v, -1000, 1000)) : null;
  return {
    x: num(m.x, -60, 60), z: num(m.z, -60, 60), yaw: num(m.yaw, -1e4, 1e4), hold: m.hold === true, n: num(m.n, 0, TOTAL),
    cuts: list(m.cuts, 12).map((c) => [num(c[0], 0, 3) | 0, ...[1, 2, 3, 4].map((i) => num(c[i], 0, 1)), num(c[5], 0, 3), num(c[6], 0, 63) | 0]),
    // The tool in the hand, its level, how many tools, what was thrown at which side (4 is the boss), and the fight.
    tool: num(m.tool, 0, 63) | 0, lv: num(m.lv, 0, 999) | 0, owned: num(m.owned, 1, 64) | 0, hit: num(m.hit, 0, 30),
    shots: list(m.shots, 8).map((x) => [num(x[0], 0, 63) | 0, num(x[1], 0, 4) | 0, num(x[2], 0, 1), num(x[3], 0, 1)]), ...(boss && { boss }),
  };
}
/** A row of play stats, or null when it is not one. */
export function visit(r: any) {
  const id = (v: any) => typeof v === "string" && /^[a-z0-9]{12}$/.test(v), text = (v: any, most: number) => typeof v === "string" && v.length <= most;
  return r && id(r.who) && id(r.s) && Number.isInteger(r.n) && r.n >= 0 && r.n < 10_000 && text(r.text, 40_000) && text(r.sum, 12_000) ? (r as { who: string; s: string; n: number; text: string; sum: string }) : null;
}
