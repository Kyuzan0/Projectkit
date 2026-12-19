import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const defaultRootDir = path.resolve(scriptDir, "..");

const DEFAULT_IGNORED_DIRECTORIES = [
  ".git",
  ".next",
  ".nuxt",
  ".output",
  ".pnpm-store",
  ".svelte-kit",
  ".turbo",
  ".venv",
  ".vercel",
  "__fixtures__",
  "build",
  "coverage",
  "dist",
  "examples",
  "fixtures",
  "node_modules",
  "out",
  "storybook-static",
  "target",
  "tmp",
  "vendor",
  "venv",
];

const STRICT_RELEASE_PATTERN =
  /^##\s+\[((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*)?)\]\s+-\s+(\d{4}-\d{2}-\d{2})(?:\s+\[(YANKED)\])?\s*$/;

export function isReleaseVersion(version) {
  return typeof version === "string" &&
    STRICT_RELEASE_PATTERN.exec(`## [${version}] - 2000-01-01`)?.[1] === version;
}

export function stripFencedCodeBlocks(content) {
  const lines = content.split(/\r?\n/);
  let activeFence = null;
  const output = [];

  for (const line of lines) {
    const trimmed = line.trimStart();
    const fenceMatch = trimmed.match(/^(`{3,}|~{3,})/);
    if (fenceMatch) {
      const fenceChar = fenceMatch[1][0];
      const fenceLen = fenceMatch[1].length;
      if (!activeFence) {
        activeFence = { char: fenceChar, len: fenceLen };
        output.push("");
        continue;
      }
      if (
        activeFence.char === fenceChar &&
        fenceLen >= activeFence.len &&
        trimmed.slice(fenceLen).trim() === ""
      ) {
        activeFence = null;
        output.push("");
        continue;
      }
    }

    output.push(activeFence ? "" : line);
  }

  return output.join("\n");
}

export function getLocalIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isValidIsoDate(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function parseSemverParts(version) {
  const [core, ...rest] = version.split("-");
  const [major, minor, patch] = core.split(".").map(BigInt);
  const prerelease = rest.length > 0 ? rest.join("-").split(".") : [];
  return { major, minor, patch, prerelease };
}

export function compareSemver(a, b) {
  const pa = parseSemverParts(a);
  const pb = parseSemverParts(b);

  if (pa.major !== pb.major) return pa.major > pb.major ? 1 : -1;
  if (pa.minor !== pb.minor) return pa.minor > pb.minor ? 1 : -1;
  if (pa.patch !== pb.patch) return pa.patch > pb.patch ? 1 : -1;

  if (pa.prerelease.length === 0 && pb.prerelease.length === 0) return 0;
  if (pa.prerelease.length === 0) return 1;
  if (pb.prerelease.length === 0) return -1;

  const maxLen = Math.max(pa.prerelease.length, pb.prerelease.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (i >= pa.prerelease.length) return -1;
    if (i >= pb.prerelease.length) return 1;

    const idA = pa.prerelease[i];
    const idB = pb.prerelease[i];
    const numA = /^\d+$/.test(idA);
    const numB = /^\d+$/.test(idB);

    if (numA && numB) {
      const nA = BigInt(idA);
      const nB = BigInt(idB);
      if (nA !== nB) return nA > nB ? 1 : -1;
    } else if (numA !== numB) {
      return numA ? -1 : 1;
    } else if (idA !== idB) {
      return idA > idB ? 1 : -1;
    }
  }

  return 0;
}

export function parseChangelog(content) {
  const stripped = stripFencedCodeBlocks(content);
  const lines = stripped.split("\n");
  const errors = [];
  const warnings = [];
  const releases = [];
  const seenVersions = new Set();

  let unreleasedLine = -1;
  let unreleasedLinkLine = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNumber = i + 1;

    if (/^\[unreleased\]:\s+/i.test(line)) {
      if (unreleasedLinkLine !== -1) {
        errors.push(
          `Baris ${lineNumber}: tautan [unreleased]: duplikat (sebelumnya di baris ${unreleasedLinkLine}).`,
        );
      } else {
        unreleasedLinkLine = lineNumber;
      }
      continue;
    }

    if (/^##\s+\[Unreleased\]\s*$/i.test(line)) {
      if (unreleasedLine !== -1) {
        errors.push(
          `Baris ${lineNumber}: heading ## [Unreleased] duplikat (sebelumnya di baris ${unreleasedLine}).`,
        );
        continue;
      }
      unreleasedLine = lineNumber;
      for (const prevRelease of releases) {
        errors.push(
          `Baris ${prevRelease.line}: rilis [${prevRelease.version}] tidak boleh berada di atas ## [Unreleased].`,
        );
      }
      continue;
    }

    if (/^##\s+\[/.test(line)) {
      if (/^##\s+\[v/i.test(line)) {
        errors.push(
          `Baris ${lineNumber}: heading rilis tidak boleh memakai prefiks 'v' (${line.trim()}). Gunakan: ## [X.Y.Z] - YYYY-MM-DD`,
        );
        continue;
      }

      const match = line.match(STRICT_RELEASE_PATTERN);
      if (!match) {
        errors.push(
          `Baris ${lineNumber}: heading rilis tidak valid (${line.trim()}). Gunakan: ## [X.Y.Z] - YYYY-MM-DD`,
        );
        continue;
      }

      const version = match[1];
      const date = match[2];
      const yanked = Boolean(match[3]);

      if (!isValidIsoDate(date)) {
        errors.push(`Baris ${lineNumber}: tanggal rilis tidak valid (${date}).`);
        continue;
      }

      if (seenVersions.has(version)) {
        errors.push(`Baris ${lineNumber}: versi duplikat [${version}] di CHANGELOG.md.`);
      }
      seenVersions.add(version);

      if (releases.length > 0) {
        const prev = releases[releases.length - 1];
        if (compareSemver(prev.version, version) <= 0) {
          errors.push(
            `Baris ${lineNumber}: urutan versi tidak menurun ([${prev.version}] harus lebih baru dari [${version}]).`,
          );
        }
      }

      releases.push({ version, date, yanked, line: lineNumber });
    }
  }

  if (releases.length === 0 && errors.length === 0) {
    errors.push(
      "Heading rilis tidak ditemukan di CHANGELOG.md. Gunakan: ## [X.Y.Z] - YYYY-MM-DD",
    );
  }

  const activeRelease = releases.find((r) => !r.yanked);
  if (releases.length > 0 && !activeRelease) {
    errors.push("Semua rilis di CHANGELOG.md berstatus [YANKED]; tidak ada versi aktif.");
  }

  if (activeRelease && releases[0].yanked) {
    warnings.push(
      `Peringatan: rilis teratas [${releases[0].version}] berstatus [YANKED]; menggunakan versi aktif terbaru [${activeRelease.version}].`,
    );
  }

  return {
    canonicalVersion: activeRelease ? activeRelease.version : null,
    unreleasedLine,
    releases,
    errors,
    warnings,
  };
}

function detectIndent(raw) {
  const match = raw.match(/^[ \t]+(?=")/m);
  return match ? match[0] : "  ";
}

function detectEol(raw) {
  return raw.includes("\r\n") ? "\r\n" : "\n";
}

function serializeJsonPreservingFormat(data, raw) {
  const indent = detectIndent(raw);
  const eol = detectEol(raw);
  const json = `${JSON.stringify(data, null, indent)}\n`;
  return eol === "\r\n" ? json.replace(/\n/g, "\r\n") : json;
}

function toPosixRelative(rootDir, targetPath) {
  return path.relative(rootDir, targetPath).split(path.sep).join("/");
}

function isIgnoredRelativePath(relPosix, ignoredPaths) {
  if (!relPosix) return false;
  return ignoredPaths.some((entry) => {
    const clean = entry.replace(/^\.?\//, "").replace(/\/+$/, "");
    return relPosix === clean || relPosix.startsWith(`${clean}/`);
  });
}

function findFilesByName(rootDir, directory, fileName, ignoredDirectories, ignoredPaths) {
  const result = [];

  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;

    const entryPath = path.join(directory, entry.name);
    const relPosix = toPosixRelative(rootDir, entryPath);

    if (isIgnoredRelativePath(relPosix, ignoredPaths)) {
      continue;
    }

    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        result.push(
          ...findFilesByName(rootDir, entryPath, fileName, ignoredDirectories, ignoredPaths),
        );
      }
      continue;
    }

    if (entry.isFile() && entry.name === fileName) {
      result.push(entryPath);
    }
  }

  return result;
}

function findPackageFiles(rootDir, directory, ignoredDirectories, ignoredPaths) {
  return findFilesByName(rootDir, directory, "package.json", ignoredDirectories, ignoredPaths);
}

function updateTomlSectionVersion(raw, sectionName, nextVersion) {
  const eol = detectEol(raw);
  const lines = raw.split(/\r?\n/);
  let currentSection = "";
  let currentVersion = null;
  let versionLineIndex = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const sectionMatch = lines[i].match(/^\s*\[([^\]]+)\]\s*$/);
    if (sectionMatch) {
      currentSection = sectionMatch[1].trim();
      continue;
    }
    if (currentSection === sectionName) {
      const verMatch = lines[i].match(/^(\s*version\s*=\s*")([^"]*)(".*)$/);
      if (verMatch) {
        currentVersion = verMatch[2];
        versionLineIndex = i;
        break;
      }
    }
  }

  if (versionLineIndex === -1) {
    return { found: false, currentVersion: null, next: raw };
  }
  lines[versionLineIndex] = lines[versionLineIndex].replace(
    /^(\s*version\s*=\s*")([^"]*)(".*)$/,
    (_, prefix, _old, suffix) => `${prefix}${nextVersion}${suffix}`,
  );
  return { found: true, currentVersion, next: lines.join(eol) };
}

function loadConfig(rootDir) {
  const configPath = path.join(rootDir, "kit.config.json");
  if (!fs.existsSync(configPath)) return {};
  try {
    return JSON.parse(fs.readFileSync(configPath, "utf8"));
  } catch (error) {
    throw new Error(`kit.config.json tidak valid: ${error.message}`);
  }
}

function applyVersionChanges(rootDir, changes, changelogPath, changelogContent, afterWrite) {
  const realRoot = fs.realpathSync(rootDir);
  const lockPath = path.join(rootDir, ".projectkit-version.lock");
  const lock = fs.openSync(lockPath, "wx");
  const staged = [];
  const applied = [];
  try {
    if (fs.readFileSync(changelogPath, "utf8") !== changelogContent) {
      throw new Error("Changelog berubah selama sinkronisasi. Jalankan kembali perintah.");
    }
    for (const change of changes) {
      const stat = fs.lstatSync(change.path);
      const relativePath = path.relative(realRoot, fs.realpathSync(change.path));
      if (!stat.isFile() || relativePath.startsWith(`..${path.sep}`) || path.isAbsolute(relativePath)) {
        throw new Error(`${toPosixRelative(rootDir, change.path)} harus berupa file reguler di dalam proyek.`);
      }
      if (fs.readFileSync(change.path, "utf8") !== change.original) {
        throw new Error(`${toPosixRelative(rootDir, change.path)} berubah selama sinkronisasi.`);
      }
      const directory = fs.mkdtempSync(path.join(path.dirname(change.path), ".projectkit-version-"));
      const nextPath = path.join(directory, "next");
      const backupPath = path.join(directory, "original");
      staged.push({ directory, nextPath, backupPath, target: change.path });
      fs.copyFileSync(change.path, backupPath);
      const mode = stat.mode & 0o777;
      fs.writeFileSync(nextPath, change.next, { mode });
      fs.chmodSync(nextPath, mode);
    }
    for (const file of staged) {
      fs.renameSync(file.nextPath, file.target);
      applied.push(file);
    }
    afterWrite?.(changes);
  } catch (error) {
    const rollbackErrors = [];
    for (const file of applied.reverse()) {
      try {
        fs.renameSync(file.backupPath, file.target);
      } catch (rollbackError) {
        file.keepBackup = true;
        rollbackErrors.push(`Cadangan tersedia di ${file.backupPath}: ${rollbackError.message}`);
      }
    }
    throw new Error([error.message, ...rollbackErrors].join("\n"));
  } finally {
    try {
      for (const file of staged) {
        if (!file.keepBackup) fs.rmSync(file.directory, { recursive: true, force: true });
      }
    } finally {
      fs.closeSync(lock);
      fs.unlinkSync(lockPath);
    }
  }
}

export function runSyncVersion(options = {}) {
  const rootDir = path.resolve(options.rootDir ?? defaultRootDir);
  const mode = options.mode;

  if (mode !== "check" && mode !== "write") {
    return {
      exitCode: 2,
      logs: [],
      warnings: [],
      errors: ["Gunakan tepat satu mode: --check atau --write"],
    };
  }

  const logs = [];
  const warnings = [];
  const errors = [];

  let config;
  try {
    config = loadConfig(rootDir);
  } catch (error) {
    return { exitCode: 1, logs, warnings, errors: [error.message] };
  }

  const versionConfig = config.versionSync ?? {};
  if (versionConfig.enabled === false) {
    logs.push("Sinkronisasi versi dinonaktifkan di kit.config.json (versionSync.enabled=false).");
    return { exitCode: 0, logs, warnings, errors };
  }

  const changelogName = versionConfig.changelog ?? "CHANGELOG.md";
  const changelogPath = path.join(rootDir, changelogName);
  if (!fs.existsSync(changelogPath)) {
    return {
      exitCode: 1,
      logs,
      warnings,
      errors: [`${changelogName} tidak ditemukan.`],
    };
  }

  const changelogContent = fs.readFileSync(changelogPath, "utf8");
  const changelogUpdate = options.changelogUpdate;
  if (changelogUpdate && changelogUpdate.original !== changelogContent) {
    return { exitCode: 1, logs, warnings, errors: [`${changelogName} berubah. Jalankan kembali perintah.`] };
  }
  const parsed = parseChangelog(changelogUpdate?.next ?? changelogContent);
  warnings.push(...parsed.warnings);

  if (parsed.errors.length > 0 || !parsed.canonicalVersion) {
    return {
      exitCode: 1,
      logs,
      warnings,
      errors: parsed.errors,
    };
  }

  const canonicalVersion = parsed.canonicalVersion;
  const ignoredDirectories = new Set(
    versionConfig.ignoredDirectories ?? DEFAULT_IGNORED_DIRECTORIES,
  );
  const ignoredPaths = versionConfig.ignoredPaths ?? [];
  const packageFiles = findPackageFiles(
    rootDir,
    rootDir,
    ignoredDirectories,
    ignoredPaths,
  ).sort();

  if (packageFiles.length === 0) {
    return {
      exitCode: 1,
      logs,
      warnings,
      errors: ["Tidak ada package.json yang ditemukan."],
    };
  }

  const required = versionConfig.requiredManifests ?? [];
  const discovered = new Set(packageFiles.map(file => toPosixRelative(rootDir, file)));
  if (!Array.isArray(required) || required.some(file => !discovered.has(file))) {
    const missing = Array.isArray(required) ? required.filter(file => !discovered.has(file)).join(", ") : "requiredManifests";
    return { exitCode: 1, logs, warnings, errors: ["Periksa manifest wajib yang hilang atau diabaikan: " + missing] };
  }
  let checkedCount = 0;
  const mismatches = [];
  const syncedPackageDirs = [];

  for (const packagePath of packageFiles) {
    const relativePath = toPosixRelative(rootDir, packagePath);
    let raw;
    let packageJson;
    try {
      raw = fs.readFileSync(packagePath, "utf8");
      packageJson = JSON.parse(raw);
    } catch (error) {
      return {
        exitCode: 1,
        logs,
        warnings,
        errors: [`JSON tidak valid: ${relativePath} (${error.message})`],
      };
    }

    if (typeof packageJson.version !== "string") {
      if (required.includes(relativePath)) {
        return { exitCode: 1, logs, warnings, errors: ["Versi wajib diisi di " + relativePath] };
      }
      warnings.push(`Lewati ${relativePath}: field version tidak tersedia.`);
      continue;
    }

    checkedCount += 1;
    const relDir = toPosixRelative(rootDir, path.dirname(packagePath));
    syncedPackageDirs.push(relDir);

    if (packageJson.version === canonicalVersion) {
      logs.push(`OK  ${relativePath} = ${canonicalVersion}`);
    } else {
      mismatches.push({
        packagePath,
        relativePath,
        packageJson,
        raw,
      });
    }
  }

  if (checkedCount === 0) {
    return {
      exitCode: 1,
      logs,
      warnings,
      errors: ["Tidak ada package.json dengan field version bertipe string."],
    };
  }

  const syncLockfile = versionConfig.syncLockfile !== false;
  const lockfileUpdates = [];
  const lockMismatches = [];

  if (syncLockfile) {
    const lockFiles = findFilesByName(
      rootDir,
      rootDir,
      "package-lock.json",
      ignoredDirectories,
      ignoredPaths,
    ).sort();

    for (const lockPath of lockFiles) {
      const relLockPath = toPosixRelative(rootDir, lockPath);
      const lockDir = toPosixRelative(rootDir, path.dirname(lockPath));
      let lockRaw;
      let lockJson;
      try {
        lockRaw = fs.readFileSync(lockPath, "utf8");
        lockJson = JSON.parse(lockRaw);
      } catch (error) {
        return {
          exitCode: 1,
          logs,
          warnings,
          errors: [`JSON tidak valid: ${relLockPath} (${error.message})`],
        };
      }

      const fileMismatches = [];
      if (typeof lockJson.version === "string" && lockJson.version !== canonicalVersion) {
        fileMismatches.push({
          label: `${relLockPath} (version)`,
          current: lockJson.version,
          apply: () => {
            lockJson.version = canonicalVersion;
          },
        });
      }

      if (
        lockJson.packages?.[""] &&
        typeof lockJson.packages[""].version === "string" &&
        lockJson.packages[""].version !== canonicalVersion
      ) {
        fileMismatches.push({
          label: `${relLockPath} (packages[""])`,
          current: lockJson.packages[""].version,
          apply: () => {
            lockJson.packages[""].version = canonicalVersion;
          },
        });
      }

      for (const relDir of syncedPackageDirs) {
        if (!relDir) continue;
        let subRelDir = relDir;
        if (lockDir) {
          if (relDir === lockDir || !relDir.startsWith(`${lockDir}/`)) continue;
          subRelDir = relDir.slice(lockDir.length + 1);
        }
        const entry = lockJson.packages?.[subRelDir];
        if (entry && typeof entry.version === "string" && entry.version !== canonicalVersion) {
          fileMismatches.push({
            label: `${relLockPath} (packages["${subRelDir}"])`,
            current: entry.version,
            apply: () => {
              entry.version = canonicalVersion;
            },
          });
        }
      }

      if (fileMismatches.length === 0) {
        logs.push(`OK  ${relLockPath} = ${canonicalVersion}`);
      } else {
        lockMismatches.push(...fileMismatches);
        lockfileUpdates.push({
          relLockPath,
          lockPath,
          lockRaw,
          lockJson,
          mismatches: fileMismatches,
        });
      }
    }
  }

  const extraManifests = Array.isArray(versionConfig.extraManifests)
    ? versionConfig.extraManifests
    : [];
  const extraMismatches = [];

  for (const relExtra of extraManifests) {
    const absExtra = path.resolve(rootDir, relExtra);
    const normalizedRel = toPosixRelative(rootDir, absExtra);
    if (
      normalizedRel.startsWith("..") ||
      path.isAbsolute(normalizedRel) ||
      !fs.existsSync(absExtra)
    ) {
      return {
        exitCode: 1,
        logs,
        warnings,
        errors: [`Manifest tambahan tidak ditemukan atau di luar proyek: ${relExtra}`],
      };
    }

    const raw = fs.readFileSync(absExtra, "utf8");
    const baseName = path.basename(absExtra);
    if (relExtra.endsWith(".json")) {
      let json;
      try {
        json = JSON.parse(raw);
      } catch (error) {
        return {
          exitCode: 1,
          logs,
          warnings,
          errors: [`JSON tidak valid: ${normalizedRel} (${error.message})`],
        };
      }
      if (typeof json.version !== "string") {
        warnings.push(`Lewati ${normalizedRel}: field version tidak tersedia.`);
        continue;
      }
      if (json.version === canonicalVersion) {
        logs.push(`OK  ${normalizedRel} = ${canonicalVersion}`);
      } else {
        const previousVersion = json.version;
        json.version = canonicalVersion;
        extraMismatches.push({
          relPath: normalizedRel,
          absPath: absExtra,
          current: previousVersion,
          original: raw,
          next: serializeJsonPreservingFormat(json, raw),
        });
      }
    } else if (baseName === "Cargo.toml" || baseName === "pyproject.toml") {
      const sectionName = baseName === "Cargo.toml" ? "package" : "project";
      const result = updateTomlSectionVersion(raw, sectionName, canonicalVersion);
      if (!result.found) {
        warnings.push(`Lewati ${normalizedRel}: [${sectionName}].version tidak ditemukan.`);
        continue;
      }
      if (result.currentVersion === canonicalVersion) {
        logs.push(`OK  ${normalizedRel} = ${canonicalVersion}`);
      } else {
        extraMismatches.push({
          relPath: normalizedRel,
          absPath: absExtra,
          current: result.currentVersion,
          original: raw,
          next: result.next,
        });
      }
    } else {
      warnings.push(`Lewati ${normalizedRel}: format manifest tambahan belum didukung.`);
    }
  }

  if (mode === "check") {
    if (mismatches.length > 0 || lockMismatches.length > 0 || extraMismatches.length > 0) {
      for (const mismatch of mismatches) {
        errors.push(
          `BEDA ${mismatch.relativePath}: ${mismatch.packageJson.version} != ${canonicalVersion}`,
        );
      }
      for (const lockMismatch of lockMismatches) {
        errors.push(
          `BEDA ${lockMismatch.label}: ${lockMismatch.current} != ${canonicalVersion}`,
        );
      }
      for (const extraMismatch of extraMismatches) {
        errors.push(
          `BEDA ${extraMismatch.relPath}: ${extraMismatch.current} != ${canonicalVersion}`,
        );
      }
      errors.push("Jalankan `npm run version:sync` untuk menyinkronkan versi.");
      return { exitCode: 1, logs, warnings, errors };
    }

    logs.push(`Semua manifest sudah sinkron pada versi ${canonicalVersion}.`);
    return {
      exitCode: 0, logs, warnings, errors,
      changelog: { name: changelogName, content: changelogContent, ...parsed },
    };
  }

  const changes = [];
  const verb = options.dryRun ? "RENCANA" : "UBAH";
  for (const mismatch of mismatches) {
    const previousVersion = mismatch.packageJson.version;
    mismatch.packageJson.version = canonicalVersion;
    changes.push({
      path: mismatch.packagePath,
      original: mismatch.raw,
      next: serializeJsonPreservingFormat(mismatch.packageJson, mismatch.raw),
    });
    logs.push(`${verb} ${mismatch.relativePath}: ${previousVersion} -> ${canonicalVersion}`);
  }

  for (const lockUpdate of lockfileUpdates) {
    for (const lockMismatch of lockUpdate.mismatches) {
      lockMismatch.apply();
    }
    changes.push({
      path: lockUpdate.lockPath,
      original: lockUpdate.lockRaw,
      next: serializeJsonPreservingFormat(lockUpdate.lockJson, lockUpdate.lockRaw),
    });
    logs.push(
      `${verb} ${lockUpdate.relLockPath} (${lockUpdate.mismatches.length} entri) -> ${canonicalVersion}`,
    );
  }

  for (const extraMismatch of extraMismatches) {
    changes.push({
      path: extraMismatch.absPath,
      original: extraMismatch.original,
      next: extraMismatch.next,
    });
    logs.push(`${verb} ${extraMismatch.relPath}: ${extraMismatch.current} -> ${canonicalVersion}`);
  }

  if (changelogUpdate) {
    changes.push({ ...changelogUpdate, path: changelogPath });
    logs.push(`${verb} ${changelogName} -> ${canonicalVersion}`);
  }
  if (changes.length === 0) {
    logs.push(`Semua manifest sudah sinkron pada versi ${canonicalVersion}.`);
  } else if (!options.dryRun) {
    try {
      options.beforeWrite?.(changes);
      applyVersionChanges(rootDir, changes, changelogPath, changelogContent, options.afterWrite);
    } catch (error) {
      const message = error.code === "EEXIST"
        ? "Sinkronisasi terkunci (.projectkit-version.lock)."
        : error.message;
      return { exitCode: 1, logs: [], warnings, errors: [`Sinkronisasi gagal: ${message}`] };
    }
    logs.push(`Sinkronisasi selesai pada versi ${canonicalVersion}.`);
  }

  return { exitCode: 0, logs, warnings, errors };
}

function parseCliArgs(argv) {
  let mode = null;
  let rootDir = defaultRootDir;
  let help = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      help = true;
    } else if (["--check", "--write", "--print"].includes(arg)) {
      const next = arg.slice(2);
      if (mode && mode !== next) return { error: "Gunakan tepat satu mode." };
      mode = next;
    } else if (arg === "--root") {
      const next = argv[i + 1];
      if (!next || next.startsWith("-")) {
        return { error: "Flag --root membutuhkan path direktori." };
      }
      rootDir = next;
      i += 1;
    } else {
      return { error: `Argumen tidak dikenal: ${arg}` };
    }
  }

  return { mode, rootDir, help };
}

function printHelp() {
  console.log(`Penggunaan: node scripts/sync-version.mjs (--check | --write | --print) [--root <dir>]

Opsi:
  --print       Cetak versi setelah pemeriksaan sinkronisasi
  --check       Periksa kesesuaian versi tanpa mengubah file
  --write       Sinkronkan versi CHANGELOG.md ke package.json & package-lock.json
  --root <dir>  Direktori akar proyek (default: root repositori)
  -h, --help    Tampilkan bantuan ini`);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const parsedArgs = parseCliArgs(process.argv.slice(2));
  if (parsedArgs.help) {
    printHelp();
    process.exit(0);
  }
  if (parsedArgs.error) {
    console.error(parsedArgs.error);
    process.exit(2);
  }

  const result = runSyncVersion({
    mode: parsedArgs.mode === "print" ? "check" : parsedArgs.mode,
    rootDir: parsedArgs.rootDir,
  });

  if (parsedArgs.mode === "print" && !result.exitCode) {
    if (!result.changelog) {
      console.error("Pemeriksaan versi dinonaktifkan.");
      process.exit(1);
    }
    console.log(result.changelog.canonicalVersion);
  } else {
    for (const line of result.logs) console.log(line);
  }
  for (const warn of result.warnings) console.warn(warn);
  for (const err of result.errors) console.error(err);

  process.exit(result.exitCode);
}
