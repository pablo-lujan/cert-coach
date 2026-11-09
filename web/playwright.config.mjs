import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  workers: 1,
  use: {
    channel: process.env.PLAYWRIGHT_CHANNEL || "chrome",
    headless: true,
  },
});
