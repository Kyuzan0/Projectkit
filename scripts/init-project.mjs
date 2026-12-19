import fs from "node:fs";
import { delivery, providers, runners } from "./delivery.mjs";
import { planStack, profiles } from "./profiles.mjs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { getLocalIsoDate, isReleaseVersion, isValidIsoDate, parseChangelog } from "./sync-version.mjs";
import {
  TEMPLATE_REMOVE_FILES,
  buildBacklogSkeleton,
  buildDesignSkeleton,
  buildPrdSkeleton,
  buildReadmeEn,
  buildReadmeId,
  buildRunbookSkeleton,
  isBoilerplateBacklog,
  isBoilerplateDesign,
  isBoilerplatePrd,
  isBoilerplateReadme,
  isBoilerplateRunbook,
} from "./templates.mjs";
import { baseline } from "./update-kit.mjs";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultRootDir = path.resolve(scriptDir, "..");

const SLUG_PATTERN = /^[a-z0-9][a-z0-9._-]*$/;

const TARGET_FILES = [
  "README.md",
  "README.id.md",
  "PRD.md",
  "DESIGN.md",
  "AGENTS.md",
  "STATUS.md",
  "SECURITY.md",
  "LICENSE",
  "docs/RUNBOOK.md",
  "docs/TECH-STACK.md",
  "docs/DEPLOYMENT.md",
  "docs/planning/BACKLOG.md",
  "kit.config.json",
  ".github/ISSUE_TEMPLATE/config.yml",
];

function slugify(name) {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "my-project";
}

function detectIndent(raw) {
  const match = raw.match(/^[ \t]+(?=")/m);
  return match ? match[0] : "  ";
}

export function runInitProject(options = {}) {
  const rootDir = path.resolve(options.rootDir ?? defaultRootDir);
  const name = options.name?.trim();
  if (!name) {
    return {
      exitCode: 2,
      logs: [],
      errors: ["Nama proyek wajib diisi (--name)."],
    };
  }

  const slug = (options.slug ?? slugify(name)).trim();
  if (!SLUG_PATTERN.test(slug)) {
    return {
      exitCode: 2,
      logs: [],
      errors: [
        `Slug tidak valid (${slug}). Gunakan huruf kecil, angka, '-', '_', atau '.'.`,
      ],
    };
  }

  const changelogPath = path.join(rootDir, "CHANGELOG.md");
  let version = (options.version ?? "0.1.0").trim();
  if (options.resetChangelog === false && fs.existsSync(changelogPath)) {
    const parsed = parseChangelog(fs.readFileSync(changelogPath, "utf8"));
    if (parsed.errors.length || !parsed.canonicalVersion || (options.version && version !== parsed.canonicalVersion)) {
      return { exitCode: 2, logs: [], errors: ["Periksa CHANGELOG.md dan sesuaikan --version dengan versi kanonikal.", ...parsed.errors] };
    }
    version = parsed.canonicalVersion;
  }
  if (!isReleaseVersion(version)) {
    return {
      exitCode: 2,
      logs: [],
      errors: [`Versi SemVer tidak valid: ${version}`],
    };
  }

  const date = (options.date ?? getLocalIsoDate()).trim();
  if (!isValidIsoDate(date)) {
    return {
      exitCode: 2,
      logs: [],
      errors: [`Tanggal tidak valid (${date}). Gunakan format YYYY-MM-DD.`],
    };
  }

  const description = (options.description ?? `Proyek ${name}.`).trim();
  const repoUrl = options.repo?.trim() ?? null;
  const securityContact = options.securityContact?.trim() ?? null;
  const copyrightHolder = options.copyrightHolder?.trim() ?? null;
  const resetChangelog = options.resetChangelog !== false;
  const keepTemplateAssets = Boolean(options.keepTemplateAssets);
  const dryRun = Boolean(options.dryRun);
  const year = date.slice(0, 4);
  let plan;
  const deliveryFlags = ["release", "platforms", "provider", "deploy", "environment", "rollback"];
  if (!options.stack && deliveryFlags.some(key => options[key] !== undefined)) {
    return { exitCode: 2, logs: [], errors: ["Konfigurasi CI/CD memerlukan --stack."] };
  }
  if (options.stack !== undefined || options.tech !== undefined || options.confirmPlan) {
    if (!options.stack || !options.description?.trim() || (!options.confirmPlan && !dryRun)) {
      return { exitCode: 2, logs: [], errors: ["Gunakan --description dan --stack. Setelah diskusi, sertakan --confirm-plan atau tinjau dengan --dry-run."] };
    }
    try {
      plan = planStack(rootDir, options.stack, description, options.tech);
      plan.delivery = delivery(options);
    } catch (error) {
      return { exitCode: 2, logs: [], errors: [error.message] };
    }
  }

  const replacements = new Map([
    ["{{PROJECT_NAME}}", name],
    ["{{PROJECT_DESCRIPTION}}", description],
    ["{{YEAR}}", year],
    ["{{YYYY-MM-DD}}", date],
  ]);

  if (repoUrl) replacements.set("{{REPO_URL}}", repoUrl);
  if (securityContact) replacements.set("{{SECURITY_CONTACT}}", securityContact);
  if (copyrightHolder) replacements.set("{{COPYRIGHT_HOLDER}}", copyrightHolder);

  const logs = [];
  const updatedFiles = [];
  const cleanup = { removed: [], resetContent: [], resetSkeleton: [] };

  for (const relPath of TARGET_FILES) {
    const absPath = path.join(rootDir, relPath);
    if (!fs.existsSync(absPath)) continue;

    const original = fs.readFileSync(absPath, "utf8");
    let next = original;

    if (relPath === "kit.config.json") {
      try {
        const cfg = JSON.parse(original);
        cfg.project = cfg.project ?? {};
        cfg.project.name = name;
        cfg.project.slug = slug;
        if (plan) {
          cfg.project.stack = plan.selected;
          Object.assign(cfg, plan.delivery);
        }
        if (repoUrl) cfg.project.repositoryUrl = repoUrl;
        next = `${JSON.stringify(cfg, null, detectIndent(original))}\n`;
      } catch (error) {
        return {
          exitCode: 1,
          logs,
          errors: [`Gagal memperbarui kit.config.json: ${error.message}`],
        };
      }
    } else {
      if (relPath === "docs/DEPLOYMENT.md" && plan) {
        const { release, deploy } = plan.delivery;
        const summary = [
          "- Rilis — " + (options.release ?? "off") + " pada " + release.branch,
          "- Platform — " + release.platforms.join(", "),
          "- Deploy — " + (deploy.enabled ? deploy.provider + " / " + deploy.environment + (deploy.requireApproval ? " (manual)" : " (otomatis)") : "nonaktif"),
          "- Rollback — " + (deploy.autoRollback ? "otomatis" : "manual"),
        ].join("\n");
        next = original.replace(
          /<!-- delivery:start -->[\s\S]*?<!-- delivery:end -->/,
          () => `<!-- delivery:start -->\n${summary}\n<!-- delivery:end -->`,
        );
      } else if (relPath === "docs/TECH-STACK.md" && plan?.template) {
        next = plan.template;
      } else if (relPath === "STATUS.md") {
        const replaced = original.replace(
          /^# Status — ProjectKit\r?\n<!-- projectkit:initial-status -->[\s\S]*?<!-- \/projectkit:initial-status -->/,
          () => `# Status — ${name}

Diperbarui ${date} · Versi berjalan \`v${version}\` · **${plan ? "Berjalan" : "Direncanakan"}**

## Rencana

Tentukan ruang lingkup dan kriteria penerimaan di [PRD.md](PRD.md).

## Progres

### [${plan ? "Berjalan" : "Direncanakan"}] Inisialisasi awal proyek
${plan ? "- [x] Profil disetujui dan struktur awal dibuat untuk " + plan.selected.join(", ") + ".\n" : ""}- [ ] Pilih prioritas pertama.
- [ ] Dokumentasikan stack dan perintah kerja di [AGENTS.md](AGENTS.md).

## Kendala

Belum dievaluasi.

## Verifikasi

Belum dijalankan untuk proyek baru.

## Langkah berikutnya

- Lengkapi PRD dan jalankan \`npm run verify\`.`,
        );
        if (replaced !== original) {
          cleanup.resetContent.push(relPath);
          next = replaced;
        }
      } else if (relPath === "README.md" && isBoilerplateReadme(original)) {
        next = buildReadmeEn({ name, description });
        cleanup.resetSkeleton.push(relPath);
      } else if (relPath === "README.id.md" && isBoilerplateReadme(original)) {
        next = buildReadmeId({ name, description });
        cleanup.resetSkeleton.push(relPath);
      } else if (relPath === "PRD.md" && isBoilerplatePrd(original)) {
        next = buildPrdSkeleton({ name, description, date });
        cleanup.resetSkeleton.push(relPath);
      } else if (relPath === "DESIGN.md" && isBoilerplateDesign(original)) {
        next = buildDesignSkeleton({ name, date });
        cleanup.resetSkeleton.push(relPath);
      } else if (relPath === "docs/planning/BACKLOG.md" && isBoilerplateBacklog(original)) {
        next = buildBacklogSkeleton({ name, date });
        cleanup.resetSkeleton.push(relPath);
      } else if (relPath === "docs/RUNBOOK.md" && isBoilerplateRunbook(original)) {
        next = buildRunbookSkeleton({ name, securityContact });
        cleanup.resetSkeleton.push(relPath);
      }

      for (const [token, value] of replacements.entries()) {
        next = next.split(token).join(value);
      }

      if (relPath === "AGENTS.md") {
        next = next.replace(/^[{]{2}Jelaskan tujuan proyek.*$/m, () => description);
        if (plan) {
          next = next
            .replace(/<!-- onboarding:start -->[\s\S]*?<!-- onboarding:end -->/, () =>
              "Lihat [keputusan teknologi](docs/TECH-STACK.md) dan [strategi tes](docs/TESTING.md).")
            .replace("{{app_source_dirs}}: TBD", () => plan.folders.join(", "));
        }
        if (!keepTemplateAssets) {
          next = next
            .replace("panduan ([PROJECT-KIT.md](docs/PROJECT-KIT.md)), ", "")
            .replace(", dan aset visual (`docs/assets/`)", "");
        }
      }
      if (relPath === "README.md" || relPath === "README.id.md") {
        next = next
          .replace(/^#\s+ProjectKit\s*$/m, () => `# ${name}`)
          .replace(
            /<!--\s*project-description:start\s*-->[\s\S]*?<!--\s*project-description:end\s*-->/g,
            () => `<!-- project-description:start -->\n${description}\n<!-- project-description:end -->`,
          )
          .replace(
            /<!--\s*kit-boilerplate-notice:start\s*-->[\s\S]*?<!--\s*kit-boilerplate-notice:end\s*-->\s*/g,
            "",
          )
          .replace(/\n{3,}/g, "\n\n");
      }
    }

    if (next !== original) {
      updatedFiles.push(relPath);
      if (!dryRun) {
        fs.writeFileSync(absPath, next, "utf8");
      }
    }
  }

  const pkgPath = path.join(rootDir, "package.json");
  if (fs.existsSync(pkgPath)) {
    const pkgRaw = fs.readFileSync(pkgPath, "utf8");
    try {
      const pkg = JSON.parse(pkgRaw);
      pkg.name = slug;
      pkg.description = description;
      pkg.version = version;
      const nextPkg = `${JSON.stringify(pkg, null, detectIndent(pkgRaw))}\n`;
      if (nextPkg !== pkgRaw) {
        updatedFiles.push("package.json");
        if (!dryRun) {
          fs.writeFileSync(pkgPath, nextPkg, "utf8");
        }
      }
    } catch (error) {
      return {
        exitCode: 1,
        logs,
        errors: [`Gagal memperbarui package.json: ${error.message}`],
      };
    }
  }

  const lockPath = path.join(rootDir, "package-lock.json");
  if (fs.existsSync(lockPath)) {
    const lockRaw = fs.readFileSync(lockPath, "utf8");
    try {
      const lock = JSON.parse(lockRaw);
      lock.name = slug;
      lock.version = version;
      if (lock.packages?.[""]) {
        lock.packages[""].name = slug;
        lock.packages[""].version = version;
      }
      const nextLock = `${JSON.stringify(lock, null, detectIndent(lockRaw))}\n`;
      if (nextLock !== lockRaw) {
        updatedFiles.push("package-lock.json");
        if (!dryRun) {
          fs.writeFileSync(lockPath, nextLock, "utf8");
        }
      }
    } catch (error) {
      return {
        exitCode: 1,
        logs,
        errors: [`Gagal memperbarui package-lock.json: ${error.message}`],
      };
    }
  }

  if (resetChangelog) {
    const linkBase = repoUrl || "{{REPO_URL}}";
    const freshChangelog = `# Changelog

Semua perubahan penting pada proyek ini dicatat di file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!-- Kategori standar: Added, Changed, Deprecated, Removed, Fixed, Security -->

## [Unreleased]

## [${version}] - ${date}

### Added

- Inisialisasi proyek ${name}.

[unreleased]: ${linkBase}/compare/v${version}...HEAD
[${version}]: ${linkBase}/releases/tag/v${version}
`;
    updatedFiles.push("CHANGELOG.md");
    cleanup.resetContent.push("CHANGELOG.md");
    if (!dryRun) {
      fs.writeFileSync(changelogPath, freshChangelog, "utf8");
    }
  } else if (fs.existsSync(changelogPath)) {
    const originalChangelog = fs.readFileSync(changelogPath, "utf8");
    let nextChangelog = originalChangelog;
    for (const [token, value] of replacements.entries()) {
      nextChangelog = nextChangelog.split(token).join(value);
    }
    if (nextChangelog !== originalChangelog) {
      updatedFiles.push("CHANGELOG.md");
      if (!dryRun) {
        fs.writeFileSync(changelogPath, nextChangelog, "utf8");
      }
    }
  }

  if (plan) {
    for (const [file, content] of plan.files) {
      updatedFiles.push(file);
      if (!dryRun) {
        const target = path.join(rootDir, file);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, content, { flag: "wx" });
      }
    }
  } else {
    const baselinePath = path.join(rootDir, ".projectkit-baseline.json");
    if (!fs.existsSync(baselinePath)) {
      updatedFiles.push(".projectkit-baseline.json");
      if (!dryRun) {
        fs.writeFileSync(baselinePath, baseline(rootDir), { flag: "wx" });
      }
    }
  }
  if (!keepTemplateAssets) {
    for (const relPath of TEMPLATE_REMOVE_FILES) {
      const absPath = path.join(rootDir, relPath);
      const stat = fs.lstatSync(absPath, { throwIfNoEntry: false });
      if (!stat || !stat.isFile()) continue;
      cleanup.removed.push(relPath);
      if (!dryRun) {
        fs.unlinkSync(absPath);
      }
    }
    const assetsDir = path.join(rootDir, "docs/assets");
    if (!dryRun && fs.existsSync(assetsDir) && fs.readdirSync(assetsDir).length === 0) {
      fs.rmdirSync(assetsDir);
    }
  }

  const modeLabel = dryRun ? "[dry-run] Akan memperbarui" : "Berhasil memperbarui";
  const actionLabel = dryRun ? "Akan " : "";
  logs.push(`${modeLabel} ${updatedFiles.length} file: ${updatedFiles.join(", ")}`);
  if (cleanup.resetSkeleton.length > 0) {
    logs.push(`${actionLabel}mereset ke kerangka bersih: ${cleanup.resetSkeleton.join(", ")}`);
  }
  if (cleanup.resetContent.length > 0) {
    logs.push(`${actionLabel}mengosongkan/mereset riwayat: ${cleanup.resetContent.join(", ")}`);
  }
  if (cleanup.removed.length > 0) {
    logs.push(`${actionLabel}menghapus aset/panduan template: ${cleanup.removed.join(", ")}`);
  }
  if (plan) logs.push("CI/CD " + JSON.stringify(plan.delivery));
  logs.push("Langkah berikutnya: jalankan `npm run kit:check` dan `npm run kit:check:strict`.");

  return { exitCode: 0, logs, errors: [], updatedFiles, cleanup };
}

function parseCliArgs(argv) {
  const opts = {
    resetChangelog: true,
    dryRun: false,
    rootDir: defaultRootDir,
    help: false,
  };

  const valueFlags = new Map([
    ["--name", "name"],
    ["--stack", "stack"],
    ["--tech", "tech"],
    ["--release", "release"],
    ["--platforms", "platforms"],
    ["--provider", "provider"],
    ["--deploy", "deploy"],
    ["--environment", "environment"],
    ["--rollback", "rollback"],
    ["--slug", "slug"],
    ["--description", "description"],
    ["--repo", "repo"],
    ["--security-contact", "securityContact"],
    ["--copyright-holder", "copyrightHolder"],
    ["--version", "version"],
    ["--date", "date"],
    ["--root", "rootDir"],
  ]);

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      opts.help = true;
    } else if (arg === "--confirm-plan") {
      opts.confirmPlan = true;
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--reset-changelog") {
      opts.resetChangelog = true;
    } else if (arg === "--no-reset-changelog") {
      opts.resetChangelog = false;
    } else if (arg === "--keep-template-assets") {
      opts.keepTemplateAssets = true;
    } else if (valueFlags.has(arg)) {
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        return { error: `Flag ${arg} membutuhkan nilai.` };
      }
      opts[valueFlags.get(arg)] = next;
      i += 1;
    } else {
      return { error: `Argumen tidak dikenal: ${arg}` };
    }
  }

  return opts;
}

function printHelp() {
  console.log(`Penggunaan: node scripts/init-project.mjs [opsi]

Opsi:
  --stack <profil,...>        ${Object.keys(profiles).join(", ")}
  --tech <teks>               Pilihan teknologi, versi dan batasan
  --release <mode>            off, manual, draft, publish
  --platforms <daftar>        linux,windows,macos
  --provider <nama>           ${providers.join(", ")}
  --deploy <mode>             off, manual, auto
  --environment <target>      staging atau production
  --rollback <mode>           manual atau auto
  --confirm-plan              Terapkan profil yang telah disepakati
  --name <nama>               Nama proyek (wajib pada mode non-interaktif)
  --slug <slug>               Slug paket (default: turunan --name)
  --description <teks>        Deskripsi singkat proyek
  --repo <url>                URL repositori (mis. https://github.com/org/repo)
  --security-contact <teks>   Email atau kanal pelaporan keamanan
  --copyright-holder <nama>   Pemegang hak cipta untuk LICENSE
  --version <X.Y.Z>           Versi awal (default: 0.1.0)
  --date <YYYY-MM-DD>         Tanggal inisialisasi (default: hari ini)
  --no-reset-changelog        Jangan reset CHANGELOG.md
  --keep-template-assets      Pertahankan docs/PROJECT-KIT.md dan docs/assets/
  --dry-run                   Tampilkan ringkasan tanpa menulis file
  --root <dir>                Direktori akar proyek
  -h, --help                  Tampilkan bantuan ini`);
}

async function promptMissingOptions(opts) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const ask = async (label, fallback = "") => {
      const suffix = fallback ? ` [${fallback}]` : "";
      const answer = (await rl.question(`${label}${suffix}: `)).trim();
      return answer || fallback;
    };

    const required = async (label, valid = Boolean, fallback = "") => {
      for (;;) {
        const answer = await ask(label, fallback);
        if (valid(answer)) return answer;
        console.log("Isian kosong atau tidak valid. Coba lagi.");
      }
    };
    opts.name = await required("Nama proyek");
    if (!opts.slug && opts.name) {
      opts.slug = await required("Slug paket", value => SLUG_PATTERN.test(value), slugify(opts.name));
    }
    if (!opts.description && opts.name) {
      opts.description = await required("Proyek tentang apa, untuk siapa, dan fitur utamanya apa");
    }
    opts.stack ||= await required(
      "Profil (pisahkan dengan koma) " + Object.keys(profiles).join(", "),
      value => value.split(",").every(key => Object.hasOwn(profiles, key.trim())),
    );
    opts.tech ||= await ask("Tech stack, database, target deploy, dan batasan");
    const select = (label, values, fallback) => required(label + " (" + values.join("/") + ")", v => values.includes(v), fallback);
    opts.release ||= await select("GitHub Release", ["off", "manual", "draft", "publish"], "off");
    if (opts.release !== "off") {
      opts.platforms ||= await required(
        "Platform artefak (linux,windows,macos)",
        value => value.split(",").every(p => Object.hasOwn(runners, p.trim())),
        "linux",
      );
      opts.provider ||= await select("Target deploy", providers, "none");
      if (opts.provider !== "none") {
        opts.deploy ||= await select("Deploy", ["manual", "auto", "off"], "manual");
        if (opts.deploy !== "off") {
          opts.environment ||= await select("Environment", ["staging", "production"], "production");
          opts.rollback ||= await select("Rollback", ["manual", "auto"], "manual");
        }
      }
    }
    if (!opts.repo) {
      opts.repo = (await ask("URL repositori (opsional)")) || undefined;
    }
    if (!opts.securityContact) {
      opts.securityContact = (await ask("Kontak keamanan (opsional)")) || undefined;
    }
    if (!opts.copyrightHolder) {
      opts.copyrightHolder = (await ask("Pemegang hak cipta LICENSE (opsional)")) || undefined;
    }
    console.log([opts.name, opts.description, opts.stack, opts.tech].join(" | "));
    console.log(JSON.stringify(delivery(opts), null, 2));
    if (!opts.dryRun && !opts.confirmPlan) {
      const preview = runInitProject({ ...opts, dryRun: true });
      if (preview.exitCode) throw new Error(preview.errors.join("\n"));
      for (const line of preview.logs.slice(0, -1)) console.log(line);
      console.log(opts.resetChangelog ? "CHANGELOG.md akan direset." : "Riwayat CHANGELOG.md dipertahankan.");
      opts.confirmPlan = (await ask("Terapkan rencana ini? (ya/tidak)", "tidak")).toLowerCase() === "ya";
      if (!opts.confirmPlan) throw new Error("Inisialisasi dibatalkan tanpa perubahan.");
    }
    if (!opts.stack || !opts.description) throw new Error("Tujuan dan profil wajib diisi.");
  } finally {
    rl.close();
  }
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const opts = parseCliArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    process.exit(0);
  }
  if (opts.error) {
    console.error(opts.error);
    process.exit(2);
  }

  if (!opts.name && process.stdin.isTTY) {
    try {
      await promptMissingOptions(opts);
    } catch (error) {
      console.error(error.message);
      process.exit(2);
    }
  }

  const result = runInitProject(opts);
  for (const line of result.logs) console.log(line);
  for (const err of result.errors) console.error(err);

  process.exit(result.exitCode);
}
