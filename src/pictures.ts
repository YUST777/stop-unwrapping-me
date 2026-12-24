/** Pictures that `bun tools/bake.ts` has drawn from the models, by name. */
const byName = (files: Record<string, string>) => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(".webp", ""), url]));
export const ICONS: Record<string, string> = byName(import.meta.glob<string>("./baked/icons/*.webp", { eager: true, query: "?url", import: "default" }));
export const PICTURES: Record<string, string> = byName(import.meta.glob<string>("./baked/art/*.webp", { eager: true, query: "?url", import: "default" }));
export const PAPERS: Record<string, string> = byName(import.meta.glob<string>("./baked/papers/*.webp", { eager: true, query: "?url", import: "default" }));
