import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "fs";
import { join } from "path";
import { tmpdir } from "os";
import { FileStore } from "../file-store";

let tempDir: string;
let configPath: string;

beforeEach(() => {
  tempDir = mkdtempSync(join(tmpdir(), "chayi-cfg-"));
  configPath = join(tempDir, "config.json");
});

afterEach(() => {
  rmSync(tempDir, { recursive: true });
});

describe("FileStore", () => {
  test("load returns default when file missing", () => {
    const store = new FileStore(configPath);
    const config = store.load();
    expect(config.settings.port).toBe(9527);
    expect(config.projects).toEqual([]);
  });

  test("load returns default for corrupted JSON", () => {
    writeFileSync(configPath, "{broken json!!!");
    const store = new FileStore(configPath);
    const config = store.load();
    expect(config.settings.port).toBe(9527);
    expect(config.projects).toEqual([]);
  });

  test("load reads valid config", () => {
    writeFileSync(configPath, JSON.stringify({ settings: { compareBase: "stable-head", wipPrefix: "wip:", port: 1234 }, projects: [{ id: "1", name: "P", packages: [] }] }));
    const store = new FileStore(configPath);
    const config = store.load();
    expect(config.settings.port).toBe(1234);
    expect(config.projects.length).toBe(1);
  });

  test("save creates dir and writes JSON", () => {
    const nested = join(tempDir, "sub", "deep", "config.json");
    const store = new FileStore(nested);
    store.save({ settings: { compareBase: "HEAD", wipPrefix: "wip:", port: 9527, browseRoot: "~" }, projects: [] });
    const loaded = new FileStore(nested).load();
    expect(loaded.settings.compareBase).toBe("HEAD");
  });
});
