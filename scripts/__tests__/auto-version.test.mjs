import test from "node:test";
import { messageFromArgs, splitWindowsArgs } from "../commit-message.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

test("real Git commits include the bump, preserve unstaged work and respect manual releases", t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "projectkit-commit-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^(GIT_|AUTO_RELEASE_|PROJECTKIT_COMMIT_)/i.test(key)) delete env[key];
  }
  env.GIT_CONFIG_GLOBAL = path.join(cwd, "unused-config");
  env.GIT_CONFIG_NOSYSTEM = "1";
  const run = (bin, args, status = 0) => {
    const result = spawnSync(bin, args, { cwd, env, encoding: "utf8" });
    assert.equal(result.status, status, result.stderr || result.error?.message);
    return result.stdout.trim();
  };
  const git = (...args) => run("git", args);
  const node = (...args) => run(process.execPath, args);
  const file = name => path.join(cwd, name);
  const write = (name, data) => fs.writeFileSync(file(name), data);
  const version = "0.1.0";
  fs.mkdirSync(file("web"));
  for (const dir of ["scripts", ".githooks"]) {
    fs.cpSync(path.resolve(import.meta.dirname, "../..", dir), file(dir), { recursive: true });
  }
  write("CHANGELOG.md", "# Changelog\n\n## [Unreleased]\n\n## [0.1.0] - 2024-01-01\n");
  write("package.json", JSON.stringify({ version }));
  write("web/package.json", JSON.stringify({ version }));
  write("package-lock.json", JSON.stringify({ version, packages: { "": { version }, web: { version } } }));
  git("init", "-q");
  git("config", "user.name", "Kit Test");
  git("config", "user.email", "kit@example.test");
  git("config", "core.hooksPath", "other-hooks");
  run(process.execPath, ["scripts/auto-version.mjs", "--install"], 1);
  assert.equal(git("config", "core.hooksPath"), "other-hooks");
  git("config", "--unset", "core.hooksPath");
  node("scripts/auto-version.mjs", "--install");
  const checkHead = expected => {
    assert.equal(git("status", "--porcelain"), "");
    assert.ok(git("show", "HEAD:CHANGELOG.md").includes("## [" + expected + "]"));
    for (const manifest of ["package.json", "web/package.json", "package-lock.json"]) {
      assert.equal(JSON.parse(git("show", "HEAD:" + manifest)).version, expected);
    }
    assert.equal(JSON.parse(git("show", "HEAD:package-lock.json")).packages.web.version, expected);
  };
  git("add", ".");
  git("commit", "-qm", "chore: initial");
  checkHead("0.1.1");
  const stage = value => {
    write("README.md", value);
    git("add", "README.md");
  };
  stage("one");
  const native = ["linux", "win32"].includes(process.platform);
  if (native) git("commit", "-m", "feat(web): add dashboard");
  else node("scripts/auto-version.mjs", "--commit", "feat(web): add dashboard");
  checkHead("0.2.0");
  stage("two");
  if (native) git("commit", "-qm", "feat(api)!: change contract");
  else node("scripts/auto-version.mjs", "--commit", "feat(api)!: change contract");
  checkHead("1.0.0");
  stage("three");
  const original = fs.readFileSync(file("package.json"), "utf8");
  write("package.json", original + "  \n");
  run("git", ["commit", "-qm", "docs: blocked"], 1);
  assert.equal(fs.readFileSync(file("package.json"), "utf8"), original + "  \n");
  assert.equal(git("diff", "--cached", "--name-only"), "README.md");
  write("package.json", original);
  git("commit", "-qm", "docs: update");
  checkHead("1.0.1");
  const changelog = fs.readFileSync(file("CHANGELOG.md"), "utf8");
  write("CHANGELOG.md", changelog.replace("## [Unreleased]", "## [Unreleased]\n\n- Manual release"));
  node("scripts/prepare-release.mjs", "minor");
  git("add", ".");
  git("commit", "-qm", "chore(release): manual");
  checkHead("1.1.0");
  if (native) {
    stage("footer");
    git("commit", "-m", "refactor: simplify", "-m", "BREAKING CHANGE: changed API");
    checkHead("2.0.0");
    stage("option");
    git("commit", "--message=feat: add search");
    checkHead("2.1.0");
    assert.match(git("show", "HEAD:CHANGELOG.md"), /feat: add search/);
  }
  stage("wrapper");
  node("scripts/auto-version.mjs", "--commit", "fix: compatibility");
  checkHead(native ? "2.1.1" : "1.1.1");
});

test("native message parsing respects boundaries, quotes and message resets", () => {
  const args = splitWindowsArgs(String.raw`"C:\Program Files\Git\git.exe" commit -am "feat(ui): add \"dialog\"" -m "BREAKING CHANGE: renamed"`);
  assert.equal(messageFromArgs(args), 'feat(ui): add "dialog"\n\nBREAKING CHANGE: renamed');
  assert.equal(messageFromArgs(["commit", "-mfeat: first", "--no-message", "--message", "fix: last"]), "fix: last");
  assert.equal(messageFromArgs(["commit", "--", "-m", "feat: path"]), "");
  assert.equal(messageFromArgs(["commit"]), "");
  assert.equal(messageFromArgs(["log", "-m", "feat: ignored"]), "");
  assert.equal(messageFromArgs(["-C", "/work/commit", "commit", "-Sm", "feat: signed"]), "feat: signed");
  assert.equal(messageFromArgs(["commit", "-nm", "fix: no-verify"]), "fix: no-verify");
});

test("auto-version honors SKIP_AUTO_RELEASE, AUTO_RELEASE_DRY_RUN, and skipCommitTypes", t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "projectkit-skip-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^(GIT_|AUTO_RELEASE_|PROJECTKIT_COMMIT_|SKIP_AUTO_)/i.test(key)) delete env[key];
  }
  env.GIT_CONFIG_GLOBAL = path.join(cwd, "unused-config");
  env.GIT_CONFIG_NOSYSTEM = "1";
  const file = name => path.join(cwd, name);
  const write = (name, data) => fs.writeFileSync(file(name), data);
  for (const dir of ["scripts", ".githooks"]) {
    fs.cpSync(path.resolve(import.meta.dirname, "../..", dir), file(dir), { recursive: true });
  }
  write("CHANGELOG.md", "# Changelog\n\n## [Unreleased]\n\n## [0.1.0] - 2026-12-19\n");
  write("package.json", JSON.stringify({ version: "0.1.0" }));
  write("kit.config.json", JSON.stringify({ versionSync: { skipCommitTypes: ["docs", "chore"] } }));
  const run = (bin, args, extraEnv = {}) => {
    const result = spawnSync(bin, args, { cwd, env: { ...env, ...extraEnv }, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr || result.error?.message);
    return result.stdout.trim();
  };
  run("git", ["init", "-q"]);
  run("git", ["config", "user.name", "Kit Test"]);
  run("git", ["config", "user.email", "kit@example.test"]);
  run("git", ["add", "."]);
  run("git", ["commit", "-qm", "chore: initial"]);
  run(process.execPath, ["scripts/auto-version.mjs", "--install"]);

  write("README.md", "skip");
  run("git", ["add", "README.md"]);
  run(process.execPath, ["scripts/auto-version.mjs", "--hook"], {
    PROJECTKIT_COMMIT_MESSAGE: "feat: skipped",
    SKIP_AUTO_RELEASE: "1",
  });
  assert.equal(JSON.parse(fs.readFileSync(file("package.json"), "utf8")).version, "0.1.0");

  run(process.execPath, ["scripts/auto-version.mjs", "--hook"], {
    PROJECTKIT_COMMIT_MESSAGE: "docs: skip type",
  });
  assert.equal(JSON.parse(fs.readFileSync(file("package.json"), "utf8")).version, "0.1.0");

  const dryOut = run(process.execPath, ["scripts/auto-version.mjs", "--hook"], {
    PROJECTKIT_COMMIT_MESSAGE: "feat: dry",
    AUTO_RELEASE_DRY_RUN: "1",
  });
  assert.match(dryOut, /auto-version --dry-run/);
  assert.equal(JSON.parse(fs.readFileSync(file("package.json"), "utf8")).version, "0.1.0");
});
