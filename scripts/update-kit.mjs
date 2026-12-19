import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const managed = [
  "scripts/init-project.mjs",
  "scripts/templates.mjs",
  "scripts/delivery.mjs",
  "scripts/pipeline.mjs",
  "scripts/__tests__/pipeline.test.mjs",
  "scripts/auto-version.mjs",
  "scripts/commit-message.mjs",
  "scripts/__tests__/auto-version.test.mjs",
  "scripts/profiles.mjs",
  "scripts/workspace.mjs",
  "scripts/update-kit.mjs",
  "scripts/prepare-release.mjs",
  "scripts/sync-version.mjs",
  "scripts/validate-kit.mjs",
  "scripts/__tests__/kit.test.mjs",
  "scripts/__tests__/workspace.test.mjs",
  ".githooks/pre-commit",
  "kit.config.schema.json",
  "docs/TESTING.md",
  "docs/STACK-PROFILES.md",
  "docs/VERSIONING.md",
  "docs/RELEASE-CHECKLIST.md",
];
const manifest = ".projectkit-baseline.json";

function snapshot(root, file) {
  let target = root;
  for (const part of file.split("/")) {
    target = path.join(target, part);
    if (fs.lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error("Tautan simbolis tidak didukung: " + file);
    }
  }
  if (!fs.existsSync(target)) return null;
  const data = fs.readFileSync(target, "utf8");
  const hash = createHash("sha256").update(data.replaceAll("\r\n", "\n")).digest("hex");
  return { data, hash };
}

export function baseline(root) {
  const hashes = {};
  for (const file of managed) {
    const current = snapshot(root, file);
    if (current) hashes[file] = current.hash;
  }
  return JSON.stringify(hashes, null, 2) + "\n";
}

export function updateKit(source, apply, targetRoot = ".") {
  const previous = snapshot(targetRoot, manifest);
  if (!previous) {
    throw new Error("Baseline belum tersedia. Gunakan kit:init dengan profil pada salinan kit baru.");
  }
  const hashes = JSON.parse(previous.data);
  const changes = [];
  let hasConflict = false;
  const logs = [];
  const errors = [];

  for (const file of managed) {
    const current = snapshot(targetRoot, file);
    const incoming = snapshot(source, file);
    const baseHash = hashes[file];

    if (!incoming && !current && !baseHash) continue;

    if (incoming && !current && !baseHash) {
      changes.push({ file, incoming, isNew: true });
      logs.push((apply ? "Tambah: " : "Pratinjau (baru): ") + file);
    } else if (!incoming || !current || current.hash !== baseHash) {
      errors.push("Lewati dan tinjau manual: " + file);
      hasConflict = true;
    } else if (incoming.hash !== current.hash) {
      changes.push({ file, incoming, isNew: false });
      logs.push((apply ? "Pembaruan: " : "Pratinjau: ") + file);
    }
  }

  if (!changes.length) logs.push("Tidak ada pembaruan otomatis.");
  if (!apply || hasConflict) {
    return { exitCode: hasConflict ? 1 : 0, logs, errors };
  }

  const backups = [];
  const created = [];
  try {
    for (const change of changes) {
      const targetPath = path.join(targetRoot, change.file);
      if (change.isNew) {
        if (fs.existsSync(targetPath)) throw new Error("File sudah ada: " + change.file);
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        fs.writeFileSync(targetPath, change.incoming.data);
        created.push(targetPath);
      } else {
        const current = snapshot(targetRoot, change.file);
        if (current?.hash !== hashes[change.file]) {
          throw new Error("File berubah: " + change.file);
        }
        backups.push({ targetPath, data: current.data });
        fs.writeFileSync(targetPath, change.incoming.data);
      }
      hashes[change.file] = change.incoming.hash;
    }
    fs.writeFileSync(path.join(targetRoot, manifest), JSON.stringify(hashes, null, 2) + "\n");
  } catch (error) {
    for (const entry of backups.reverse()) {
      try {
        fs.writeFileSync(entry.targetPath, entry.data);
      } catch {
        // Best-effort rollback for remaining files.
      }
    }
    for (const filePath of created.reverse()) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // Best-effort cleanup for newly created files.
      }
    }
    throw error;
  }

  return { exitCode: 0, logs, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let source = null;
  let apply = false;
  let targetRoot = ".";
  let bad = false;

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === "--apply") apply = true;
    else if (arg === "--root" && args[i + 1] && !args[i + 1].startsWith("-")) {
      targetRoot = args[++i];
    } else if (!source && !arg.startsWith("-")) {
      source = arg;
    } else {
      bad = true;
      break;
    }
  }

  if (bad || !source) {
    console.error("npm run kit:update -- <folder-kit-tepercaya> [--apply] [--root <dir>]");
    process.exitCode = 2;
  } else {
    const result = updateKit(source, apply, targetRoot);
    for (const line of result.logs) console.log(line);
    for (const err of result.errors) console.error(err);
    process.exitCode = result.exitCode;
  }
}
