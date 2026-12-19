import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { runInitProject } from "../init-project.mjs";
import { profiles, planStack } from "../profiles.mjs";

function fixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kit-work-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = name => path.join(dir, name);
  const read = name => fs.readFileSync(file(name), "utf8");
  const write = (name, content) => fs.writeFileSync(file(name), content);
  const run = (script, ...args) => spawnSync(process.execPath, [file("scripts/" + script + ".mjs"), ...args], {
    cwd: dir, encoding: "utf8", env: { ...process.env, KIT_TEST_REQUIRED: "" },
  });
  for (const name of ["scripts", "docs/TESTING.md", "docs/STACK-PROFILES.md"]) {
    fs.cpSync(path.resolve(import.meta.dirname, "../..", name), file(name), { recursive: true });
  }
  write("package.json", '{"scripts":{}}');
  write("kit.config.json", '{"environment":{".env":["KIT_TEST_REQUIRED"]}}');
  write("AGENTS.md", "Keep\n<!-- onboarding:start -->Ask<!-- onboarding:end -->");
  return { dir, file, read, write, run };
}

test("profiles require approval, support preview, and preserve existing work", t => {
  const { dir, read, write, file } = fixture(t);
  const opts = { rootDir: dir, name: "Demo", description: "Demo app", stack: "react,cloudflare" };
  for (const stack of Object.keys(profiles)) {
    assert.ok(planStack(dir, stack, "Demo").files.has("docs/TECH-STACK.md"));
  }
  assert.equal(runInitProject(opts).exitCode, 2);
  assert.equal(runInitProject({ ...opts, stack: "../bad", confirmPlan: true }).exitCode, 2);
  assert.equal(runInitProject({ ...opts, dryRun: true }).exitCode, 0);
  assert.match(read("AGENTS.md"), /Ask/);
  assert.ok(!fs.existsSync(file("worker")));
  write(".dev.vars.example", "EXISTING=\n");
  const init = () => runInitProject({ ...opts, confirmPlan: true });
  assert.equal(init().exitCode, 0);
  assert.match(read("AGENTS.md"), /^Keep/);
  assert.match(read("docs/TECH-STACK.md"), /react, cloudflare/);
  assert.ok(!fs.existsSync(file("techstack")));
  assert.doesNotMatch(read("AGENTS.md"), /Ask/);
  assert.equal(read(".dev.vars.example"), "EXISTING=\n");
  assert.ok(fs.existsSync(file("worker/.gitkeep")));
  assert.ok(fs.existsSync(file("src/components/.gitkeep")));
  assert.equal(init().exitCode, 2);
});

test("setup preserves local values, check validates templates and references", t => {
  const { write, read, run, file } = fixture(t);
  fs.unlinkSync(file("docs/TESTING.md"));
  fs.unlinkSync(file("docs/STACK-PROFILES.md"));
  write(".env.example", "KIT_TEST_REQUIRED=\n");
  write("package.json", '{"scripts":{"version:print":"node scripts/sync-version.mjs --print"}}');
  write("README.md", "`npm run --silent version:print`");
  assert.equal(run("workspace", "check").status, 0);
  assert.equal(run("workspace", "setup").status, 1);
  assert.equal(read(".env"), read(".env.example"));
  write(".env", "KIT_TEST_REQUIRED=local\n");
  assert.equal(run("workspace", "setup").status, 1);
  assert.equal(read(".env"), "KIT_TEST_REQUIRED=local\n");
  write("kit.config.json", '{"environment":{".env":["KIT_LOCAL_VALUE"]}}');
  write(".env.example", "KIT_LOCAL_VALUE=\n");
  write(".env", "KIT_LOCAL_VALUE=local\n");
  assert.equal(run("workspace", "env").status, 0);
  write(".env.example", "");
  write("README.md", "[Broken](absent.md) and `npm run absent`");
  const result = run("workspace", "check");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /absent\.md/);
  assert.match(result.stderr, /skrip tidak tersedia/);
  assert.match(result.stderr, /KIT_LOCAL_VALUE/);
  assert.doesNotMatch(result.stderr, /=local/);
});

test("retain canonical version, reject drift and missing required manifests", t => {
  const { dir, write, read, run } = fixture(t);
  write("CHANGELOG.md", "# Changelog\n\n## [Unreleased]\n\n## [1.2.3] - 2026-01-01\n");
  const options = { rootDir: dir, resetChangelog: false, name: "Demo" };
  const before = read("package.json");
  assert.equal(runInitProject({ ...options, version: "0.1.0" }).exitCode, 2);
  assert.equal(read("package.json"), before);
  assert.equal(runInitProject(options).exitCode, 0);
  assert.equal(JSON.parse(read("package.json")).version, "1.2.3");
  const print = () => run("sync-version", "--print");
  assert.equal(print().stdout.trim(), "1.2.3");
  write("kit.config.json", JSON.stringify({
    versionSync: { requiredManifests: ["package.json", "web/package.json"] },
  }));
  assert.equal(print().status, 1);
  assert.equal(run("sync-version", "--write").status, 1);
  fs.mkdirSync(path.join(dir, "web"));
  write("web/package.json", "{}");
  assert.equal(print().status, 1);
  write("web/package.json", '{"version":"1.2.2"}');
  assert.equal(print().status, 1);
  assert.equal(run("sync-version", "--write").status, 0);
  assert.equal(print().stdout.trim(), "1.2.3");
});

test("profile replaces only the decision block and protects subsequent edits", t => {
  const { dir, write, read } = fixture(t);
  const file = "docs/TECH-STACK.md";
  write(file, "# Tech\n<!-- projectkit:stack -->pending<!-- /projectkit:stack -->\nNotes");
  const options = { rootDir: dir, name: "Demo", stack: "node", tech: "Node.js", description: "API", confirmPlan: true };
  assert.equal(runInitProject(options).exitCode, 0);
  const saved = read(file);
  assert.match(saved, /^# Tech\nAPI[\s\S]*Node\.js[\s\S]*Notes$/);
  assert.equal(runInitProject(options).exitCode, 2);
  assert.equal(read(file), saved);
});

test("preview and apply kit updates, refuse the entire batch on conflict", t => {
  const target = fixture(t);
  const source = fixture(t);
  const opts = { rootDir: target.dir, name: "Demo", description: "Demo", stack: "node", confirmPlan: true };
  assert.equal(runInitProject(opts).exitCode, 0);
  const doc = "docs/TESTING.md";
  source.write(doc, "New");
  const update = (...args) => target.run("update-kit", source.dir, ...args);
  assert.equal(update().status, 0);
  assert.notEqual(target.read(doc), "New");
  assert.equal(update("--apply").status, 0);
  assert.equal(target.read(doc), "New");
  assert.equal(update().status, 0);
  target.write(doc, "Custom");
  source.write("docs/STACK-PROFILES.md", "Changed");
  assert.equal(update("--apply").status, 1);
  assert.equal(target.read(doc), "Custom");
  assert.notEqual(target.read("docs/STACK-PROFILES.md"), "Changed");
});

test("workspace supports new profiles, missing scripts, ~~~ fences, custom env paths, and new upstream kit files", t => {
  const target = fixture(t);
  const source = fixture(t);
  for (const name of ["go", "python", "desktop"]) {
    assert.ok(Object.hasOwn(profiles, name));
    assert.ok(planStack(target.dir, name, "Demo").folders.length > 0);
  }
  const opts = { rootDir: target.dir, name: "Demo", description: "Demo", stack: "go", confirmPlan: true };
  assert.equal(runInitProject(opts).exitCode, 0);

  // update-kit safely adds a newly introduced upstream managed file
  fs.mkdirSync(path.join(source.dir, "docs"), { recursive: true });
  source.write("docs/VERSIONING.md", "# Versioning\n");
  const update = target.run("update-kit", source.dir, "--apply");
  assert.equal(update.status, 0, update.stderr);
  assert.equal(target.read("docs/VERSIONING.md"), "# Versioning\n");

  // package.json without scripts, ~~~ fenced link, custom nested env path
  target.write("docs/TESTING.md", "# Testing\n");
  fs.unlinkSync(target.file("docs/STACK-PROFILES.md"));
  target.write("package.json", '{"name":"demo","version":"0.1.0"}');
  target.write("README.md", "~~~md\n[Ignored](nope.md)\n~~~\n");
  fs.mkdirSync(path.join(target.dir, "apps/api"), { recursive: true });
  target.write("apps/api/.env.example", "API_KEY=\n");
  target.write("kit.config.json", JSON.stringify({ environment: { "apps/api/.env": ["API_KEY"] } }));
  const checkRes = target.run("workspace", "check");
  assert.equal(checkRes.status, 0, checkRes.stderr);
});
