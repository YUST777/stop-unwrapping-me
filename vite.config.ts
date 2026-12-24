import { appendFile, mkdir } from "node:fs/promises";
import type { Plugin } from "vite";

/** Saves what the recorder sends to playlogs/. Only the dev server has this, the built game never records. */
const playlog: Plugin = {
  name: "playlog",
  apply: "serve",
  configureServer(server) {
    server.middlewares.use("/playlog", (req, res) => {
      const run = new URL(req.url ?? "", "http://x").searchParams.get("run") ?? "";
      const end = (code: number) => { res.statusCode = code; res.end(); };
      // Other websites can also reach localhost, so only the game itself may write.
      if (req.method !== "POST" || req.headers["sec-fetch-site"] !== "same-origin" || !/^[\w-]{1,40}$/.test(run)) return end(400);
      let text = "";
      req.setEncoding("utf8");
      req.on("data", (d: string) => { if ((text += d).length > 100_000) req.destroy(); });
      req.on("end", async () => {
        try {
          await mkdir("playlogs", { recursive: true });
          await appendFile(`playlogs/${run}.jsonl`, text);
          end(204);
        } catch (e) { server.config.logger.error(`playlog: ${e}`); end(500); }
      });
    });
  },
};
/** Search engines and link previews need full addresses. Only our own website has one, so other builds go without. */
const site = process.env.VITE_ROOMS;
const address: Plugin = {
  name: "address",
  apply: "build",
  transformIndexHtml: () => site?.startsWith("https://") ? [
    { tag: "link", attrs: { rel: "canonical", href: `${site}/` } },
    { tag: "meta", attrs: { property: "og:url", content: `${site}/` } },
    { tag: "meta", attrs: { property: "og:image", content: `${site}/cover.jpg` } },
    { tag: "meta", attrs: { name: "twitter:card", content: "summary_large_image" } },
    { tag: "script", attrs: { type: "application/ld+json" }, children: JSON.stringify({ "@context": "https://schema.org", "@type": "VideoGame", name: "Stop Unwrapping Me!", url: `${site}/`, image: `${site}/cover.jpg`, description: "A funny 3D Christmas game: rip a million layers off a present that begs you to stop.", genre: ["Clicker", "Christmas"], gamePlatform: "Web browser", applicationCategory: "Game", operatingSystem: "Any", playMode: ["SinglePlayer", "CoOp"], offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } }) },
  ] : [],
};
export default { base: "./", plugins: [playlog, address], server: { watch: { ignored: ["**/playlogs/**"] } } };
