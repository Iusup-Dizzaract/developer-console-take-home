import { defineConfig, devices } from "@playwright/test";

// The same specs run against both brands. The mock API keeps its data in
// memory, so the specs run in one worker and reset the data before each test.
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "polarfox", use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:5173" } },
    { name: "brickyard", use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:5174" } },
  ],
  webServer: [
    { command: "npm run api", url: "http://localhost:4000/api/v1/session", reuseExistingServer: !process.env.CI },
    { command: "npm run dev:polarfox", url: "http://localhost:5173", reuseExistingServer: !process.env.CI },
    { command: "npm run dev:brickyard", url: "http://localhost:5174", reuseExistingServer: !process.env.CI },
  ],
});
