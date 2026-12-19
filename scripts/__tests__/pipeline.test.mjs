import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { delivery, validateDelivery } from "../delivery.mjs";
import { releasePlan, deployPlan, rollout, verifyAsset } from "../pipeline.mjs";
import { runInitProject } from "../init-project.mjs";

const options = { release: "publish", platforms: "linux,windows,macos", provider: "monorepo",
  deploy: "auto", environment: "staging", rollback: "auto" };
const config = delivery(options);
const main = { GITHUB_REF: "refs/heads/main", GITHUB_EVENT_NAME: "push" };

test("release policy handles build only, duplicate tags, draft and approval gates", () => {
  const plan = (cfg, event = main, tagged = false) => releasePlan(cfg, event, "1.2.3", tagged);
  assert.equal(plan(delivery()).build, false);
  assert.equal(plan(config, main, true).build, false);
  assert.equal(plan(config).deploy, true);
  assert.equal(JSON.parse(plan(config).matrix).length, 3);
  assert.equal(plan(delivery({ ...options, release: "draft" })).deploy, false);
  assert.equal(plan(delivery({ ...options, deploy: "manual" })).deploy, false);
  const manual = { ...main, GITHUB_EVENT_NAME: "workflow_dispatch", MODE: "build" };
  assert.equal(plan(delivery(), manual).build, true);
  assert.equal(plan(config, manual).publish, false);
  assert.throws(() => plan(delivery(), { ...manual, MODE: "publish" }));
  assert.equal(plan(config, { ...main, GITHUB_REF: "refs/tags/v1.2.3" }, true).publish, true);
  assert.throws(() => plan(config, { ...main, GITHUB_REF: "refs/tags/v1.2.4" }));
  assert.throws(() => plan(config, { ...main, GITHUB_REF: "refs/heads/other" }));
  assert.throws(() => delivery({ ...options, platforms: "self-hosted" }));
  assert.throws(() => validateDelivery({ ...config, deploy: { ...config.deploy, enabled: "true" } }));
  assert.throws(() => deployPlan(config, "v1.2.3\nunsafe", false, false));
  assert.throws(() => deployPlan(delivery({ ...options, deploy: "manual" }), "v1.2.3", false, true));
  assert.throws(() => deployPlan(delivery(), "v1.2.3", false, false));
});

test("monorepo checks scripts before deploy and reverses recovery order after health failure", () => {
  const log = [];
  const scripts = Object.fromEntries(["deploy:api", "deploy:web", "health", "rollback:web", "rollback:api"].map(k => [k, "ok"]));
  assert.throws(() => rollout(config, "deploy", { ...scripts, health: "" }, step => log.push(step)));
  assert.equal(log.length, 0);
  assert.throws(() => rollout(config, "deploy", scripts, step => {
    log.push(step);
    if (step === "health") throw new Error("unhealthy");
  }));
  rollout(config, "rollback", scripts, step => log.push(step));
  assert.deepEqual(log, ["deploy:api", "deploy:web", "health", "rollback:web", "rollback:api", "health"]);
});

test("initialize and package a Git copy, run local deployment and reject tampering", t => {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-cd-"));
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const file = name => path.join(rootDir, name);
  const write = (name, text) => fs.writeFileSync(file(name), text);
  const read = name => fs.readFileSync(file(name), "utf8");
  const env = { ...process.env, TAG: "v0.1.0", PLATFORM: "linux", DIR: ".kit-release" };
  for (const name of Object.keys(env)) if (/^GIT_|^GITHUB_OUTPUT$/.test(name)) delete env[name];
  env.GIT_CONFIG_GLOBAL = file("unused-config");
  env.GIT_CONFIG_NOSYSTEM = "1";
  const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: rootDir, env, stdio: "pipe" });
  const pipeline = mode => run(process.execPath, "scripts/pipeline.mjs", mode);
  fs.cpSync(path.resolve(import.meta.dirname, ".."), file("scripts"), { recursive: true });
  fs.mkdirSync(file("docs"));
  write("docs/DEPLOYMENT.md", "<!-- delivery:start -->starter<!-- delivery:end -->");
  write("kit.config.json", "{}");
  write("package.json", JSON.stringify({ scripts: Object.fromEntries(
    ["build", "deploy:api", "deploy:web", "health", "rollback:api", "rollback:web"].map(s => [s, "node local.cjs"])) }));
  write("local.cjs", "require('fs').appendFileSync('events', process.env.npm_lifecycle_event + '\\n')");
  const opts = { ...options, name: "Demo", rootDir, description: "Local", stack: "monorepo", confirmPlan: true };
  assert.equal(runInitProject({ ...opts, provider: "none" }).exitCode, 2);
  assert.equal(runInitProject({ ...opts, dryRun: true }).exitCode, 0);
  assert.equal(read("kit.config.json"), "{}");
  assert.equal(runInitProject(opts).exitCode, 0);
  assert.match(read("docs/DEPLOYMENT.md"), /monorepo/);
  assert.deepEqual(JSON.parse(read("kit.config.json")).deploy, config.deploy);
  run("git", "init", "-q");
  run("git", "add", ".");
  run("git", "-c", "user.name=Test", "-c", "user.email=test@example.test", "commit", "-qm", "initial");
  fs.mkdirSync(file("dist"));
  write("dist/index.html", "demo");
  pipeline("bundle");
  const asset = ".kit-release/project-v0.1.0-linux.tar.gz";
  write(".kit-release/SHA256SUMS", read(asset + ".sha256"));
  assert.match(read(".kit-release/notes.md"), /Inisialisasi/);
  env.ACTION = "deploy";
  assert.match(pipeline("target").toString(), /environment=staging/);
  pipeline("deploy");
  pipeline("rollback");
  assert.equal(read("events").trim().split(/\r?\n/).join(","), "deploy:api,deploy:web,health,rollback:web,rollback:api,health");
  write(asset, "corrupt");
  assert.throws(() => verifyAsset(file(".kit-release"), "v0.1.0"), /checksum/);
  // Re-running bundle must be idempotent (no EEXIST on .kit-release)
  pipeline("bundle");
  // verifyAsset rejects manifest.built !== true
  const manifestPath = file(".kit-release/release.json");
  const manifest = JSON.parse(read(".kit-release/release.json"));
  fs.writeFileSync(manifestPath, JSON.stringify({ ...manifest, built: false }));
  assert.throws(() => verifyAsset(file(".kit-release"), "v0.1.0"));
  // bundle rejects sensitive .env inside dist/
  write("dist/.env", "SECRET=1\n");
  assert.throws(() => pipeline("bundle"));
  fs.unlinkSync(file("dist/.env"));
  env.BUMP = "minor";
  pipeline("bump");
  assert.equal(JSON.parse(read("package.json")).version, "0.2.0");
});
