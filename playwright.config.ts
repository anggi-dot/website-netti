import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3001;
const MOCK_BOS_PORT = 3100;

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 10_000,
  },
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-390",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: "desktop-1440",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: [
    {
      command: "node e2e/mock-bos-server.mjs",
      url: `http://127.0.0.1:${MOCK_BOS_PORT}/health`,
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        E2E_MOCK_BOS_PORT: String(MOCK_BOS_PORT),
      },
    },
    {
      command: "npm run start",
      url: `http://127.0.0.1:${APP_PORT}`,
      reuseExistingServer: false,
      timeout: 120_000,
      env: {
        NEXT_TELEMETRY_DISABLED: "1",
        NETTI_BOS_API_URL: `http://127.0.0.1:${MOCK_BOS_PORT}`,
        NETTI_BOS_API_KEY: "e2e-storefront-key",
        NETTI_BOS_HMAC_SECRET: "e2e-hmac-secret",
        WEBSITE_ADMIN_API_SECRET: "e2e-admin-secret",
        MIDTRANS_MODE: "sandbox",
      },
    },
  ],
});
