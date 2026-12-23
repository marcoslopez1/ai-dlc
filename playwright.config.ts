import { defineConfig, devices } from "@playwright/test"

// The same path as on GitHub Pages, so a build that only works at the root fails here.
const path = "/ai-dlc/"
const port = 5199
const url = `http://localhost:${port}${path}`

/** Set to test the published app. Without it, the tests build the app and start it themselves. */
const liveUrl = process.env.LIVE_URL

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // Half the cores is the default, and takes twice as long.
  workers: "100%",
  timeout: 15_000,
  use: { ...devices["Desktop Chrome"], baseURL: liveUrl ?? url, actionTimeout: 3_000 },
  webServer: liveUrl
    ? undefined
    : {
        command: `npx vite build && npx vite preview --port ${port} --strictPort --base ${path}`,
        url,
        reuseExistingServer: false,
      },
})
