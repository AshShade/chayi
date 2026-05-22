import { Hono } from "hono";
import { readdirSync, statSync } from "fs";
import { join, basename } from "path";
import type { Project, Package } from "./config";
import type { ConfigStore } from "./store";
import { FileStore } from "./file-store";
import { isGitRepo, getChanges, getGitInfo, getCompareRef } from "./git";
import { realGitClient } from "./git-client";
import { startWatching } from "./watcher";

import type { GitClient } from "./git-client";

export function createApi(store: ConfigStore = new FileStore(), gitClient: GitClient = realGitClient) {
  const api = new Hono().basePath("/api");

  api.get("/settings", (c) => c.json(store.load().settings));
  api.put("/settings", async (c) => {
    const config = store.load();
    config.settings = { ...config.settings, ...(await c.req.json()) };
    store.save(config);
    try { startWatching(config); } catch (e) { console.error("watcher start failed:", e); }
    return c.json(config.settings);
  });

  api.get("/projects", (c) => c.json(store.load().projects));

  api.post("/projects", async (c) => {
    const config = store.load();
    const { name } = await c.req.json<{ name: string }>();
    const project: Project = { id: crypto.randomUUID(), name, packages: [] };
    config.projects.push(project);
    store.save(config);
    try { startWatching(config); } catch (e) { console.error("watcher start failed:", e); }
    return c.json(project, 201);
  });

  api.put("/projects/:id", async (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("id"));
    if (!project) return c.json({ error: "Not found" }, 404);
    const { name } = await c.req.json<{ name: string }>();
    project.name = name;
    store.save(config);
    return c.json(project);
  });

  api.delete("/projects/:id", (c) => {
    const config = store.load();
    config.projects = config.projects.filter((p) => p.id !== c.req.param("id"));
    store.save(config);
    try { startWatching(config); } catch (e) { console.error("watcher start failed:", e); }
    return c.json({ ok: true });
  });

  api.post("/projects/:id/packages", async (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("id"));
    if (!project) return c.json({ error: "Not found" }, 404);
    const { path } = await c.req.json<{ path: string }>();
    if (project.packages.some((p) => p.path === path)) return c.json({ error: "Already added" }, 409);
    if (!(await isGitRepo(path, gitClient))) return c.json({ error: "Not a git repo" }, 400);
    const pkg: Package = { id: crypto.randomUUID(), name: basename(path), path };
    project.packages.push(pkg);
    store.save(config);
    try { startWatching(config); } catch (e) { console.error("watcher start failed:", e); }
    return c.json(pkg, 201);
  });

  api.delete("/projects/:projectId/packages/:packageId", (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("projectId"));
    if (!project) return c.json({ error: "Not found" }, 404);
    project.packages = project.packages.filter((p) => p.id !== c.req.param("packageId"));
    store.save(config);
    try { startWatching(config); } catch (e) { console.error("watcher start failed:", e); }
    return c.json({ ok: true });
  });

  api.patch("/projects/:projectId/packages/:packageId", async (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("projectId"));
    if (!project) return c.json({ error: "Not found" }, 404);
    const pkg = project.packages.find((p) => p.id === c.req.param("packageId"));
    if (!pkg) return c.json({ error: "Not found" }, 404);
    const { alias } = await c.req.json<{ alias?: string }>();
    pkg.alias = alias?.trim() || undefined;
    store.save(config);
    return c.json(pkg);
  });

  api.get("/projects/:id/changes", async (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("id"));
    if (!project) return c.json({ error: "Not found" }, 404);
    const allChanges = [];
    for (const pkg of project.packages) {
      const changes = await getChanges(pkg.path, pkg.id, config.settings, gitClient);
      allChanges.push(...changes);
    }
    return c.json(allChanges);
  });

  api.get("/projects/:id/git-info", async (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("id"));
    if (!project) return c.json({ error: "Not found" }, 404);
    const infos = await Promise.all(project.packages.map((pkg) => getGitInfo(pkg.path, pkg.id, 5, gitClient)));
    return c.json(infos);
  });

  api.get("/projects/:projectId/packages/:packageId/diff/:filePath{.+}", async (c) => {
    const config = store.load();
    const project = config.projects.find((p) => p.id === c.req.param("projectId"));
    if (!project) return c.json({ error: "Not found" }, 404);
    const pkg = project.packages.find((p) => p.id === c.req.param("packageId"));
    if (!pkg) return c.json({ error: "Not found" }, 404);
    const contextLines = Number(c.req.query("context") || "9999");
    const ref = await getCompareRef(pkg.path, config.settings, gitClient);
    const diff = await gitClient.diffFile(pkg.path, ref, c.req.param("filePath"), contextLines);
    return c.json({ diff });
  });

  api.get("/fs/browse", async (c) => {
    const dir = c.req.query("path") || "/";
    try {
      const entries = readdirSync(dir).map((name) => {
        const fullPath = join(dir, name);
        try {
          const stat = statSync(fullPath);
          return { name, path: fullPath, isDir: stat.isDirectory() };
        } catch {
          return { name, path: fullPath, isDir: false };
        }
      });
      const visible = entries
        .filter((e) => !e.name.startsWith("."))
        .sort((a, b) => (a.isDir === b.isDir ? a.name.localeCompare(b.name) : a.isDir ? -1 : 1));
      return c.json({ path: dir, entries: visible });
    } catch {
      return c.json({ error: "Cannot read directory" }, 400);
    }
  });

  api.get("/fs/is-git-repo", async (c) => {
    const path = c.req.query("path");
    if (!path) return c.json({ error: "path required" }, 400);
    return c.json({ isGitRepo: await isGitRepo(path, gitClient) });
  });

  return api;
}

// Default export for production use
export const api = createApi();
