const assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("node:child_process");
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { test } = require("node:test");
const { nextVersion, numericVersion } = require("./release-version");

test("bumps patch without changing major or minor", () => {
  assert.equal(nextVersion("1.0.0", "patch"), "1.0.1");
  assert.equal(nextVersion("1.4.9", "patch"), "1.4.10");
});

test("bumps minor and resets patch", () => {
  assert.equal(nextVersion("1.0.1", "minor"), "1.1.0");
});

test("bumps major and resets minor and patch when explicitly requested", () => {
  assert.equal(nextVersion("1.4.9", "major"), "2.0.0");
});

test("rejects nonnumeric versions and unknown bump types", () => {
  for (const version of ["1.0.0-pr.42", "1.0.0+abc1234", "01.0.0", "1.0"]) {
    assert.equal(numericVersion.test(version), false);
    assert.throws(() => nextVersion(version, "patch"), /Invalid base version/);
  }
  assert.throws(() => nextVersion("1.0.0", "release"), /Unknown bump/);
});

test("prepares a consistent version and rejects it if main has since advanced", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "eta-version-"));
  t.after(() => rmSync(cwd, { force: true, recursive: true }));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  const write = (file, data) => writeFileSync(join(cwd, file), JSON.stringify(data));
  const read = (file) => JSON.parse(readFileSync(join(cwd, file), "utf8"));
  const run = (script, args = []) => spawnSync(process.execPath, [`scripts/${script}.js`, ...args], {
    cwd,
    encoding: "utf8",
  });
  const setMain = (version) => {
    const pkg = read("package.json");
    write("package.json", { ...pkg, version });
    git("add", "package.json");
    git("update-ref", "refs/remotes/origin/main", git("write-tree"));
    write("package.json", pkg);
  };
  const release = (...args) => run("release-version", args);
  const expectSuccess = ({ status, stderr }) => assert.equal(status, 0, stderr);

  git("init", "--quiet");
  mkdirSync(join(cwd, "scripts"));
  mkdirSync(join(cwd, "lib"));
  for (const script of ["release-version.js", "update-version.js"]) {
    copyFileSync(join(__dirname, script), join(cwd, "scripts", script));
  }
  write("package.json", { version: "1.0.0" });
  write("package-lock.json", { version: "1.0.0", packages: { "": { version: "1.0.0" } } });
  write("lib/version.json", { version: "1.0.0" });

  setMain("0.1.0");
  expectSuccess(release("check"));
  setMain("1.0.0");
  expectSuccess(release("prepare"));
  expectSuccess(release("check"));
  assert.equal(read("package.json").version, "1.0.1");

  setMain("1.0.1");
  const stale = release("check");
  assert.equal(stale.status, 1);
  assert.match(stale.stderr, /Expected 1\.0\.2/);

  expectSuccess(release("prepare", "minor"));
  expectSuccess(release("check", "minor"));
  expectSuccess(run("update-version"));
  const first = read("lib/version.json");
  expectSuccess(run("update-version"));
  const second = read("lib/version.json");
  assert.equal(first.version, "1.1.0");
  assert.equal(second.version, first.version);
  assert.ok(Date.parse(second.lastUpdated) > Date.parse(first.lastUpdated));
  assert.deepEqual(Object.keys(second), ["version", "lastUpdated", "timezone"]);
});
