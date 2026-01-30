const fs = require("fs");
const path = require("path");
const { devices } = require("@playwright/test");
const { loadEnv } = require("./scripts/env");

loadEnv();

const headless =
  process.env.HEADLESS === undefined
    ? false
    : process.env.HEADLESS.toLowerCase() !== "false";

const storageStatePath = path.resolve(
  process.cwd(),
  process.env.PLAYWRIGHT_STORAGE_STATE || "storageState.json"
);

const storageState = fs.existsSync(storageStatePath)
  ? storageStatePath
  : undefined;

module.exports = {
  testDir: "tests",
  timeout: 60_000,
  retries: 0,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.BAMBOOHR_BASE_URL || "https://algolia.bamboohr.com",
    headless,
    storageState,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "off",
  },
};
