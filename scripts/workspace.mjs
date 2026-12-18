import fs from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const read = file => fs.readFileSync(file, "utf8");
const config = JSON.parse(read("kit.config.json"));
const scripts = JSON.parse(read("package.json")).scripts;
const errors = [];
const mode = process.argv[2];
if (!["check", "env", "setup"].includes(mode)) throw new Error("Pilih check, env atau setup");

function checkEnv(file, required) {
  const example = file + ".example";
  const template = parseEnv(read(example));
  const local = mode === "check" || !fs.existsSync(file) ? {} : parseEnv(read(file));
  for (const key of required) {
    if (!/^[A-Za-z_]\w*$/.test(key)) {
      errors.push("Nama variabel tidak valid di kit.config.json");
      continue;
    }
    if (!Object.hasOwn(template, key)) errors.push(example + " belum mendefinisikan " + key);
    if (mode !== "check" && !(process.env[key] ?? local[key])?.trim()) {
      errors.push(file + " belum mengisi " + key);
    }
  }
}

function checkDoc(file) {
  const body = read(file);
  for (const [, command] of body.matchAll(/(?:^\s*|`|&&\s*)npm run (?:--silent +)?([\w:-]+)/gm)) {
    if (!Object.hasOwn(scripts, command)) errors.push(file + " — skrip tidak tersedia: " + command);
  }
  const text = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
  for (const [, link] of text.matchAll(/\]\(<?([^\s)>]+)>?\)/g)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(link)) continue;
    const target = link.split(/[?#]/)[0];
    const base = target.startsWith("/") ? "." : path.dirname(file);
    if (!fs.existsSync(path.join(base, target))) errors.push(file + " — tautan lokal rusak: " + target);
  }
}

if (mode === "check") {
  for (const dir of [".", "docs", ".github"]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { recursive: dir !== ".", withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith(".md") && !entry.parentPath.includes("sprints")) {
        checkDoc(path.join(entry.parentPath, entry.name));
      }
    }
  }
}
for (const file of [".env", ".dev.vars"]) {
  const keys = config.environment?.[file] ?? [];
  if (!keys.length && !fs.existsSync(file + ".example")) continue;
  if (!fs.existsSync(file + ".example")) {
    errors.push("Template hilang: " + file + ".example");
    continue;
  }
  if (mode === "setup" && !fs.lstatSync(file, { throwIfNoEntry: false })) {
    fs.copyFileSync(file + ".example", file, fs.constants.COPYFILE_EXCL);
    console.log("Dibuat " + file);
  }
  checkEnv(file, keys);
}
for (const error of errors) console.error(error);
if (errors.length) process.exitCode = 1;
else console.log("Pemeriksaan " + mode + " lulus.");
