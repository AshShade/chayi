import { describe, test, expect, mock, beforeEach } from "bun:test";
import { api } from "../api";

// Mock fetch globally
const mockFetch = mock(() => Promise.resolve(new Response(JSON.stringify([]), { headers: { "Content-Type": "application/json" } })));
globalThis.fetch = mockFetch as unknown as typeof fetch;

beforeEach(() => {
  mockFetch.mockClear();
});

describe("api", () => {
  test("getProjects calls /api/projects", async () => {
    await api.getProjects();
    expect(mockFetch).toHaveBeenCalledTimes(1);
    const call = mockFetch.mock.calls[0][0] as string;
    expect(call).toContain("/api/projects");
  });

  test("getSettings calls /api/settings", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ compareBase: "HEAD", wipPrefix: "wip:", port: 9527 })));
    const result = await api.getSettings();
    expect(result.compareBase).toBe("HEAD");
  });

  test("createProject sends POST with name", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ id: "1", name: "Test", packages: [] })));
    const result = await api.createProject("Test");
    expect(result.name).toBe("Test");
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("POST");
  });

  test("browse encodes path", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ path: "/tmp", entries: [] })));
    await api.browse("/tmp/my dir");
    const call = mockFetch.mock.calls[0][0] as string;
    expect(call).toContain(encodeURIComponent("/tmp/my dir"));
  });

  test("isGitRepo encodes path", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ isGitRepo: true })));
    const result = await api.isGitRepo("/home/user/repo");
    expect(result.isGitRepo).toBe(true);
  });

  test("deleteProject sends DELETE", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true })));
    await api.deleteProject("abc");
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/projects/abc");
    expect(init.method).toBe("DELETE");
  });

  test("addPackage sends POST with path", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ id: "p1", name: "pkg", path: "/x" })));
    const result = await api.addPackage("proj1", "/x");
    expect(result.name).toBe("pkg");
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/projects/proj1/packages");
    expect(init.method).toBe("POST");
  });

  test("removePackage sends DELETE", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ ok: true })));
    await api.removePackage("proj1", "pkg1");
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/projects/proj1/packages/pkg1");
    expect(init.method).toBe("DELETE");
  });

  test("getChanges calls correct endpoint", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify([])));
    const result = await api.getChanges("proj1");
    expect(Array.isArray(result)).toBe(true);
    expect((mockFetch.mock.calls[0][0] as string)).toContain("/projects/proj1/changes");
  });

  test("updateSettings sends PUT", async () => {
    mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ compareBase: "stable-head", wipPrefix: "wip:", port: 9527 })));
    const result = await api.updateSettings({ compareBase: "stable-head" });
    expect(result.compareBase).toBe("stable-head");
    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(init.method).toBe("PUT");
  });
});
