import { $ } from "bun";

export interface GitClient {
  isGitRepo(path: string): Promise<boolean>;
  log(repoPath: string, count: number): Promise<string>;
  diffNameStatus(repoPath: string, ref: string): Promise<string>;
  diff(repoPath: string, ref: string): Promise<string>;
  lsUntracked(repoPath: string): Promise<string[]>;
  diffUntracked(repoPath: string, filePath: string): Promise<string>;
  branch(repoPath: string): Promise<string>;
  recentCommits(repoPath: string, count: number): Promise<string>;
  diffFile(repoPath: string, ref: string, filePath: string, contextLines: number): Promise<string>;
}

export const realGitClient: GitClient = {
  async isGitRepo(path) {
    try {
      const r = await $`git -C ${path} rev-parse --git-dir`.quiet();
      return r.exitCode === 0;
    } catch { return false; }
  },
  async log(repoPath, count) {
    const r = await $`git -C ${repoPath} log --format=%H%n%s -n ${count}`.quiet();
    return r.stdout.toString().trim();
  },
  async diffNameStatus(repoPath, ref) {
    const r = await $`git -C ${repoPath} diff --name-status ${ref}`.quiet();
    return r.stdout.toString().trim();
  },
  async diff(repoPath, ref) {
    const r = await $`git -C ${repoPath} diff ${ref}`.quiet();
    return r.stdout.toString();
  },
  async lsUntracked(repoPath) {
    const r = await $`git -C ${repoPath} ls-files --others --exclude-standard`.quiet();
    return r.stdout.toString().trim().split("\n").filter(Boolean);
  },
  async diffUntracked(repoPath, filePath) {
    const r = await $`git -C ${repoPath} diff --no-index /dev/null ${filePath}`.quiet().nothrow();
    return r.stdout.toString();
  },
  async branch(repoPath) {
    const r = await $`git -C ${repoPath} rev-parse --abbrev-ref HEAD`.quiet();
    return r.stdout.toString().trim();
  },
  async recentCommits(repoPath, count) {
    const r = await $`git -C ${repoPath} log --oneline -n ${count}`.quiet();
    return r.stdout.toString().trim();
  },
  async diffFile(repoPath, ref, filePath, contextLines) {
    const r = await $`git -C ${repoPath} diff -U${contextLines} ${ref} -- ${filePath}`.quiet();
    return r.stdout.toString();
  },
};
