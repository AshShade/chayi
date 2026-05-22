import { describe, test, expect, afterEach } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { startWatching, stopWatching, addClient, removeClient, broadcast } from "../watcher";
import type { Config } from "../config";

afterEach(() => stopWatching());

describe("watcher", () => {
  test("startWatching with empty projects does not crash", () => {
    const config: Config = { settings: { compareBase: "HEAD", wipPrefix: "wip:", port: 9527, browseRoot: "~" }, projects: [] };
    expect(() => startWatching(config)).not.toThrow();
  });

  test("startWatching filters nonexistent paths", () => {
    const config: Config = {
      settings: { compareBase: "HEAD", wipPrefix: "wip:", port: 9527, browseRoot: "~" },
      projects: [{ id: "1", name: "test", packages: [{ id: "p1", name: "bad", path: "/nonexistent" }] }],
    };
    expect(() => startWatching(config)).not.toThrow();
  });

  test("stopWatching is idempotent", () => {
    expect(() => stopWatching()).not.toThrow();
    expect(() => stopWatching()).not.toThrow();
  });

  test("broadcast sends to all clients", () => {
    const m1: string[] = [];
    const m2: string[] = [];
    addClient({ send: (m: string) => m1.push(m) } as any);
    addClient({ send: (m: string) => m2.push(m) } as any);
    broadcast({ type: "test" });
    expect(m1.length).toBe(1);
    expect(m2.length).toBe(1);
    expect(JSON.parse(m1[0]).type).toBe("test");
  });

  test("removeClient stops receiving broadcasts", () => {
    const msgs: string[] = [];
    const ws = { send: (m: string) => msgs.push(m) } as any;
    addClient(ws);
    removeClient(ws);
    broadcast({ type: "after" });
    expect(msgs.length).toBe(0);
  });

  test("handleChange triggers on file write with mock getChanges", async () => {
    const tempDir = mkdtempSync(join(tmpdir(), "chayi-watch-"));
    const received: any[] = [];
    const ws = { send: (m: string) => received.push(JSON.parse(m)) } as any;
    addClient(ws);

    const mockGetChanges = async () => [{ packageId: "p1", filePath: "x.ts", changeType: "M" as const, diff: "+x" }];

    const config: Config = {
      settings: { compareBase: "HEAD", wipPrefix: "wip:", port: 9527, browseRoot: "~" },
      projects: [{ id: "1", name: "t", packages: [{ id: "p1", name: "d", path: tempDir }] }],
    };

    startWatching(config, mockGetChanges);

    // Trigger file change
    await new Promise((r) => setTimeout(r, 100));
    writeFileSync(join(tempDir, "trigger.txt"), "change");
    await new Promise((r) => setTimeout(r, 500)); // wait for debounce

    expect(received.length).toBe(1);
    expect(received[0].type).toBe("changes");
    expect(received[0].data[0].filePath).toBe("x.ts");

    removeClient(ws);
    rmSync(tempDir, { recursive: true });
  });
});
