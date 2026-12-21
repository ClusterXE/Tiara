import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.e2e.ts",
  timeout: 60000,
  use: {
    baseURL: "http://localhost:3000",
    viewport: { width: 1000, height: 660 },
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
  },
});
