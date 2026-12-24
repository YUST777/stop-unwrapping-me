/** Opens a page in a hidden Chrome and asks it for a value, for pictures that only a browser can draw. */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
export async function chrome(work: (page: { size(w: number, h: number, phone?: boolean): Promise<void>; open(url: string): Promise<void>; ask<T>(code: string): Promise<T>; until(code: string, seconds?: number): Promise<void>; touch(type: "Start" | "Move" | "End", x?: number, y?: number): Promise<void>; photo(quality: number, format?: "webp" | "jpeg"): Promise<Buffer> }) => Promise<void>) {
  const dir = await mkdtemp(`${tmpdir()}/bake-`), port = 10000 + Math.floor(Math.random() * 40000);
  const p = Bun.spawn([process.env.CHROME ?? "google-chrome", "--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--no-first-run", "--ignore-gpu-blocklist", "--use-angle=gl", "about:blank"], { stdout: "ignore", stderr: "ignore" });
  // A stopped script must not leave a hidden browser behind.
  const stop = () => { p.kill(); process.exit(1); };
  process.on("SIGTERM", stop).on("SIGINT", stop);
  try {
    let tab: { webSocketDebuggerUrl: string } | undefined;
    for (let i = 0; i < 50 && !tab; i++) { await Bun.sleep(200); tab = await fetch(`http://localhost:${port}/json`).then(async (r) => ((await r.json()) as any[]).find((t) => t.type === "page")).catch(() => undefined); }
    if (!tab) throw new Error("Chrome did not start");
    const ws = new WebSocket(tab.webSocketDebuggerUrl), wait = new Map<number, (m: any) => void>();
    await new Promise((r) => (ws.onopen = r));
    ws.onmessage = (e) => { const m = JSON.parse(e.data as string); if (m.id) (wait.get(m.id)?.(m), wait.delete(m.id)); };
    let id = 0;
    const send = (method: string, params = {}) => new Promise<any>((yes, no) => { wait.set(++id, (m) => (m.error ? no(new Error(m.error.message)) : yes(m.result))); ws.send(JSON.stringify({ id, method, params })); });
    const ask = async (expression: string) => { const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "The page failed"); return r.result.value; };
    await send("Page.enable");
    await work({
      size: async (width, height, phone = false) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: phone }); await send("Emulation.setTouchEmulationEnabled", { enabled: phone }); },
      open: (url) => send("Page.navigate", { url }),
      ask,
      until: async (code, seconds = 40) => { for (const end = Date.now() + seconds * 1000; ; await Bun.sleep(200)) { if (await ask(`!!(${code})`).catch(() => false)) return; if (Date.now() > end) throw new Error(`Waited too long for ${code}`); } },
      touch: (type, x = 0, y = 0) => send("Input.dispatchTouchEvent", { type: `touch${type}`, touchPoints: type === "End" ? [] : [{ x, y }] }),
      photo: async (quality, format = "webp") => Buffer.from((await send("Page.captureScreenshot", { format, quality })).data, "base64"),
    });
  } finally { p.kill(); await p.exited; await rm(dir, { recursive: true, force: true }); }
}
