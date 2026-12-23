import { expect, test } from "bun:test";
import { everything } from "../tools/shapes";
import { fresh, open } from "./baked";

test("no sculpture changed since the shapes were stored (else run: bun tools/bake.ts)", async () => {
  open(Bun.gunzipSync(await Bun.file(`${import.meta.dir}/baked/shapes.bin`).bytes()));
  fresh.on = true;
  everything();
  expect([...fresh.all.keys()]).toEqual([]);
}, 60_000);
