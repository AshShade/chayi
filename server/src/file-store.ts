import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { homedir } from "os";
import type { Config } from "./config";
import type { ConfigStore } from "./store";

const DEFAULT_PATH = process.env.CHAYI_CONFIG_PATH || join(homedir(), ".config", "chayi", "config.json");
const DEFAULT_CONFIG: Config = { settings: { compareBase: "HEAD", wipPrefix: "wip:", port: 9527, browseRoot: "~" }, projects: [] };

export class FileStore implements ConfigStore {
  constructor(private path = DEFAULT_PATH) {}

  load(): Config {
    if (!existsSync(this.path)) return { ...DEFAULT_CONFIG, projects: [] };
    try { return JSON.parse(readFileSync(this.path, "utf-8")); }
    catch { return { ...DEFAULT_CONFIG, projects: [] }; }
  }

  save(config: Config): void {
    const dir = dirname(this.path);
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
    writeFileSync(this.path, JSON.stringify(config, null, 2));
  }
}
