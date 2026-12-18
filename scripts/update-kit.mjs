import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const managed = [
  "scripts/init-project.mjs",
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
  "docs/TESTING.md",
  "docs/STACK-PROFILES.md",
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

function update(source, apply) {
  const previous = snapshot(".", manifest);
  if (!previous) throw new Error("Baseline belum tersedia. Gunakan kit:init dengan profil pada salinan kit baru.");
  const hashes = JSON.parse(previous.data);
  const changes = [];
  for (const file of managed) {
    const current = snapshot(".", file);
    const incoming = snapshot(source, file);
    if (!incoming || !current || current.hash !== hashes[file]) {
      console.error("Lewati dan tinjau manual: " + file);
      process.exitCode = 1;
    } else if (incoming.hash !== current.hash) {
      changes.push([file, incoming]);
      console.log((apply ? "Pembaruan: " : "Pratinjau: ") + file);
    }
  }
  if (!changes.length) console.log("Tidak ada pembaruan otomatis.");
  if (!apply || process.exitCode) return;
  for (const [file, next] of changes) {
    if (snapshot(".", file)?.hash !== hashes[file]) throw new Error("File berubah: " + file);
    fs.writeFileSync(file, next.data);
    hashes[file] = next.hash;
  }
  fs.writeFileSync(manifest, JSON.stringify(hashes, null, 2) + "\n");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [source, flag, ...extra] = process.argv.slice(2);
  if (!source || source.startsWith("-") || (flag && flag !== "--apply") || extra.length) {
    console.error("npm run kit:update -- <folder-kit-tepercaya> [--apply]");
    process.exitCode = 2;
  } else {
    update(source, flag === "--apply");
  }
}
