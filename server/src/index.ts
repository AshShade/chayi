import { Hono } from "hono";
import { cors } from "hono/cors";
import { serveStatic } from "hono/bun";
import { FileStore } from "./file-store";
import { api } from "./routes";
import { addClient, removeClient, startWatching } from "./watcher";

const store = new FileStore();
const config = store.load();
const isDev = process.env.NODE_ENV !== "production";

// In dev: backend on 9528 (Vite proxies to us). In prod: backend on 9527 (serves static).
const port = Number(process.env.PORT) || (isDev ? 9528 : (config.settings.port || 9527));

const app = new Hono();
app.use("/*", cors());
app.route("/", api);

if (!isDev) {
  app.use("/*", serveStatic({ root: "../client/dist" }));
  app.get("/*", serveStatic({ path: "../client/dist/index.html" }));
}

Bun.serve<{ id: string }>({
  port,
  fetch(req, server) {
    const url = new URL(req.url);
    if (url.pathname === "/ws") {
      const upgraded = server.upgrade(req, { data: { id: crypto.randomUUID() } });
      if (upgraded) return undefined as never;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }
    return app.fetch(req);
  },
  websocket: {
    open(ws) { addClient(ws as never); },
    close(ws) { removeClient(ws as never); },
    message() {},
  },
});

startWatching(config);
console.log(`Chayi ${isDev ? "API" : "server"} at http://localhost:${port}`);
