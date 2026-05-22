import type { Config } from "./config";

export interface ConfigStore {
  load(): Config;
  save(config: Config): void;
}
