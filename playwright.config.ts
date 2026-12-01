import { defineConfig, devices } from "@playwright/test";
import { getE2EPort } from "./scripts/e2e-port.mjs";

const e2ePort = getE2EPort();

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  reporter: "list",
  use: { baseURL: `http://127.0.0.1:${e2ePort}`, trace: "on-first-retry" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
