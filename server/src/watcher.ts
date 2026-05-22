import chokidar, { type FSWatcher } from "chokidar";
import { existsSync } from "fs";
import type { ServerWebSocket } from "bun";
import type { Config } from "./config";
import { getChanges as realGetChanges } from "./git";
import type { FileChange } from "./git";

type WsData = { id: string };
const clients = new Set<ServerWebSocket<WsData>>();
let watcher: FSWatcher | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

export function addClient(ws: ServerWebSocket<WsData>) {
  clients.add(ws);
}

export function removeClient(ws: ServerWebSocket<WsData>) {
  clients.delete(ws);
}

export function broadcast(data: unknown) {
  const msg = JSON.stringify(data);
  for (const ws of clients) {
    ws.send(msg);
  }
}

export type GetChangesFn = typeof realGetChanges;

/** Start watching all packages in all projects */
export function startWatching(config: Config, getChangesFn: GetChangesFn = realGetChanges) {
  stopWatching();

  const paths = config.projects.flatMap((p) =>
    p.packages.map((pkg) => pkg.path)
  ).filter((p) => existsSync(p));

  if (paths.length === 0) return;

  watcher = chokidar.watch(paths, {
    ignored: /(^|[/\\])(\.git|node_modules|build|dist)[/\\]/,
    persistent: true,
    ignoreInitial: true,
  });

  watcher.on("error", (err: unknown) => console.error("watcher error:", err));

  const handleChange = () => {
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      const allChanges: FileChange[] = [];
      for (const project of config.projects) {
        for (const pkg of project.packages) {
          const changes = await getChangesFn(pkg.path, pkg.id, config.settings);
          allChanges.push(...changes);
        }
      }
      broadcast({ type: "changes", data: allChanges });
    }, 300);
  };

  watcher.on("change", handleChange);
  watcher.on("add", handleChange);
  watcher.on("unlink", handleChange);
}

export function stopWatching() {
  if (watcher) {
    watcher.close();
    watcher = null;
  }
}
