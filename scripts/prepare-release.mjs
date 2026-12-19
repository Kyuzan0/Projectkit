import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  compareSemver,
  getLocalIsoDate,
  isReleaseVersion,
  isValidIsoDate,
  runSyncVersion,
  stripFencedCodeBlocks,
} from "./sync-version.mjs";

const defaultRootDir = fileURLToPath(new URL("../", import.meta.url));
const bumpParts = ["major", "minor", "patch"];

function getNextVersion(current, target) {
  const bumpIndex = bumpParts.indexOf(target);
  if (bumpIndex === -1) return target;
  const parts = current.split("-")[0].split(".").map(BigInt);
  parts[bumpIndex] += 1n;
  return parts.map((part, index) => index > bumpIndex ? 0n : part).join(".");
}

function prepareChangelog(changelog, version, date, commitNote) {
  const { content, unreleasedLine, canonicalVersion } = changelog;
  if (unreleasedLine < 1) throw new Error(`Tambahkan ## [Unreleased] di ${changelog.name}.`);

  const eol = content.includes("\r\n") ? "\r\n" : "\n";
  const lines = content.split(/\r?\n/);
  const headings = stripFencedCodeBlocks(content).split("\n");
  const nextHeading = headings.findIndex((line, index) => index >= unreleasedLine && /^##\s/.test(line));
  const end = nextHeading === -1 ? lines.length : nextHeading;
  let notes = lines.slice(unreleasedLine, end).join(eol)
    .replace(/^(?:[ \t]*\r?\n)+|(?:\r?\n[ \t]*)+$/g, "");
  const meaningfulNotes = notes
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^[ \t]*#{3,6} .+$/gm, "")
    .trim();
  if (meaningfulNotes === "" && commitNote) notes = commitNote;
  else if (meaningfulNotes === "") throw new Error("Isi ## [Unreleased] dengan catatan rilis.");

  lines.splice(unreleasedLine, end - unreleasedLine, "", `## [${version}] - ${date}`, "", ...notes.split(/\r?\n/), "");

  // Pertahankan format tautan perbandingan yang dihasilkan kit:init.
  const visible = stripFencedCodeBlocks(lines.join(eol)).split("\n");
  const unreleasedLink = /^\[unreleased\]:\s+(\S+)\/compare\/v[^\s]+\.\.\.HEAD\s*$/i;
  const linkIndex = visible.findIndex((line) => unreleasedLink.test(line));
  if (linkIndex !== -1) {
    const [, base] = unreleasedLink.exec(visible[linkIndex]);
    lines[linkIndex] = `[unreleased]: ${base}/compare/v${version}...HEAD`;
    const releaseLink = `[${version}]: ${base}/compare/v${canonicalVersion}...v${version}`;
    const existingLink = visible.findIndex((line) => line.startsWith(`[${version}]:`));
    if (existingLink === -1) lines.splice(linkIndex + 1, 0, releaseLink);
    else lines[existingLink] = releaseLink;
  }
  return lines.join(eol);
}

export function runPrepareRelease({ target, date, dryRun, rootDir = defaultRootDir, commitNote, beforeWrite, afterWrite }) {
  const releaseDate = date ?? getLocalIsoDate();
  if (!bumpParts.includes(target) && !isReleaseVersion(target)) {
    return { exitCode: 2, errors: ["Gunakan patch, minor, major, atau versi SemVer eksplisit."] };
  }
  if (!isValidIsoDate(releaseDate)) {
    return { exitCode: 2, errors: ["Gunakan tanggal valid dalam format YYYY-MM-DD."] };
  }

  try {
    const current = runSyncVersion({ rootDir, mode: "check" });
    if (current.exitCode !== 0) return current;
    const { changelog } = current;
    if (!changelog) {
      return { exitCode: 1, errors: ["Sinkronisasi versi dinonaktifkan. Gunakan prosedur rilis stack proyek."] };
    }

    const highestVersion = changelog.releases[0].version;
    const version = getNextVersion(highestVersion, target);
    const extraWarnings = [];
    if (highestVersion.includes("-") && bumpParts.includes(target)) {
      extraWarnings.push(
        `Peringatan: menaikkan versi prerelease [${highestVersion}] dengan '${target}' akan melompati versi stabil yang sepadan; gunakan versi SemVer eksplisit bila ingin mempromosikannya.`,
      );
    }
    if (compareSemver(version, highestVersion) <= 0) {
      return { exitCode: 1, errors: [`Versi baru harus lebih tinggi dari ${highestVersion}.`] };
    }

    const result = runSyncVersion({
      rootDir,
      mode: "write",
      dryRun,
      beforeWrite,
      afterWrite,
      changelogUpdate: {
        original: changelog.content,
        next: prepareChangelog(changelog, version, releaseDate, commitNote),
      },
    });
    if (extraWarnings.length > 0) {
      result.warnings = [...(result.warnings ?? []), ...extraWarnings];
    }
    return result;
  } catch (error) {
    return { exitCode: 1, errors: [error.message] };
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const usage = "Penggunaan: npm run release:prepare -- <patch|minor|major|versi> [--dry-run] [--date YYYY-MM-DD] [--root <dir>]";
  try {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        help: { type: "boolean", short: "h" },
        "dry-run": { type: "boolean" },
        date: { type: "string" },
        root: { type: "string" },
      },
    });

    if (values.help) {
      console.log(usage);
    } else if (positionals.length !== 1) {
      console.error(usage);
      process.exitCode = 2;
    } else {
      const result = runPrepareRelease({
        target: positionals[0],
        date: values.date,
        dryRun: values["dry-run"],
        rootDir: values.root,
      });
      for (const line of result.logs ?? []) console.log(line);
      for (const warning of result.warnings ?? []) console.warn(warning);
      for (const error of result.errors ?? []) console.error(error);
      process.exitCode = result.exitCode;
    }
  } catch (error) {
    console.error(error.message);
    console.error(usage);
    process.exitCode = 2;
  }
}
