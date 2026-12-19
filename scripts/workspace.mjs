import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";
import { stripFencedCodeBlocks } from "./sync-version.mjs";

const args = process.argv.slice(2);
const mode = args[0];
let rootDir = ".";
if (args[1] === "--root" && args[2]) {
  rootDir = path.resolve(args[2]);
} else {
  rootDir = path.resolve(".");
}
if (!["check", "env", "setup"].includes(mode)) throw new Error("Pilih check, env atau setup");

const read = file => fs.readFileSync(path.resolve(rootDir, file), "utf8");
const errors = [];

let config = {};
try {
  config = JSON.parse(read("kit.config.json"));
} catch (error) {
  console.error("kit.config.json tidak valid atau tidak ditemukan: " + error.message);
  process.exit(1);
}

let scripts = {};
try {
  scripts = JSON.parse(read("package.json")).scripts ?? {};
} catch (error) {
  console.error("package.json tidak valid atau tidak ditemukan: " + error.message);
  process.exit(1);
}

function isSafeRelative(relPath) {
  const resolved = path.resolve(rootDir, relPath);
  const rel = path.relative(rootDir, resolved);
  return !rel.startsWith("..") && !path.isAbsolute(rel);
}

function checkEnv(file, required) {
  const examplePath = path.resolve(rootDir, file + ".example");
  const localPath = path.resolve(rootDir, file);
  const template = parseEnv(fs.readFileSync(examplePath, "utf8"));
  const local = mode === "check" || !fs.existsSync(localPath)
    ? {}
    : parseEnv(fs.readFileSync(localPath, "utf8"));
  for (const key of required) {
    if (!/^[A-Za-z_]\w*$/.test(key)) {
      errors.push("Nama variabel tidak valid di kit.config.json");
      continue;
    }
    if (!Object.hasOwn(template, key)) errors.push(file + ".example belum mendefinisikan " + key);
    if (mode !== "check" && !(process.env[key] ?? local[key])?.trim()) {
      errors.push(file + " belum mengisi " + key);
    }
  }
}

function checkDoc(filePath) {
  const body = fs.readFileSync(filePath, "utf8");
  const relFile = path.relative(rootDir, filePath).split(path.sep).join("/");
  for (const [, command] of body.matchAll(/(?:^\s*|`|&&\s*)npm run (?:--silent +)?([\w:-]+)/gm)) {
    if (!Object.hasOwn(scripts, command)) errors.push(relFile + " — skrip tidak tersedia: " + command);
  }
  const text = stripFencedCodeBlocks(body).replace(/`[^`\n]+`/g, "");
  for (const [, link] of text.matchAll(/\]\(<?([^\s)>]+)>?\)/g)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(link)) continue;
    const target = link.split(/[?#]/)[0];
    const base = target.startsWith("/") ? rootDir : path.dirname(filePath);
    if (!fs.existsSync(path.join(base, target))) errors.push(relFile + " — tautan lokal rusak: " + target);
  }
}

if (mode === "check") {
  for (const dir of [".", "docs", ".github"]) {
    const absDir = path.resolve(rootDir, dir);
    if (!fs.existsSync(absDir)) continue;
    for (const entry of fs.readdirSync(absDir, { recursive: dir !== ".", withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
      const fullPath = path.join(entry.parentPath, entry.name);
      const relPosix = path.relative(rootDir, fullPath).split(path.sep).join("/");
      if (/^docs\/planning\/sprints(\/|$)/.test(relPosix)) continue;
      checkDoc(fullPath);
    }
  }
}

const envFiles = [...new Set([".env", ".dev.vars", ...Object.keys(config.environment ?? {})])];
for (const file of envFiles) {
  if (!isSafeRelative(file)) {
    errors.push("Path environment di luar proyek tidak diizinkan: " + file);
    continue;
  }
  const keys = config.environment?.[file] ?? [];
  const examplePath = path.resolve(rootDir, file + ".example");
  const localPath = path.resolve(rootDir, file);
  if (!keys.length && !fs.existsSync(examplePath)) continue;
  if (!fs.existsSync(examplePath)) {
    errors.push("Template hilang: " + file + ".example");
    continue;
  }
  if (mode === "setup" && !fs.lstatSync(localPath, { throwIfNoEntry: false })) {
    fs.mkdirSync(path.dirname(localPath), { recursive: true });
    fs.copyFileSync(examplePath, localPath, fs.constants.COPYFILE_EXCL);
    console.log("Dibuat " + file);
  }
  checkEnv(file, keys);
}
for (const error of errors) console.error(error);
if (errors.length) process.exitCode = 1;
else console.log("Pemeriksaan " + mode + " lulus.");
