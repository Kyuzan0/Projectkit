import fs from "node:fs";
import path from "node:path";
import { baseline } from "./update-kit.mjs";

export const profiles = {
  node: ["src", "tests"],
  react: ["src/components", "src/pages", "public", "tests/e2e"],
  cloudflare: ["src", "worker", "tests/worker"],
  laravel: ["app", "routes", "database/migrations", "tests/Feature"],
  monorepo: ["apps/web", "apps/api", "packages/shared", "tests/e2e"],
  extension: ["extension", "native-host", "tests/integration"],
  go: ["cmd", "internal", "tests"],
  python: ["src", "tests"],
  desktop: ["src", "src-tauri", "tests/e2e"],
  custom: ["tests"],
};

export function planStack(root, stack, description, details) {
  const selected = [...new Set(stack.split(",").map(item => item.trim()))];
  if (!selected.every(key => Object.hasOwn(profiles, key))) {
    throw new Error("Profil tidak dikenal. Pilih " + Object.keys(profiles).join(", "));
  }
  const folders = [...new Set(selected.flatMap(key => profiles[key]))];
  const files = new Map();
  const stackFile = "docs/TECH-STACK.md";
  let template;
  const add = (file, content) => {
    let current = root;
    for (const part of file.split("/")) {
      current = path.join(current, part);
      const stat = fs.lstatSync(current, { throwIfNoEntry: false });
      if (stat?.isSymbolicLink() || (stat && !stat.isDirectory() && current !== path.join(root, file))) {
        throw new Error("Periksa jalur " + file);
      }
    }
    if (!fs.existsSync(current)) files.set(file, content);
    else if (file === stackFile) {
      const original = fs.readFileSync(current, "utf8");
      const marker = /<!-- projectkit:stack -->[\s\S]*?<!-- \/projectkit:stack -->/;
      if (!marker.test(original)) throw new Error("Profil sudah diinisialisasi. Edit docs/TECH-STACK.md secara manual.");
      template = original.replace(marker, () => content.split("\n").slice(2).join("\n").trimEnd());
    }
  };
  for (const folder of folders) add(folder + "/.gitkeep", "");
  if (selected.includes("cloudflare")) add(".dev.vars.example", "# Tambahkan nama variabel Worker tanpa nilai rahasia.\n");
  add(stackFile, [
    "# Keputusan teknologi", "", description, "",
    "Profil: " + selected.join(", "), "",
    "Teknologi dan batasan: " + (details || "TBD"), "",
    "Direktori: " + folders.join(", "), "",
    "Lengkapi versi runtime, penyimpanan, target deploy, dan perintah aktual di [AGENTS.md](../AGENTS.md).",
    "Pilih skenario dari [strategi tes](TESTING.md).", "",
  ].join("\n"));
  add(".projectkit-baseline.json", baseline(root));
  return { selected, folders, files, template };
}
