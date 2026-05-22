import { describe, test, expect } from "bun:test";
import { isGitRepo, getChanges, getGitInfo, findStableHead, splitDiffByFile, parseNameStatus } from "../git";
import type { GitClient } from "../git-client";

const mockClient = (overrides: Partial<GitClient> = {}): GitClient => ({
  isGitRepo: async () => true,
  log: async () => "abc123\nwip: first\ndef456\nfeat: real commit",
  diffNameStatus: async () => "M\tsrc/main.ts\nA\tsrc/new.ts",
  diff: async () => "diff --git a/src/main.ts b/src/main.ts\n--- a/src/main.ts\n+++ b/src/main.ts\n@@ -1 +1 @@\n-old\n+new\ndiff --git a/src/new.ts b/src/new.ts\nnew file\n",
  lsUntracked: async () => ["untracked.txt"],
  diffUntracked: async () => "+new file content",
  branch: async () => "main",
  recentCommits: async () => "abc1234 feat: something\ndef5678 fix: bug",
  diffFile: async () => "diff --git a/f b/f\n",
  ...overrides,
});

describe("isGitRepo", () => {
  test("returns true when client says yes", async () => {
    expect(await isGitRepo("/repo", mockClient())).toBe(true);
  });

  test("returns false when client says no", async () => {
    expect(await isGitRepo("/tmp", mockClient({ isGitRepo: async () => false }))).toBe(false);
  });
});

describe("findStableHead", () => {
  test("returns first non-wip commit hash", () => {
    const log = "aaa111\nwip: stuff\nbbb222\nfeat: real work";
    expect(findStableHead(log, "wip:")).toBe("bbb222");
  });

  test("returns HEAD when all commits are wip", () => {
    const log = "aaa111\nwip: one\nbbb222\nwip: two";
    expect(findStableHead(log, "wip:")).toBe("HEAD");
  });

  test("case-insensitive prefix matching", () => {
    const log = "aaa111\nWIP: upper\nbbb222\nfeat: ok";
    expect(findStableHead(log, "wip:")).toBe("bbb222");
  });

  test("returns first hash when it doesn't match prefix", () => {
    const log = "aaa111\nfeat: first is fine";
    expect(findStableHead(log, "wip:")).toBe("aaa111");
  });

  test("returns HEAD for empty log", () => {
    expect(findStableHead("", "wip:")).toBe("HEAD");
  });
});

describe("splitDiffByFile", () => {
  test("splits multi-file diff", () => {
    const diff = "diff --git a/foo.ts b/foo.ts\ncontent1\ndiff --git a/bar.ts b/bar.ts\ncontent2\n";
    const result = splitDiffByFile(diff);
    expect(result.size).toBe(2);
    expect(result.get("foo.ts")).toContain("content1");
    expect(result.get("bar.ts")).toContain("content2");
  });

  test("handles empty diff", () => {
    expect(splitDiffByFile("").size).toBe(0);
  });

  test("handles single file diff", () => {
    const diff = "diff --git a/only.ts b/only.ts\nstuff";
    const result = splitDiffByFile(diff);
    expect(result.size).toBe(1);
    expect(result.has("only.ts")).toBe(true);
  });
});

describe("parseNameStatus", () => {
  test("parses M and A status lines", () => {
    const status = "M\tsrc/main.ts\nA\tsrc/new.ts";
    const diff = "diff --git a/src/main.ts b/src/main.ts\n-old\n+new";
    const result = parseNameStatus(status, diff, "pkg1");
    expect(result.length).toBe(2);
    expect(result[0]).toEqual({ packageId: "pkg1", filePath: "src/main.ts", changeType: "M", diff: expect.any(String) });
    expect(result[1]).toEqual({ packageId: "pkg1", filePath: "src/new.ts", changeType: "A", diff: "" });
  });

  test("handles R (rename) status", () => {
    const result = parseNameStatus("R100\told.ts\tnew.ts", "", "pkg1");
    expect(result[0].changeType).toBe("R");
  });

  test("handles empty status", () => {
    expect(parseNameStatus("", "", "pkg1")).toEqual([]);
  });
});

describe("getChanges", () => {
  const settings = { compareBase: "HEAD" as const, wipPrefix: "wip:", port: 9527, browseRoot: "~" };

  test("returns tracked + untracked changes", async () => {
    const changes = await getChanges("/repo", "pkg1", settings, mockClient());
    expect(changes.length).toBe(3); // 2 tracked + 1 untracked
    expect(changes[0].changeType).toBe("M");
    expect(changes[1].changeType).toBe("A");
    expect(changes[2]).toEqual({ packageId: "pkg1", filePath: "untracked.txt", changeType: "A", diff: "+new file content" });
  });

  test("uses stable-head when configured", async () => {
    const stableSettings = { ...settings, compareBase: "stable-head" as const };
    let refUsed = "";
    const client = mockClient({
      diffNameStatus: async (_path, ref) => { refUsed = ref; return ""; },
      diff: async () => "",
      lsUntracked: async () => [],
    });
    await getChanges("/repo", "pkg1", stableSettings, client);
    expect(refUsed).toBe("def456"); // second commit (first non-wip)
  });

  test("returns empty when all commands fail", async () => {
    const client = mockClient({
      log: async () => { throw new Error("fail"); },
      diffNameStatus: async () => { throw new Error("fail"); },
      lsUntracked: async () => { throw new Error("fail"); },
    });
    const changes = await getChanges("/bad", "pkg1", { ...settings, compareBase: "stable-head" }, client);
    expect(changes).toEqual([]);
  });

  test("handles untracked diff failure gracefully", async () => {
    const client = mockClient({
      diffNameStatus: async () => "",
      diff: async () => "",
      lsUntracked: async () => ["file.txt"],
      diffUntracked: async () => { throw new Error("fail"); },
    });
    const changes = await getChanges("/repo", "pkg1", settings, client);
    expect(changes).toEqual([]);
  });
});

describe("getGitInfo", () => {
  test("returns branch and parsed commits", async () => {
    const info = await getGitInfo("/repo", "pkg1", 5, mockClient());
    expect(info.packageId).toBe("pkg1");
    expect(info.branch).toBe("main");
    expect(info.commits).toEqual([
      { hash: "abc1234", message: "feat: something" },
      { hash: "def5678", message: "fix: bug" },
    ]);
  });

  test("handles errors gracefully", async () => {
    const client = mockClient({
      branch: async () => { throw new Error("fail"); },
      recentCommits: async () => { throw new Error("fail"); },
    });
    const info = await getGitInfo("/bad", "pkg1", 5, client);
    expect(info.branch).toBe("unknown");
    expect(info.commits).toEqual([]);
  });
});
