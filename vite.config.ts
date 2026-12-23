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
export default { base: "./", plugins: [playlog], server: { watch: { ignored: ["**/playlogs/**"] } } };
