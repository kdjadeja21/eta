const { execFileSync } = require("node:child_process");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");

const root = join(__dirname, "..");
const numericVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function nextVersion(base, bump) {
  const parts = numericVersion.exec(base);
  if (!parts) throw new Error(`Invalid base version: ${base}`);

  const [major, minor, patch] = parts.slice(1).map(BigInt);
  if (bump === "major") return `${major + 1n}.0.0`;
  if (bump === "minor") return `${major}.${minor + 1n}.0`;
  if (bump === "patch") return `${major}.${minor}.${patch + 1n}`;
  throw new Error(`Unknown bump: ${bump}`);
}

function readJson(file) {
  return JSON.parse(readFileSync(join(root, file), "utf8"));
}

function writeJson(file, data) {
  writeFileSync(join(root, file), JSON.stringify(data, null, 2) + "\n");
}

function run([command, bump = "patch", ...rest]) {
  if (!["prepare", "check"].includes(command) || rest.length) {
    throw new Error("Usage: node scripts/release-version.js <prepare|check> [patch|minor|major]");
  }

  const { version: base } = JSON.parse(execFileSync(
    "git", ["show", "origin/main:package.json"], { cwd: root, encoding: "utf8" },
  ));
  const expected = nextVersion(base, bump);
  const pkg = readJson("package.json");
  const lock = readJson("package-lock.json");
  const fallback = readJson("lib/version.json");

  if (command === "prepare") {
    pkg.version = lock.version = lock.packages[""].version = fallback.version = expected;
    writeJson("package.json", pkg);
    writeJson("package-lock.json", lock);
    writeJson("lib/version.json", fallback);
    console.log(`Prepared ${expected} from ${base}.`);
    return;
  }

  // The PR that introduces this check also establishes the first stable release.
  const initialRelease = base === "0.1.0" && pkg.version === "1.0.0";
  const requiredVersion = initialRelease ? "1.0.0" : expected;
  if ([pkg.version, lock.version, lock.packages[""].version, fallback.version]
    .some((version) => version !== requiredVersion)) {
    throw new Error(
      `Expected ${requiredVersion} from main (${base}) in package.json, package-lock.json and lib/version.json. ` +
      `Run git fetch origin main, then npm run version:prepare -- ${bump}.`,
    );
  }
  console.log(`Version ${requiredVersion} is valid.`);
}

if (require.main === module) {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { nextVersion, numericVersion };
