import type { Config } from "./config";
import type { ConfigStore } from "./store";

export class MemoryStore implements ConfigStore {
  constructor(private data: Config = { settings: { compareBase: "HEAD", wipPrefix: "wip:", port: 9527, browseRoot: "~" }, projects: [] }) {}
  load(): Config { return this.data; }
  save(config: Config): void { this.data = config; }
}
