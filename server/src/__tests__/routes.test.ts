import { describe, test, expect, afterAll } from "bun:test";
import { MemoryStore } from "../memory-store";
import { createApi } from "../routes";
import { stopWatching } from "../watcher";
import type { GitClient } from "../git-client";

const mockGitClient: GitClient = {
  isGitRepo: async (path) => path !== "/tmp",
  log: async () => "abc123\nfeat: initial\ndef456\nfix: bug",
  diffNameStatus: async () => "M\tsrc/main.ts",
  diff: async () => "diff --git a/src/main.ts b/src/main.ts\n--- a/src/main.ts\n+++ b/src/main.ts\n@@ -1 +1 @@\n-old\n+new",
  lsUntracked: async () => [],
  diffUntracked: async () => "",
  branch: async () => "main",
  recentCommits: async () => "abc1234 feat: initial",
  diffFile: async () => "diff --git a/f b/f\n--- a/f\n+++ b/f\n@@ -1 +1 @@\n-old\n+new",
};

const api = createApi(new MemoryStore(), mockGitClient);

afterAll(() => stopWatching());

const req = (path: string, init?: RequestInit) =>
  api.fetch(new Request(`http://localhost${path}`, init));

describe("routes", () => {
  test("GET /api/settings returns settings", async () => {
    const res = await req("/api/settings");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.compareBase).toBeDefined();
    expect(data.port).toBeDefined();
  });

  test("PUT /api/settings updates settings", async () => {
    const res = await req("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ compareBase: "stable-head" }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.compareBase).toBe("stable-head");
    // Reset
    await req("/api/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ compareBase: "HEAD" }) });
  });

  test("GET /api/projects returns array", async () => {
    const res = await req("/api/projects");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test("POST /api/projects creates a project", async () => {
    const res = await req("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Project" }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.name).toBe("Test Project");
    expect(data.id).toBeDefined();
  });

  test("PUT /api/projects/:id updates name", async () => {
    // Create first
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Rename Me" }) });
    const project = await createRes.json();
    // Update
    const res = await req(`/api/projects/${project.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Renamed" }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.name).toBe("Renamed");
  });

  test("PUT /api/projects/:id returns 404 for unknown", async () => {
    const res = await req("/api/projects/nonexistent", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "x" }) });
    expect(res.status).toBe(404);
  });

  test("DELETE /api/projects/:id deletes project", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Delete Me" }) });
    const project = await createRes.json();
    const res = await req(`/api/projects/${project.id}`, { method: "DELETE" });
    expect(res.status).toBe(200);
  });

  test("POST /api/projects/:id/packages rejects non-git repo", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Pkg Test" }) });
    const project = await createRes.json();
    const res = await req(`/api/projects/${project.id}/packages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "/tmp" }) });
    expect(res.status).toBe(400);
  });

  test("POST /api/projects/:id/packages returns 404 for unknown project", async () => {
    const res = await req("/api/projects/nonexistent/packages", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "/tmp" }) });
    expect(res.status).toBe(404);
  });

  test("DELETE /api/projects/:projectId/packages/:packageId", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Pkg Del" }) });
    const project = await createRes.json();
    const res = await req(`/api/projects/${project.id}/packages/nonexistent`, { method: "DELETE" });
    expect(res.status).toBe(200);
  });

  test("DELETE /api/projects/:projectId/packages/:packageId returns 404 for unknown project", async () => {
    const res = await req("/api/projects/nonexistent/packages/pkg1", { method: "DELETE" });
    expect(res.status).toBe(404);
  });

  test("PATCH /api/projects/:projectId/packages/:packageId sets alias", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "AliasTest" }) });
    const project = await createRes.json();
    const addRes = await req(`/api/projects/${project.id}/packages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "/mock/repo" }) });
    const pkg = await addRes.json();
    const res = await req(`/api/projects/${project.id}/packages/${pkg.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alias: "My Alias" }) });
    expect(res.status).toBe(200);
    const updated = await res.json();
    expect(updated.alias).toBe("My Alias");
  });

  test("PATCH /api/projects/:projectId/packages/:packageId clears alias with empty string", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "ClearAlias" }) });
    const project = await createRes.json();
    const addRes = await req(`/api/projects/${project.id}/packages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "/mock/repo" }) });
    const pkg = await addRes.json();
    await req(`/api/projects/${project.id}/packages/${pkg.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alias: "Temp" }) });
    const res = await req(`/api/projects/${project.id}/packages/${pkg.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alias: "" }) });
    expect(res.status).toBe(200);
    const updated = await res.json();
    expect(updated.alias).toBeUndefined();
  });

  test("POST /api/projects/:id/packages accepts real git repo", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Real Repo" }) });
    const project = await createRes.json();
    // Use current project as a git repo fixture
    const repoPath = "/mock/repo";
    const res = await req(`/api/projects/${project.id}/packages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: repoPath }) });
    expect(res.status).toBe(201);
    const pkg = await res.json();
    expect(pkg.path).toBe(repoPath);
  });

  test("GET /api/projects/:id/changes returns 404 for unknown", async () => {
    const res = await req("/api/projects/nonexistent/changes");
    expect(res.status).toBe(404);
  });

  test("GET /api/projects/:id/changes returns array for existing", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Changes Test" }) });
    const project = await createRes.json();
    const res = await req(`/api/projects/${project.id}/changes`);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test("GET /api/projects/:id/changes with packages returns changes", async () => {
    const createRes = await req("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Full Changes" }) });
    const project = await createRes.json();
    const repoPath = "/mock/repo";
    await req(`/api/projects/${project.id}/packages`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: repoPath }) });
    const res = await req(`/api/projects/${project.id}/changes`);
    expect(res.status).toBe(200);
  }, 15000);

  test("GET /api/fs/browse returns entries", async () => {
    const res = await req("/api/fs/browse?path=/tmp");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.path).toBe("/tmp");
    expect(Array.isArray(data.entries)).toBe(true);
  });

  test("GET /api/fs/browse returns 400 for invalid path", async () => {
    const res = await req("/api/fs/browse?path=/nonexistent_xyz_99");
    expect(res.status).toBe(400);
  });

  test("GET /api/fs/browse handles stat failures gracefully", async () => {
    // Create dir with broken symlink
    const { mkdtempSync, symlinkSync, rmSync } = await import("fs");
    const { join } = await import("path");
    const { tmpdir } = await import("os");
    const dir = mkdtempSync(join(tmpdir(), "chayi-browse-"));
    symlinkSync("/nonexistent_target_xyz", join(dir, "broken-link"));
    const res = await req(`/api/fs/browse?path=${encodeURIComponent(dir)}`);
    expect(res.status).toBe(200);
    const data = await res.json();
    // broken symlink still shows up with isDir: false
    const broken = data.entries.find((e: any) => e.name === "broken-link");
    expect(broken).toBeDefined();
    expect(broken.isDir).toBe(false);
    rmSync(dir, { recursive: true });
  });

  test("GET /api/fs/is-git-repo returns boolean", async () => {
    const res = await req("/api/fs/is-git-repo?path=/tmp");
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.isGitRepo).toBe(false);
  });

  test("GET /api/fs/is-git-repo returns 400 without path", async () => {
    const res = await req("/api/fs/is-git-repo");
    expect(res.status).toBe(400);
  });
});

describe("expand-diff route - config combinations", () => {
  const modes = ["HEAD", "stable-head"] as const;

  for (const mode of modes) {
    test(`GET /diff/:filePath returns consistent result in ${mode} mode`, async () => {
      // Set compareBase
      await req("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compareBase: mode }),
      });
      // Create project + add the e2e repo (has known changes)
      const createRes = await req("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: `DiffMode-${mode}` }),
      });
      const project = await createRes.json();
      const addRes = await req(`/api/projects/${project.id}/packages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: "/mock/repo" }),
      });
      const pkg = await addRes.json();

      // Get changes first to know what files are available
      const changesRes = await req(`/api/projects/${project.id}/changes`);
      const changes = await changesRes.json();

      if (changes.length > 0) {
        // Expand the first changed file
        const filePath = encodeURIComponent(changes[0].filePath);
        const expandRes = await req(`/api/projects/${project.id}/packages/${pkg.id}/diff/${filePath}?context=9999`);
        const data = await expandRes.json();
        expect(expandRes.status).toBe(200);
        // If getChanges found changes, expand-diff must also return a non-empty diff
        expect(data.diff).not.toBe("");
      }

      // Reset
      await req("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ compareBase: "HEAD" }),
      });
    });
  }
});
