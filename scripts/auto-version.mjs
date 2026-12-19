import fs from "node:fs";
import { nativeMessage } from "./commit-message.mjs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { runPrepareRelease } from "./prepare-release.mjs";
import { compareSemver, parseChangelog, runSyncVersion } from "./sync-version.mjs";

const rootDir = process.cwd();
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
const relative = file => path.relative(rootDir, file).split(path.sep).join("/");

function install(optional) {
  if (!fs.existsSync(".git")) {
    if (!optional) throw new Error("Jalankan di root repositori Git.");
    console.log("Belum ada Git. Jalankan npm run hooks:install setelah git init.");
    return;
  }
  const configured = spawnSync("git", ["config", "--get", "core.hooksPath"], { encoding: "utf8" });
  if (configured.status !== 1 && configured.stdout?.trim() !== ".githooks") {
    throw new Error("core.hooksPath sudah dikonfigurasi. Integrasikan hook secara manual.");
  }
  const hooks = git("rev-parse", "--git-common-dir");
  const existing = path.join(hooks, "hooks");
  if (configured.status === 1 && fs.existsSync(existing) &&
      fs.readdirSync(existing).some(name => !name.endsWith(".sample"))) {
    throw new Error("Ada hook Git lokal. Integrasikan manual agar hook lama tetap aktif.");
  }
  fs.chmodSync(".githooks/pre-commit", 0o755);
  git("config", "--local", "core.hooksPath", ".githooks");
  console.log("Auto-version aktif di repositori ini.");
}

function check(result) {
  if (result.exitCode) throw new Error(result.errors.join("\n"));
  return result;
}

function loadVersionSyncConfig() {
  if (!fs.existsSync("kit.config.json")) return {};
  try {
    return JSON.parse(fs.readFileSync("kit.config.json", "utf8")).versionSync ?? {};
  } catch {
    return {};
  }
}

function isIgnoredManifest(relPath, versionConfig) {
  const ignoredDirs = new Set(versionConfig.ignoredDirectories ?? []);
  const ignoredPaths = versionConfig.ignoredPaths ?? [];
  const parts = relPath.split("/");
  if (parts.slice(0, -1).some(part => ignoredDirs.has(part))) return true;
  return ignoredPaths.some(entry => {
    const clean = entry.replace(/^\.?\//, "").replace(/\/+$/, "");
    return relPath === clean || relPath.startsWith(clean + "/");
  });
}

function bump() {
  if (process.env.SKIP_AUTO_RELEASE === "1") {
    console.log("[auto-version] Dilewati karena SKIP_AUTO_RELEASE=1.");
    return;
  }
  if (!git("diff", "--cached", "--name-only", "-z")) return;
  const message = process.env.PROJECTKIT_COMMIT_MESSAGE || nativeMessage();
  const requested = process.env.AUTO_RELEASE_TYPE;
  if (requested && !["major", "minor", "patch"].includes(requested)) {
    throw new Error("AUTO_RELEASE_TYPE harus major, minor atau patch.");
  }
  const subject = message.split(/\r?\n/)[0];
  const breaking = /^\w+(?:\([^)]+\))?!:/.test(subject) || /^BREAKING[ -]CHANGE:/m.test(message);
  const feature = /^feat(?:\([^)]+\))?:/i.test(subject);
  const versionConfig = loadVersionSyncConfig();
  if (!requested) {
    if (/^(?:Merge |Revert |fixup! |squash! |chore\(release\):|release:)/i.test(subject)) {
      console.log("[auto-version] Dilewati untuk commit non-rilis.");
      return;
    }
    const skipTypes = Array.isArray(versionConfig.skipCommitTypes)
      ? versionConfig.skipCommitTypes.map(t => String(t).toLowerCase())
      : [];
    const typeMatch = subject.match(/^([a-z]+)(?:\([^)]+\))?:/i);
    if (!breaking && typeMatch && skipTypes.includes(typeMatch[1].toLowerCase())) {
      console.log("[auto-version] Dilewati untuk tipe commit: " + typeMatch[1].toLowerCase());
      return;
    }
  }
  const target = requested || (breaking ? "major" : feature ? "minor" : "patch");
  if (!message && !requested) console.warn("[auto-version] Pesan belum tersedia. Gunakan patch.");
  const section = feature ? "Added" : /^fix(?:\([^)]+\))?:/i.test(subject) ? "Fixed" : "Changed";

  if (path.basename(process.env.GIT_INDEX_FILE ?? "").startsWith("next-index-")) {
    throw new Error("Gunakan git add lalu git commit tanpa argumen path.");
  }
  const { changelog } = check(runSyncVersion({ rootDir, mode: "check" }));
  if (!changelog) throw new Error("Sinkronisasi versi tidak aktif.");
  const config = "kit.config.json";
  const unstaged = new Set(git("diff", "--name-only", "--no-renames", "-z").split("\0").filter(Boolean));
  const tracked = new Set(git("ls-files", "-z").split("\0").filter(Boolean));
  function guard(file) {
    if (!tracked.has(file) || unstaged.has(file)) {
      throw new Error("Periksa dan stage perubahan terlebih dahulu: " + file);
    }
  }
  guard(changelog.name);
  if (tracked.has(config) || fs.existsSync(config)) guard(config);
  for (const file of unstaged) {
    if (/(^|\/)package(-lock)?\.json$/.test(file) && !isIgnoredManifest(file, versionConfig)) {
      guard(file);
    }
  }

  const previous = spawnSync("git", ["show", "HEAD:" + changelog.name], { encoding: "utf8" });
  if (previous.status === 0) {
    const last = parseChangelog(previous.stdout).canonicalVersion;
    if (last) {
      const order = compareSemver(changelog.canonicalVersion, last);
      if (order < 0) throw new Error("Versi lebih rendah dari HEAD.");
      if (order > 0) {
        console.log("Versi sudah disiapkan: " + changelog.canonicalVersion);
        return;
      }
    }
  }

  const note = subject || "Pembaruan proyek (" + target + ").";
  const dryRun = process.env.AUTO_RELEASE_DRY_RUN === "1";
  const result = check(runPrepareRelease({
    rootDir, target, dryRun,
    commitNote: "### " + section + "\n\n- " + note.replaceAll("<", "&lt;").replaceAll(">", "&gt;"),
    beforeWrite: dryRun ? undefined : changes => {
      for (const change of changes) guard(relative(change.path));
    },
    afterWrite: dryRun ? undefined : changes => {
      check(runSyncVersion({ rootDir, mode: "check" }));
      const files = changes.map(change => relative(change.path));
      git("--literal-pathspecs", "add", "--", ...files);
    },
  }));
  console.log((dryRun ? "[auto-version --dry-run] " : "") + result.logs.join("\n"));
}

try {
  const arg = process.argv[2];
  if (arg === "--install" || arg === "--setup") install(arg === "--setup");
  else if (arg === "--commit") {
    const message = process.argv.slice(3).join(" ").trim();
    if (!message) throw new Error("Sertakan pesan commit.");
    install(false);
    const result = spawnSync("git", ["commit", "-m", message], {
      stdio: "inherit", env: { ...process.env, PROJECTKIT_COMMIT_MESSAGE: message },
    });
    process.exitCode = result.status ?? 1;
  } else if (arg === "--hook") bump();
  else throw new Error("Gunakan --install, --setup, --hook atau --commit.");
} catch (error) {
  console.error("[auto-version] " + error.message);
  process.exitCode = 1;
}
