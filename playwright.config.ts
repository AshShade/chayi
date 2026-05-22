import { defineConfig } from "@playwright/test";
import { join } from "path";
import { tmpdir } from "os";

const e2eConfig = join(tmpdir(), "chayi-e2e-config.json");

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: "http://localhost:9627",
    headless: true,
  },
  webServer: [
    {
      command: `CHAYI_CONFIG_PATH=${e2eConfig} bun server/src/index.ts`,
      port: 9628,
      env: { CHAYI_CONFIG_PATH: e2eConfig, PORT: "9628" },
    },
    {
      command: "cd client && bunx vite --config vite.config.e2e.ts --port 9627",
      port: 9627,
    },
  ],
});
