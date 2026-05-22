const BASE = "/api";

export interface AppSettings {
  compareBase: "HEAD" | "stable-head";
  wipPrefix: string;
  port: number;
  browseRoot: string;
}

export interface Package {
  id: string;
  name: string;
  path: string;
  alias?: string;
}

export interface Project {
  id: string;
  name: string;
  packages: Package[];
}

export interface FileChange {
  packageId: string;
  filePath: string;
  changeType: "M" | "A" | "D" | "R";
  diff: string;
}

export interface GitInfo {
  packageId: string;
  branch: string;
  commits: { hash: string; message: string }[];
}

async function json<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  return res.json();
}

export const api = {
  getSettings: () => json<AppSettings>("/settings"),
  updateSettings: (s: Partial<AppSettings>) =>
    json<AppSettings>("/settings", { method: "PUT", body: JSON.stringify(s) }),

  getProjects: () => json<Project[]>("/projects"),
  createProject: (name: string) =>
    json<Project>("/projects", { method: "POST", body: JSON.stringify({ name }) }),
  deleteProject: (id: string) =>
    json<void>(`/projects/${id}`, { method: "DELETE" }),

  addPackage: (projectId: string, path: string) =>
    json<Package>(`/projects/${projectId}/packages`, {
      method: "POST",
      body: JSON.stringify({ path }),
    }),
  removePackage: (projectId: string, packageId: string) =>
    json<void>(`/projects/${projectId}/packages/${packageId}`, { method: "DELETE" }),

  renamePackage: (projectId: string, packageId: string, alias: string) =>
    json<Package>(`/projects/${projectId}/packages/${packageId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alias }),
    }),

  getChanges: (projectId: string) => json<FileChange[]>(`/projects/${projectId}/changes`),

  getGitInfo: (projectId: string) =>
    json<GitInfo[]>(`/projects/${projectId}/git-info`),

  getExpandedDiff: (projectId: string, packageId: string, filePath: string) =>
    json<{ diff: string }>(`/projects/${projectId}/packages/${packageId}/diff/${encodeURIComponent(filePath)}?context=9999`),

  browse: (path: string) =>
    json<{ path: string; entries: { name: string; path: string; isDir: boolean }[] }>(
      `/fs/browse?path=${encodeURIComponent(path)}`
    ),
  isGitRepo: (path: string) =>
    json<{ isGitRepo: boolean }>(`/fs/is-git-repo?path=${encodeURIComponent(path)}`),
};
