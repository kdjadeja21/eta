#!/usr/bin/env node
/**
 * Writes lib/version.json with the committed release version and a UTC build timestamp.
 * The npm prebuild hook runs this for every Next.js build.
 */

const fs = require("fs");
const path = require("path");
const { numericVersion } = require("./release-version");

const pkg = require("../package.json");

if (!numericVersion.test(pkg.version)) {
  throw new Error("The release version must be numeric MAJOR.MINOR.PATCH.");
}

const versionData = {
  version: pkg.version,
  lastUpdated: new Date().toISOString(),
  timezone: "UTC",
};

const outPath = path.join(__dirname, "..", "lib", "version.json");
fs.writeFileSync(outPath, JSON.stringify(versionData, null, 2) + "\n");

console.log(
  `[update-version] version=${versionData.version} lastUpdated=${versionData.lastUpdated}`
);
