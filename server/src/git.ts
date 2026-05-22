import type { GitClient } from "./git-client";
import { realGitClient } from "./git-client";
import type { AppSettings } from "./config";

export interface FileChange {
  packageId: string;
  filePath: string;
  changeType: "M" | "A" | "D" | "R";
  diff: string;
}

export async function isGitRepo(path: string, client: GitClient = realGitClient): Promise<boolean> {
  return client.isGitRepo(path);
}

/** Find the stable HEAD — first ancestor commit not starting with wipPrefix */
export function findStableHead(logOutput: string, wipPrefix: string): string {
  if (!logOutput.trim()) return "HEAD";
  const lines = logOutput.split("\n");
  for (let i = 0; i < lines.length; i += 2) {
    const hash = lines[i];
    const subject = lines[i + 1] || "";
    if (hash && !subject.toLowerCase().startsWith(wipPrefix.toLowerCase())) {
      return hash;
    }
  }
  return "HEAD";
}

/** Get the compare ref based on settings */
export async function getCompareRef(repoPath: string, settings: AppSettings, client: GitClient): Promise<string> {
  if (settings.compareBase === "stable-head") {
    try {
      const logOutput = await client.log(repoPath, 50);
      return findStableHead(logOutput, settings.wipPrefix);
    } catch {
      return "HEAD";
    }
  }
  return "HEAD";
}

/** Split a combined diff output into per-file diffs */
export function splitDiffByFile(diff: string): Map<string, string> {
  const map = new Map<string, string>();
  const parts = diff.split(/^diff --git /m);
  for (const part of parts) {
    if (!part.trim()) continue;
    const match = part.match(/^a\/(.+?) b\//);
    if (match) {
      map.set(match[1], "diff --git " + part);
    }
  }
  return map;
}

/** Parse git diff --name-status output into FileChange array */
export function parseNameStatus(statusOutput: string, fullDiff: string, packageId: string): FileChange[] {
  const statusLines = statusOutput.split("\n").filter(Boolean);
  const fileDiffs = splitDiffByFile(fullDiff);
  return statusLines.map((line) => {
    const [status, ...pathParts] = line.split("\t");
    const filePath = pathParts.join("\t");
    const changeType = status.startsWith("R") ? "R" : (status as "M" | "A" | "D");
    return { packageId, filePath, changeType, diff: fileDiffs.get(filePath) || "" };
  });
}

/** Get all file changes for a repo */
export async function getChanges(
  repoPath: string,
  packageId: string,
  settings: AppSettings,
  client: GitClient = realGitClient
): Promise<FileChange[]> {
  const ref = await getCompareRef(repoPath, settings, client);
  const changes: FileChange[] = [];

  try {
    const statusOutput = await client.diffNameStatus(repoPath, ref);
    const fullDiff = await client.diff(repoPath, ref);
    changes.push(...parseNameStatus(statusOutput, fullDiff, packageId));
  } catch { /* expected: git command may fail for non-repos */ }

  try {
    const untrackedFiles = await client.lsUntracked(repoPath);
    for (const filePath of untrackedFiles) {
      try {
        const diff = await client.diffUntracked(repoPath, filePath);
        changes.push({ packageId, filePath, changeType: "A", diff });
      } catch { /* expected: git command may fail for non-repos */ }
    }
  } catch { /* expected: git command may fail for non-repos */ }

  return changes;
}

export interface GitInfo {
  packageId: string;
  branch: string;
  commits: { hash: string; message: string }[];
}

export async function getGitInfo(
  repoPath: string,
  packageId: string,
  count = 5,
  client: GitClient = realGitClient
): Promise<GitInfo> {
  const [branch, log] = await Promise.all([
    client.branch(repoPath).catch(() => "unknown"),
    client.recentCommits(repoPath, count).catch(() => ""),
  ]);
  const commits = log.split("\n").filter(Boolean).map((line) => {
    const spaceIdx = line.indexOf(" ");
    return { hash: line.slice(0, spaceIdx), message: line.slice(spaceIdx + 1) };
  });
  return { packageId, branch, commits };
}
