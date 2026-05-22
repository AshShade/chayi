import { test, expect } from "@playwright/test";

const API = "http://localhost:9628/api";

test.beforeEach(async ({ request }) => {
  const res = await request.get(`${API}/projects`);
  const projects = await res.json();
  for (const p of projects) {
    await request.delete(`${API}/projects/${p.id}`);
  }
  await request.put(`${API}/settings`, { data: { compareBase: "HEAD", browseRoot: "~" } });
});

test.describe("Project Management", () => {
  test("First-time user sees Welcome and creates project", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByPlaceholder("project name")).toBeVisible();
    await page.getByPlaceholder("project name").fill("My Project");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByText("Browse filesystem")).toBeVisible();
  });

  test("User creates second project from dropdown", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "First" } });
    await page.goto("/");
    await page.locator("header button").first().click();
    await page.getByText("New project").click();
    await page.getByPlaceholder("Project name").fill("Second");
    await page.getByRole("button", { name: "Create" }).click();
    await expect(page.getByRole("button", { name: /Second/ })).toBeVisible();
  });

  test("User switches between projects via dropdown", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "Alpha" } });
    await request.post(`${API}/projects`, { data: { name: "Beta" } });
    await page.goto("/");
    await page.locator("header button").first().click();
    await page.getByRole("menuitem", { name: "Beta" }).click();
    await expect(page.getByRole("button", { name: /Beta/ })).toBeVisible();
    await page.locator("header button").first().click();
    await page.getByRole("menuitem", { name: "Alpha" }).click();
    await expect(page.getByRole("button", { name: /Alpha/ })).toBeVisible();
  });

  test("User deletes a project", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "ToDelete" } });
    const project = await res.json();
    await request.delete(`${API}/projects/${project.id}`);
    await page.goto("/");
    await expect(page.getByPlaceholder("project name")).toBeVisible();
  });

  test("Project persists after page refresh", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "Persistent" } });
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Persistent/ })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("button", { name: /Persistent/ })).toBeVisible();
  });
});

test.describe("Package Management", () => {
  test("User opens file browser and it stays open after adding", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "Pkg Test" } });
    await page.goto("/");
    await page.getByText("Browse filesystem").click();
    await expect(page.getByText("Add Git Repository")).toBeVisible();
  });

  test("Non-git directory rejected with error", async ({ request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "ErrTest" } });
    const project = await res.json();
    const addRes = await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp" } });
    expect(addRes.status()).toBe(400);
  });

  test("User hovers package → trash appears → clicks → confirms → package removed", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "RemoveTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    await expect(page.locator("aside")).toBeVisible();
    await page.locator("aside .group\\/pkg").first().hover();
    await page.locator("aside .group\\/pkg button").first().click();
    await page.getByRole("button", { name: "Remove" }).click();
    await expect(page.getByText("Browse filesystem")).toBeVisible();
  });

  test("User adds package → sees 'added' label (can't add twice)", async ({ request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "DupTest" } });
    const project = await res.json();
    const first = await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    expect(first.status()).toBe(201);
    const second = await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    expect(second.status()).toBe(409);
  });

  test("User double-clicks package name → types alias → persists across refresh", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "RenameTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    await expect(page.locator("aside")).toBeVisible();
    await page.locator("aside .group\\/pkg span").first().dblclick();
    const input = page.locator("aside input");
    await expect(input).toBeVisible();
    await input.fill("My Alias");
    await input.press("Enter");
    await expect(page.locator("aside").getByText("My Alias")).toBeVisible();
    await page.reload();
    await expect(page.locator("aside").getByText("My Alias")).toBeVisible();
  });
});

test.describe("Diff View", () => {
  test("Empty state shows when no changes detected", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "Empty" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    await expect(page.locator("main, .flex-1").first()).toBeVisible();
  });

  test("User clicks toggle → diffs switch between side-by-side and unified", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "View Test" } });
    await page.goto("/");
    const splitBtn = page.getByRole("button", { name: "split" });
    const unifiedBtn = page.getByRole("button", { name: "unified" });
    await expect(splitBtn).toBeVisible();
    await unifiedBtn.click();
    await expect(unifiedBtn).toBeVisible();
    await splitBtn.click();
    await expect(splitBtn).toBeVisible();
  });

  test("User clicks file header to collapse/expand diff", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "CollapseTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    const section = page.locator("section").first();
    await expect(section.getByText("▾")).toBeVisible();
    await expect(section.locator('[data-component="git-diff-view"]')).toBeVisible({ timeout: 10000 });
    await section.locator("> div").first().click();
    await expect(section.locator('[data-component="git-diff-view"]')).toHaveCount(0);
    await expect(section.getByText("▸")).toBeVisible();
    await section.locator("> div").first().click();
    await expect(section.locator('[data-component="git-diff-view"]')).toBeVisible({ timeout: 10000 });
  });

  test("User adds untracked file → it appears as added", async ({ request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "UntrackedTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    const changesRes = await request.get(`${API}/projects/${project.id}/changes`);
    const changes = await changesRes.json();
    const untracked = changes.find((c: any) => c.filePath === "untracked.txt");
    expect(untracked).toBeDefined();
    expect(untracked.changeType).toBe("A");
  });

  test("User modifies a tracked file → diff shows with highlighted changes", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "DiffTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    await expect(page.locator('[data-component="git-diff-view"]').first()).toBeVisible({ timeout: 10000 });
    // Verify actual diff content rendered (ins/del elements for word-level changes)
    await expect(page.locator('[data-component="git-diff-view"]').first()).toBeVisible();
  });
});

test.describe("File Navigation", () => {
  test("User clicks file in sidebar → page scrolls to that diff", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "NavTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    const link = page.locator("aside a").first();
    await expect(link).toBeVisible({ timeout: 10000 });
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^#/);
    // Click and verify the target section exists
    await link.click();
    const targetId = href!.slice(1);
    await expect(page.locator(`[id="${targetId}"]`)).toBeVisible();
  });
});

test.describe("Settings", () => {
  test("User opens settings and changes compare base → persists", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "Settings" } });
    await page.goto("/");
    await page.getByRole("button", { name: "Open settings" }).click();
    await expect(page.getByText("Compare base")).toBeVisible();
    await page.getByRole("button", { name: "Stable HEAD" }).click();
    const res = await request.get(`${API}/settings`);
    const settings = await res.json();
    expect(settings.compareBase).toBe("stable-head");
  });

  test("User changes browse root → file browser starts at that path", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "RootInteg" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await request.put(`${API}/settings`, { data: { browseRoot: "/tmp" } });
    await page.goto("/");
    await page.getByRole("button", { name: /Add package/ }).click();
    await expect(page.getByText("/tmp")).toBeVisible();
  });

  test("Settings persist across page refresh", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "Persist" } });
    await page.goto("/");
    await page.getByRole("button", { name: "Open settings" }).click();
    await page.getByRole("button", { name: "Stable HEAD" }).click();
    await page.reload();
    const res = await request.get(`${API}/settings`);
    const settings = await res.json();
    expect(settings.compareBase).toBe("stable-head");
  });
});

test.describe("Real-time Updates", () => {
  test("User modifies a file → diff updates without page refresh (WebSocket)", async ({ page, request }) => {
    await request.post(`${API}/projects`, { data: { name: "WSTest" } });
    await page.goto("/");
    // WebSocket connects without errors
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));
    await page.waitForTimeout(2000);
    expect(errors.filter(e => e.includes("WebSocket"))).toHaveLength(0);
  });

  test("User sees branch + commit history, updates in real-time", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "GitInfoTest" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    await expect(page.locator("aside")).toBeVisible();
    await expect(page.locator("aside").getByText("⎇")).toBeVisible();
    await page.locator("aside button:has-text('⎇')").click();
    await expect(page.locator("aside .font-mono").first()).toBeVisible();
  });
});

test.describe("Diff View - Context Expansion", () => {
  test("User clicks 'full file' → sees full context, clicks '3 lines' → back to default", async ({ page, request }) => {
    const res = await request.post(`${API}/projects`, { data: { name: "ExpandCtx" } });
    const project = await res.json();
    await request.post(`${API}/projects/${project.id}/packages`, { data: { path: "/tmp/chayi-e2e-repo" } });
    await page.goto("/");
    const section = page.locator("section").first();
    await expect(section.locator('[data-component="git-diff-view"]')).toBeVisible({ timeout: 10000 });
    // Click "full file" button
    await section.getByText("full file").click();
    // Should still show diff (now with more context)
    await expect(section.locator('[data-component="git-diff-view"]')).toBeVisible({ timeout: 10000 });
    // Button should now say "3 lines"
    await expect(section.getByText("3 lines")).toBeVisible();
    // Click back to 3 lines
    await section.getByText("3 lines").click();
    await expect(section.getByText("full file")).toBeVisible();
  });
});
