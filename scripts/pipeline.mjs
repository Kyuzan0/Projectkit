import fs from "node:fs";
import { runPrepareRelease } from "./prepare-release.mjs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { runners, validateDelivery } from "./delivery.mjs";
import { isReleaseVersion, runSyncVersion } from "./sync-version.mjs";

const read = file => JSON.parse(fs.readFileSync(file, "utf8"));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const hash = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const output = values => {
  const text = Object.entries(values).map(([key, value]) => key + "=" + value).join("\n") + "\n";
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, text);
  else process.stdout.write(text);
};

function checked() {
  const result = runSyncVersion({ rootDir: process.cwd(), mode: "check" });
  if (result.exitCode || !result.changelog) throw new Error(result.errors.join("\n") || "Version sync tidak aktif.");
  return result.changelog;
}

export function releasePlan(config, env, current, tagged) {
  validateDelivery(config);
  const { release, deploy } = config;
  const tag = "v" + current;
  const manual = env.GITHUB_EVENT_NAME === "workflow_dispatch";
  const fromTag = env.GITHUB_REF?.startsWith("refs/tags/");
  if (fromTag && env.GITHUB_REF !== "refs/tags/" + tag) throw new Error("Tag dan versi berbeda.");
  if (!fromTag && env.GITHUB_REF !== "refs/heads/main") throw new Error("Rilis hanya dari main atau tag.");
  const buildOnly = manual && env.MODE === "build";
  if (manual && !["build", "draft", "publish"].includes(env.MODE)) throw new Error("Mode rilis tidak valid.");
  if (manual && !buildOnly && !release.enabled) throw new Error("Rilis belum diaktifkan.");
  const allowed = release.enabled && (manual || fromTag || release.autoRelease);
  const skip = !buildOnly && !manual && !fromTag && tagged;
  const build = buildOnly || (allowed && !skip);
  const publish = build && !buildOnly && (tagged || release.autoTag);
  const draft = manual ? env.MODE === "draft" : release.draft;
  return { tag, build, publish, draft, deploy: publish && !draft && deploy.enabled && !deploy.requireApproval,
    matrix: JSON.stringify(release.platforms.map(platform => ({ platform, os: runners[platform] }))) };
}

function bundle(config, platform) {
  const { canonicalVersion, releases, content } = checked();
  const tag = "v" + canonicalVersion;
  if (!config.release.platforms.includes(platform) || process.env.TAG !== tag) throw new Error("Platform atau tag salah.");
  const index = releases.findIndex(item => item.version === canonicalVersion);
  const end = releases[index + 1]?.line;
  const notes = content.split(/\r?\n/).slice(releases[index].line, end ? end - 1 : undefined)
    .join("\n").split(/^\[unreleased\]:/im)[0].trim();
  if (!notes) throw new Error("Catatan rilis kosong.");
  const out = ".kit-release";
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const file = out + "/project-" + tag + "-" + platform + ".tar.gz";
  const dir = config.release.artifactDir;
  const built = !!read("package.json").scripts?.build;
  if (built) {
    if (!fs.lstatSync(dir).isDirectory() || !fs.readdirSync(dir).length) throw new Error("Output build kosong.");
    for (const entry of fs.readdirSync(dir, { recursive: true, withFileTypes: true })) {
      if (entry.isSymbolicLink() || /^(\.env|\.dev\.vars|\.git$)|\.(pem|key)$/i.test(entry.name)) {
        throw new Error("Periksa file sensitif atau symlink dalam output build.");
      }
    }
    execFileSync("tar", ["-czf", file, "-C", dir, "."]);
  } else {
    if (config.deploy.enabled) throw new Error("Deploy memerlukan skrip build dan output aplikasi.");
    git("archive", "--format=tar.gz", "--output=" + file, "HEAD");
  }
  fs.writeFileSync(file + ".sha256", hash(file) + "  " + path.basename(file) + "\n");
  if (platform === config.release.platforms[0]) {
    fs.writeFileSync(out + "/notes.md", notes + "\n");
    fs.writeFileSync(out + "/release.json", JSON.stringify({
      tag, commit: git("rev-parse", "HEAD"), platforms: config.release.platforms, built,
    }, null, 2));
  }
}

export function deployPlan(config, tag, rollback, automatic) {
  validateDelivery(config);
  const { deploy } = config;
  if (!deploy.enabled || !deploy.healthCheck || !tag?.startsWith("v") || !isReleaseVersion(tag.slice(1))) {
    throw new Error("Deploy nonaktif, health check belum siap atau tag tidak valid.");
  }
  if (automatic && deploy.requireApproval) throw new Error("Jalankan deploy manual.");
  if (rollback && automatic) throw new Error("Pemulihan manual tidak menerima pemicu deploy otomatis.");
  return { environment: deploy.environment, provider: deploy.provider, autoRollback: deploy.autoRollback && !rollback };
}

export function verifyAsset(dir, tag) {
  const file = "project-" + tag + "-linux.tar.gz";
  const manifest = read(path.join(dir, "release.json"));
  const archive = path.join(dir, file);
  if (manifest.tag !== tag || manifest.built !== true || !manifest.platforms.includes("linux") ||
      !fs.readFileSync(path.join(dir, "SHA256SUMS"), "utf8").split(/\r?\n/).includes(hash(archive) + "  " + file)) {
    throw new Error("Artefak atau checksum tidak cocok.");
  }
  return path.resolve(archive);
}

export function rollout(config, action, scripts, execute) {
  const multi = config.deploy.provider === "monorepo";
  const steps = multi ? [action + ":api", action + ":web"] : [action];
  if (multi && action === "rollback") steps.reverse();
  steps.push("health");
  const required = [...steps];
  if (config.deploy.autoRollback && action === "deploy") {
    required.push(...(multi ? ["rollback:web", "rollback:api"] : ["rollback"]));
  }
  for (const step of required) {
    if (typeof scripts?.[step] !== "string" || !scripts[step].trim()) throw new Error("Tambahkan skrip npm " + step + " sebelum deploy.");
  }
  for (const step of steps) execute(step);
}

function main(mode) {
  const config = read("kit.config.json");
  validateDelivery(config);
  const env = process.env;
  if (mode === "validate") return;
  if (mode === "bump") {
    if (!config.release.enabled || !["patch", "minor", "major"].includes(env.BUMP)) throw new Error("Bump tidak diizinkan.");
    const result = runPrepareRelease({ target: env.BUMP, commitNote: "### Changed\n\n- Rilis manual " + env.BUMP + "." });
    if (result.exitCode) throw new Error(result.errors.join("\n"));
  } else if (mode === "asset") {
    deployPlan(config, env.TAG, false, false);
    verifyAsset(env.DIR, env.TAG);
  } else if (mode === "plan") {
    const version = checked().canonicalVersion;
    const tagged = Boolean(git("tag", "--list", "v" + version));
    output(releasePlan(config, env, version, tagged));
  } else if (mode === "bundle") bundle(config, env.PLATFORM);
  else if (mode === "target") {
    const target = deployPlan(config, env.TAG, env.ACTION === "rollback", env.AUTOMATIC === "true");
    rollout(config, env.ACTION, read("package.json").scripts, () => {});
    output(target);
  }
  else if (mode === "deploy" || mode === "rollback") {
    const target = deployPlan(config, env.TAG, mode === "rollback", false);
    const archive = verifyAsset(env.DIR || ".kit-download", env.TAG);
    const scripts = read("package.json").scripts;
    rollout(config, mode, scripts, step => {
      execFileSync("npm", ["run", step], { stdio: "inherit", shell: process.platform === "win32",
        env: { ...env, KIT_ARTIFACT: archive, KIT_PROVIDER: target.provider, KIT_ENVIRONMENT: target.environment } });
    });
  } else throw new Error("Mode tidak dikenal.");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv[2]);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
