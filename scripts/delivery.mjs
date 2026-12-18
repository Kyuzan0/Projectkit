export const providers = ["none", "cloudflare-pages", "cloudflare-workers", "vercel", "pages",
  "docker", "vps", "railway", "npm", "monorepo", "custom"];
export const runners = { linux: "ubuntu-latest", windows: "windows-latest", macos: "macos-latest" };

function choice(value, values, name) {
  if (!values.includes(value)) throw new Error(name + " harus salah satu dari " + values.join(", "));
  return value;
}

export function delivery(options = {}) {
  const release = choice(options.release ?? "off", ["off", "manual", "draft", "publish"], "release");
  const platforms = [...new Set((options.platforms ?? "linux").split(",").map(p =>
    choice(p.trim(), Object.keys(runners), "platforms")))];
  const provider = choice(options.provider ?? "none", providers, "provider");
  const mode = choice(options.deploy ?? (provider === "none" ? "off" : "manual"), ["off", "manual", "auto"], "deploy");
  const environment = choice(options.environment ?? "production", ["staging", "production"], "environment");
  const rollback = choice(options.rollback ?? "manual", ["manual", "auto"], "rollback");
  if (mode !== "off" && (release === "off" || provider === "none" || !platforms.includes("linux"))) {
    throw new Error("Deploy memerlukan release aktif, provider dan artefak linux.");
  }
  if (mode === "off" && rollback === "auto") throw new Error("Rollback otomatis memerlukan deploy aktif.");
  return {
    release: { enabled: release !== "off", branch: "main", autoTag: true,
      autoRelease: ["publish", "draft"].includes(release), draft: release === "draft",
      platforms, artifactDir: "dist" },
    deploy: { enabled: mode !== "off", provider, environment, requireApproval: mode !== "auto",
      healthCheck: true, autoRollback: rollback === "auto" },
  };
}

export function validateDelivery({ release, deploy }) {
  if (!release || !deploy || release.branch !== "main" || typeof release.artifactDir !== "string" || !Array.isArray(release.platforms) ||
      !release.platforms.length || new Set(release.platforms).size !== release.platforms.length ||
      !release.platforms.every(p => Object.hasOwn(runners, p)) ||
      !/^[a-zA-Z0-9_-]+$/.test(release.artifactDir) || release.artifactDir === "node_modules") {
    throw new Error("Konfigurasi release tidak valid.");
  }
  for (const value of [release.enabled, release.autoTag, release.autoRelease, release.draft,
    deploy.enabled, deploy.requireApproval, deploy.healthCheck, deploy.autoRollback]) {
    if (typeof value !== "boolean") throw new Error("Kebijakan CI/CD harus boolean.");
  }
  delivery({ release: release.enabled ? "manual" : "off", platforms: release.platforms.join(","),
    deploy: deploy.enabled ? "manual" : "off", provider: deploy.provider, environment: deploy.environment,
    rollback: deploy.autoRollback ? "auto" : "manual" });
  if (deploy.autoRollback && !deploy.healthCheck) throw new Error("Rollback otomatis memerlukan health check.");
}
