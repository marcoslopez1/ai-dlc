import { defineConfig, devices } from "@playwright/test"

const port = 5199

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 15_000,
  use: { ...devices["Desktop Chrome"], baseURL: `http://localhost:${port}`, actionTimeout: 3_000 },
  webServer: {
    command: `npx vite build && npx vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
})
