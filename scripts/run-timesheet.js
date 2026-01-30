const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");
const { loadEnv } = require("./env");

loadEnv();

function run(command, args) {
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    process.exit(result.status);
  }
}

const storageStatePath = path.resolve(
  process.cwd(),
  process.env.PLAYWRIGHT_STORAGE_STATE || "storageState.json"
);

if (!fs.existsSync(storageStatePath)) {
  run("npx", ["playwright", "test", "tests/bamboohr-login.spec.js"]);
}

run("npx", ["playwright", "test", "tests/bamboohr-time-entry.spec.js"]);
