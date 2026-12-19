import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { runInitProject } from "../init-project.mjs";
import { runPrepareRelease } from "../prepare-release.mjs";
import {
  compareSemver,
  isValidIsoDate,
  parseChangelog,
  runSyncVersion,
} from "../sync-version.mjs";
import { runValidateKit } from "../validate-kit.mjs";

const testDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(testDir, "../..");

function createTempDir(prefix = "projectkit-test-") {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeFixtureFile(baseDir, relPath, content) {
  const fullPath = path.join(baseDir, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, "utf8");
}

function createSyntheticBoilerplate(destDir) {
  const config = {
    version: 1,
    project: {
      name: "{{PROJECT_NAME}}",
      slug: "projectkit",
      repositoryUrl: "{{REPO_URL}}",
    },
    validation: {
      requiredFiles: [
        "README.md",
        "README.id.md",
        "PRD.md",
        "DESIGN.md",
        "CHANGELOG.md",
        "AGENTS.md",
        "CONTRIBUTING.md",
        "SECURITY.md",
        "LICENSE",
        "docs/RELEASE-CHECKLIST.md",
        "docs/adr/README.md",
        "docs/adr/0000-template.md",
        "docs/planning/README.md",
        "docs/planning/BACKLOG.md",
        "docs/planning/sprints/00-template.md",
        "docs/RUNBOOK.md",
        ".github/pull_request_template.md",
      ],
      headingRules: {
        "README.md": ["^#\\s+.+"],
        "README.id.md": ["^#\\s+.+"],
        "PRD.md": [
          "^#\\s+PRD\\b",
          "^##\\s+.*(Kebutuhan fungsional|Functional requirements)",
          "^##\\s+.*(Metrik keberhasilan|Success metrics)",
        ],
        "DESIGN.md": [
          "^#\\s+Design\\b",
          "^##\\s+.*(Arsitektur sistem|System architecture)",
          "^##\\s+.*(Keamanan dan privasi|Security and privacy)",
        ],
        "CHANGELOG.md": ["^#\\s+Changelog\\b", "^##\\s+\\[Unreleased\\]"],
        "AGENTS.md": [
          "^#\\s+AGENTS",
          "^##\\s+.*(Perintah kerja|Commands)",
          "^##\\s+.*(Batas kerja|Boundaries)",
        ],
        "CONTRIBUTING.md": ["^#\\s+"],
        "SECURITY.md": ["^#\\s+"],
        "docs/RELEASE-CHECKLIST.md": ["^#\\s+"],
        "docs/adr/0000-template.md": ["^#\\s+ADR-0000"],
        "docs/planning/README.md": ["^#\\s+"],
        "docs/planning/BACKLOG.md": ["^#\\s+"],
        "docs/planning/sprints/00-template.md": ["^#\\s+Sprint"],
        "docs/RUNBOOK.md": ["^#\\s+"],
      },
      placeholderScanFiles: [
        "README.md",
        "README.id.md",
        "PRD.md",
        "DESIGN.md",
        "AGENTS.md",
        "SECURITY.md",
        "LICENSE",
        "docs/planning/BACKLOG.md",
        "docs/RUNBOOK.md",
        "kit.config.json",
      ],
      criticalPlaceholders: [
        "{{PROJECT_NAME}}",
        "{{SECURITY_CONTACT}}",
        "{{REPO_URL}}",
        "{{COPYRIGHT_HOLDER}}",
        "{{YEAR}}",
      ],
      secretScan: {
        enabled: true,
        ignoredDirectories: [
          ".git",
          "node_modules",
          "dist",
          "build",
          "coverage",
          ".next",
          ".turbo",
        ],
        ignoredPaths: ["scripts/validate-kit.mjs", "scripts/__tests__"],
      },
    },
    versionSync: {
      enabled: true,
      changelog: "CHANGELOG.md",
      syncLockfile: true,
      ignoredDirectories: [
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
      ],
      ignoredPaths: [],
    },
  };

  writeFixtureFile(destDir, "kit.config.json", `${JSON.stringify(config, null, 2)}\n`);
  writeFixtureFile(
    destDir,
    "package.json",
    `${JSON.stringify({ name: "projectkit", version: "0.1.0", private: true }, null, 2)}\n`,
  );
  writeFixtureFile(
    destDir,
    "README.md",
    "# {{PROJECT_NAME}}\n\n[Bahasa Indonesia](README.id.md)\n\n{{PROJECT_DESCRIPTION}}\n",
  );
  writeFixtureFile(
    destDir,
    "README.id.md",
    "# {{PROJECT_NAME}}\n\n[English](README.md)\n\n{{PROJECT_DESCRIPTION}}\n",
  );
  writeFixtureFile(
    destDir,
    "PRD.md",
    "# PRD — {{PROJECT_NAME}}\n\nTerakhir diperbarui: {{YYYY-MM-DD}}\nPemilik: TBD\n\n## 7. Kebutuhan fungsional\n\n{{FR}}\n\n## 9. Metrik keberhasilan\n\nTBD\n",
  );
  writeFixtureFile(
    destDir,
    "DESIGN.md",
    "# Design — {{PROJECT_NAME}}\n\nTerakhir diperbarui: {{YYYY-MM-DD}}\n\n## 5. Arsitektur sistem\n\n{{Arch}}\n\n## 9. Keamanan dan privasi\n\n{{Sec}}\n",
  );
  writeFixtureFile(
    destDir,
    "AGENTS.md",
    "# AGENTS.md — {{PROJECT_NAME}}\n\n## Perintah kerja\n\n`npm run kit:check`\n\n## Batas kerja (Boundaries)\n\n{{Rules}}\n",
  );
  writeFixtureFile(destDir, "CONTRIBUTING.md", "# Panduan Kontribusi\n\nOK\n");
  writeFixtureFile(
    destDir,
    "SECURITY.md",
    "# Kebijakan Keamanan\n\nKontak: **{{SECURITY_CONTACT}}**\n",
  );
  writeFixtureFile(
    destDir,
    "LICENSE",
    "MIT License\n\nCopyright (c) {{YEAR}} {{COPYRIGHT_HOLDER}}\n",
  );
  writeFixtureFile(
    destDir,
    "CHANGELOG.md",
    "# Changelog\n\n## [Unreleased]\n\n## [0.1.0] - 2026-09-25\n\n### Added\n\n- Init.\n",
  );
  writeFixtureFile(destDir, "docs/RELEASE-CHECKLIST.md", "# Checklist Rilis\n\nOK\n");
  writeFixtureFile(
    destDir,
    "docs/RUNBOOK.md",
    "# Runbook Operasional — {{PROJECT_NAME}}\n\nKontak: {{SECURITY_CONTACT}}\n",
  );
  writeFixtureFile(destDir, "docs/adr/README.md", "# ADR\n\nOK\n");
  writeFixtureFile(destDir, "docs/adr/0000-template.md", "# ADR-0000 — {{Judul}}\n");
  writeFixtureFile(
    destDir,
    "docs/planning/README.md",
    "# Perencanaan Sprint & Backlog\n\nOK\n",
  );
  writeFixtureFile(
    destDir,
    "docs/planning/BACKLOG.md",
    "# Product Backlog — {{PROJECT_NAME}}\n\n| Terakhir diperbarui | {{YYYY-MM-DD}} |\n| Pemilik | TBD |\n\n{{Item}}\n",
  );
  writeFixtureFile(
    destDir,
    "docs/planning/sprints/00-template.md",
    "# Sprint 00 — {{Judul}}\n",
  );
  writeFixtureFile(destDir, ".github/pull_request_template.md", "## Ringkasan\n");
  writeFixtureFile(
    destDir,
    ".github/ISSUE_TEMPLATE/config.yml",
    "blank_issues_enabled: false\ncontact_links:\n  - name: Security\n    url: {{REPO_URL}}/security/advisories/new\n    about: SECURITY.md\n",
  );
}

function runCli(scriptRelPath, args, cwd = repoRoot) {
  return spawnSync(process.execPath, [path.join(repoRoot, scriptRelPath), ...args], {
    cwd,
    encoding: "utf8",
  });
}

test("workspace sanity: current repository passes default validate-kit and sync-version --check", () => {
  const valRes = runValidateKit({ rootDir: repoRoot });
  assert.equal(valRes.exitCode, 0, valRes.errors.join("\n"));

  const syncRes = runSyncVersion({ rootDir: repoRoot, mode: "check" });
  assert.equal(syncRes.exitCode, 0, syncRes.errors.join("\n"));
});

test("validate-kit: boilerplate fixture passes default mode and fails --strict", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);

    const defaultRes = runValidateKit({ rootDir: tmpDir });
    assert.equal(defaultRes.exitCode, 0, defaultRes.errors.join("\n"));
    assert.ok(defaultRes.warnings.length > 0);

    const strictRes = runValidateKit({ rootDir: tmpDir, strict: true });
    assert.equal(strictRes.exitCode, 1);
    assert.match(strictRes.errors.join("\n"), /--strict/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("validate-kit: adapted project with English/reordered headings passes --strict, fails --no-tbd if TBD remains", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);
    const initRes = runInitProject({
      rootDir: tmpDir,
      name: "Acme Billing",
      slug: "acme-billing",
      description: "Sistem penagihan otomatis.",
      repo: "https://github.com/acme/billing",
      securityContact: "security@acme.test",
      copyrightHolder: "Acme Corp",
      date: "2026-11-27",
    });
    assert.equal(initRes.exitCode, 0, initRes.errors.join("\n"));

    for (const rel of [
      "PRD.md",
      "DESIGN.md",
      "AGENTS.md",
      "docs/RUNBOOK.md",
      "docs/planning/BACKLOG.md",
    ]) {
      const p = path.join(tmpDir, rel);
      const raw = fs.readFileSync(p, "utf8");
      const cleaned = raw.replace(/\{\{[^{}\n]+\}\}/g, "Terisi");
      fs.writeFileSync(p, cleaned, "utf8");
    }

    fs.writeFileSync(
      path.join(tmpDir, "PRD.md"),
      "# PRD — Acme Billing\n\nPemilik: TBD\n\n## 1. Functional requirements\n\n- FR-001\n\n## 2. Success metrics\n\n- M-01\n",
      "utf8",
    );
    fs.writeFileSync(
      path.join(tmpDir, "DESIGN.md"),
      "# Design — Acme Billing\n\n## 1. System architecture\n\nOK\n\n## 2. Security and privacy\n\nOK\n",
      "utf8",
    );

    for (const readmeName of ["README.md", "README.id.md"]) {
      fs.appendFileSync(
        path.join(tmpDir, readmeName),
        "\nContoh inline `{{NOT_A_PLACEHOLDER}}`.\n\n```md\n{{ALSO_IGNORED}}\n```\n",
        "utf8",
      );
    }

    const strictPass = runValidateKit({ rootDir: tmpDir, strict: true });
    assert.equal(strictPass.exitCode, 0, strictPass.errors.join("\n"));

    const noTbdFail = runValidateKit({
      rootDir: tmpDir,
      strict: true,
      noTbd: true,
    });
    assert.equal(noTbdFail.exitCode, 1);
    assert.match(noTbdFail.errors.join("\n"), /--no-tbd/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("validate-kit: secret scan detects private key header and unknown CLI flag exits 2", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);
    const pemStart = ["-----BEGIN", " RSA ", "PRIVATE KEY-----"].join("");
    fs.writeFileSync(path.join(tmpDir, "leak.txt"), `${pemStart}\nabc\n`, "utf8");

    const res = runValidateKit({ rootDir: tmpDir });
    assert.equal(res.exitCode, 1);
    assert.match(res.errors.join("\n"), /Private Key PEM/);
    assert.match(res.errors.join("\n"), /leak\.txt:1/);

    const cliErr = runCli("scripts/validate-kit.mjs", ["--bogus"]);
    assert.equal(cliErr.status, 2);

    const cliHelp = runCli("scripts/validate-kit.mjs", ["--help"]);
    assert.equal(cliHelp.status, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("validate-kit: detects GitHub token, AWS key, and handles invalid headingRules regex gracefully", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);

    const ghToken = ["ghp", "_", "a".repeat(36)].join("");
    const awsKey = ["AK", "IA", "0".repeat(16)].join("");
    writeFixtureFile(tmpDir, "secrets.env.bak", `TOKEN=${ghToken}\nAWS=${awsKey}\n`);

    const cfgPath = path.join(tmpDir, "kit.config.json");
    const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
    cfg.validation.headingRules["README.md"] = ["[invalid-regex"];
    fs.writeFileSync(cfgPath, `${JSON.stringify(cfg, null, 2)}\n`, "utf8");

    const res = runValidateKit({ rootDir: tmpDir });
    assert.equal(res.exitCode, 1);
    const errText = res.errors.join("\n");
    assert.match(errText, /GitHub Token/);
    assert.match(errText, /AWS Access Key ID/);
    assert.match(errText, /Pola regex headingRules tidak valid/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("sync-version: syncs monorepo package.json and package-lock.json symmetrically, ignores fixtures, preserves indent", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);

    fs.writeFileSync(
      path.join(tmpDir, "CHANGELOG.md"),
      "# Changelog\n\n## [Unreleased]\n\n## [1.2.3] - 2026-11-27\n\n### Added\n\n- Rilis.\n",
      "utf8",
    );

    fs.mkdirSync(path.join(tmpDir, "packages/app"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, "packages/app/package.json"),
      '{\n    "name": "@acme/app",\n    "version": "0.1.0"\n}\n',
      "utf8",
    );

    fs.mkdirSync(path.join(tmpDir, "fixtures/demo"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, "fixtures/demo/package.json"),
      '{"name":"demo","version":"9.9.9"}\n',
      "utf8",
    );
    fs.mkdirSync(path.join(tmpDir, "examples/sample"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, "examples/sample/package.json"),
      '{"name":"sample","version":"8.8.8"}\n',
      "utf8",
    );

    fs.writeFileSync(
      path.join(tmpDir, "package-lock.json"),
      `${JSON.stringify(
        {
          name: "projectkit",
          version: "0.1.0",
          lockfileVersion: 3,
          packages: {
            "": { name: "projectkit", version: "0.1.0" },
            "packages/app": { name: "@acme/app", version: "0.1.0" },
          },
        },
        null,
        2,
      )}\n`,
      "utf8",
    );

    const checkBefore = runSyncVersion({ rootDir: tmpDir, mode: "check" });
    assert.equal(checkBefore.exitCode, 1);
    assert.match(checkBefore.errors.join("\n"), /package\.json/);
    assert.match(checkBefore.errors.join("\n"), /packages\/app\/package\.json/);
    assert.match(checkBefore.errors.join("\n"), /package-lock\.json/);

    const writeRes = runSyncVersion({ rootDir: tmpDir, mode: "write" });
    assert.equal(writeRes.exitCode, 0, writeRes.errors.join("\n"));

    const appPkgRaw = fs.readFileSync(
      path.join(tmpDir, "packages/app/package.json"),
      "utf8",
    );
    assert.match(appPkgRaw, /\n    "version": "1\.2\.3"/);

    const lock = JSON.parse(
      fs.readFileSync(path.join(tmpDir, "package-lock.json"), "utf8"),
    );
    assert.equal(lock.version, "1.2.3");
    assert.equal(lock.packages[""].version, "1.2.3");
    assert.equal(lock.packages["packages/app"].version, "1.2.3");

    assert.equal(
      JSON.parse(fs.readFileSync(path.join(tmpDir, "fixtures/demo/package.json"), "utf8"))
        .version,
      "9.9.9",
    );

    const checkAfter = runSyncVersion({ rootDir: tmpDir, mode: "check" });
    assert.equal(checkAfter.exitCode, 0, checkAfter.errors.join("\n"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("sync-version: strict changelog parser, SemVer ordering, [YANKED], and edge cases", () => {
  assert.equal(isValidIsoDate("2026-02-28"), true);
  assert.equal(isValidIsoDate("2026-02-31"), false);
  assert.ok(compareSemver("1.0.0", "1.0.0-alpha.1") > 0);
  assert.ok(compareSemver("1.0.0-beta", "1.0.0-alpha.1") > 0);

  assert.ok(parseChangelog("## [01.02.03] - 2026-11-27").errors.length > 0);
  assert.ok(parseChangelog("## [1.0.0-..] - 2026-11-27").errors.length > 0);
  assert.ok(parseChangelog("## [v1.0.0] - 2026-11-27").errors.length > 0);
  assert.ok(parseChangelog("## [1.0.0] - 2026-02-31").errors.length > 0);

  assert.ok(
    parseChangelog("## [1.0.0] - 2026-11-27\n## [Unreleased]").errors.length > 0,
  );
  assert.ok(
    parseChangelog("## [Unreleased]\n## [Unreleased]\n## [1.0.0] - 2026-11-27").errors
      .length > 0,
  );

  assert.ok(
    parseChangelog("## [Unreleased]\n## [1.0.0] - 2026-11-27\n## [1.0.0] - 2026-11-26")
      .errors.length > 0,
  );
  assert.ok(
    parseChangelog("## [Unreleased]\n## [1.0.0] - 2026-11-26\n## [1.1.0] - 2026-11-27")
      .errors.length > 0,
  );

  const withCodeBlock = parseChangelog(
    "# Changelog\n\n```markdown\n## [9.9.9] - 2099-01-01\n```\n\n## [Unreleased]\n\n## [0.2.0] - 2026-11-27\n",
  );
  assert.equal(withCodeBlock.errors.length, 0);
  assert.equal(withCodeBlock.canonicalVersion, "0.2.0");

  const yankedTop = parseChangelog(
    "## [Unreleased]\n## [0.3.0] - 2026-11-27 [YANKED]\n## [0.2.0] - 2026-11-20\n",
  );
  assert.equal(yankedTop.errors.length, 0);
  assert.equal(yankedTop.canonicalVersion, "0.2.0");
  assert.equal(yankedTop.warnings.length, 1);

  const allYanked = parseChangelog(
    "## [Unreleased]\n## [0.3.0] - 2026-11-27 [YANKED]\n",
  );
  assert.ok(allYanked.errors.length > 0);

  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);
    fs.writeFileSync(
      path.join(tmpDir, "package.json"),
      '{"name":"no-version","private":true}\n',
      "utf8",
    );
    const noVerRes = runSyncVersion({ rootDir: tmpDir, mode: "check" });
    assert.equal(noVerRes.exitCode, 1);

    const cfg = JSON.parse(fs.readFileSync(path.join(tmpDir, "kit.config.json"), "utf8"));
    cfg.versionSync.enabled = false;
    fs.writeFileSync(
      path.join(tmpDir, "kit.config.json"),
      `${JSON.stringify(cfg, null, 2)}\n`,
      "utf8",
    );
    const disabledRes = runSyncVersion({ rootDir: tmpDir, mode: "check" });
    assert.equal(disabledRes.exitCode, 0);

    const cliErr = runCli("scripts/sync-version.mjs", ["--unknown"]);
    assert.equal(cliErr.status, 2);

    const cliConflict = runCli("scripts/sync-version.mjs", ["--check", "--write"]);
    assert.equal(cliConflict.status, 2);

    const cliHelp = runCli("scripts/sync-version.mjs", ["--help"]);
    assert.equal(cliHelp.status, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("prepare-release: CLI previews and synchronizes changelog, workspaces, and lockfile", (t) => {
  const rootDir = createTempDir();
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const changelog = [
    "# Changelog",
    "",
    "```markdown",
    "## [Unreleased]",
    "```",
    "",
    "## [Unreleased]",
    "",
    "### Added",
    "",
    "- Verifikasi proyek.",
    "",
    "```markdown",
    "## Example heading",
    "```",
    "",
    "## [0.1.0] - 2026-11-27",
    "",
    "- Rilis awal.",
    "",
    "[Unreleased]: https://github.com/example/project/compare/v0.1.0...HEAD",
    "[0.1.0]: https://github.com/example/project/releases/tag/v0.1.0",
    "",
  ].join("\r\n");
  const files = {
    "CHANGELOG.md": changelog,
    "package.json": '{"name":"demo","version":"0.1.0"}\n',
    "packages/app/package.json": '{"name":"app","version":"0.1.0"}\n',
    "package-lock.json": JSON.stringify({
      version: "0.1.0",
      packages: {
        "": { version: "0.1.0" },
        "packages/app": { version: "0.1.0" },
        "node_modules/lib": { version: "1.2.3" },
      },
    }),
  };
  for (const [file, content] of Object.entries(files)) writeFixtureFile(rootDir, file, content);
  const read = (file) => fs.readFileSync(path.join(rootDir, file), "utf8");
  const args = ["minor", "--root", rootDir, "--date", "2026-11-29"];
  const preview = runCli("scripts/prepare-release.mjs", [...args, "--dry-run"]);
  assert.equal(preview.status, 0, preview.stderr);
  assert.match(preview.stdout, /RENCANA CHANGELOG\.md -> 0\.2\.0/);
  for (const [file, content] of Object.entries(files)) assert.equal(read(file), content);

  const result = runCli("scripts/prepare-release.mjs", args);
  assert.equal(result.status, 0, result.stderr);
  const prepared = read("CHANGELOG.md");
  assert.match(prepared, /## \[Unreleased\]\r\n\r\n## \[0\.2\.0\] - 2026-11-29\r\n\r\n### Added/);
  assert.match(prepared, /## Example heading/);
  assert.match(prepared, /\[0\.2\.0\]: https:\/\/github\.com\/example\/project\/compare\/v0\.1\.0\.\.\.v0\.2\.0/);
  assert.match(prepared, /\[unreleased\]: .*\/compare\/v0\.2\.0\.\.\.HEAD/);
  assert.equal(JSON.parse(read("package-lock.json")).packages["node_modules/lib"].version, "1.2.3");
  assert.equal(runSyncVersion({ rootDir, mode: "check" }).changelog.canonicalVersion, "0.2.0");
  const retry = runCli("scripts/prepare-release.mjs", args);
  assert.equal(retry.status, 1);
  assert.match(retry.stderr, /Isi ## \[Unreleased\]/);
  assert.equal(read("CHANGELOG.md"), prepared);
});

test("prepare-release: rejects drift, invalid input, and concurrent writes", (t) => {
  const rootDir = createTempDir();
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const changelog = [
    "## [Unreleased]",
    "",
    "- Rilis kandidat.",
    "",
    "## [1.2.4] - 2026-11-28 [YANKED]",
    "",
    "## [1.2.3] - 2026-11-27",
    "",
  ].join("\n");
  writeFixtureFile(rootDir, "kit.config.json", '{"versionSync":{"changelog":"HISTORY.md"}}');
  writeFixtureFile(rootDir, "HISTORY.md", changelog);
  writeFixtureFile(rootDir, "package.json", '{"version":"1.0.0"}');
  const options = { rootDir, target: "1.2.5-rc.1", date: "2026-11-29" };
  assert.match(runPrepareRelease(options).errors.join("\n"), /BEDA package\.json/);
  assert.equal(runPrepareRelease({ ...options, target: "01.02.05" }).exitCode, 2);
  assert.equal(runPrepareRelease({ ...options, date: "2026-02-30" }).exitCode, 2);

  writeFixtureFile(rootDir, "package.json", '{"version":"1.2.3"}');
  assert.match(runPrepareRelease({ ...options, target: "1.2.4" }).errors[0], /lebih tinggi dari 1\.2\.4/);
  writeFixtureFile(rootDir, "package-lock.json", "{");
  assert.match(runPrepareRelease(options).errors[0], /JSON tidak valid: package-lock\.json/);
  writeFixtureFile(rootDir, "package-lock.json", '{"version":"1.2.3"}');
  writeFixtureFile(rootDir, ".projectkit-version.lock", "");
  assert.match(runPrepareRelease(options).errors[0], /Sinkronisasi terkunci/);
  assert.equal(fs.readFileSync(path.join(rootDir, "HISTORY.md"), "utf8"), changelog);
  assert.equal(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"), '{"version":"1.2.3"}');

  fs.unlinkSync(path.join(rootDir, ".projectkit-version.lock"));
  assert.equal(runPrepareRelease(options).exitCode, 0);
  assert.equal(runSyncVersion({ rootDir, mode: "check" }).changelog.canonicalVersion, "1.2.5-rc.1");
});

test("prepare-release: restores manifests when a staged changelog write fails", (t) => {
  const rootDir = createTempDir();
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const changelog = "## [Unreleased]\n\n- Perbaikan.\n\n## [1.0.0] - 2026-11-27\n";
  const manifest = '{"version":"1.0.0"}';
  writeFixtureFile(rootDir, "CHANGELOG.md", changelog);
  writeFixtureFile(rootDir, "package.json", manifest);
  writeFixtureFile(rootDir, "package-lock.json", manifest);

  const renameSync = fs.renameSync;
  const rename = t.mock.method(fs, "renameSync", (source, target) => {
    if (target === path.join(rootDir, "CHANGELOG.md")) throw new Error("Izin penulisan berubah");
    return renameSync(source, target);
  });

  const options = { rootDir, target: "patch", date: "2026-11-29" };
  const failure = runPrepareRelease(options);
  assert.equal(failure.exitCode, 1);
  assert.match(failure.errors[0], /Izin penulisan berubah/);
  assert.equal(fs.readFileSync(path.join(rootDir, "CHANGELOG.md"), "utf8"), changelog);
  assert.equal(fs.readFileSync(path.join(rootDir, "package.json"), "utf8"), manifest);
  assert.equal(fs.readFileSync(path.join(rootDir, "package-lock.json"), "utf8"), manifest);
  assert.deepEqual(fs.readdirSync(rootDir).sort(), ["CHANGELOG.md", "package-lock.json", "package.json"]);

  rename.mock.restore();
  assert.equal(runPrepareRelease(options).exitCode, 0);
});

test("STATUS: initialize once, preserve notes and reject missing sections", (t) => {
  const rootDir = createTempDir();
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  createSyntheticBoilerplate(rootDir);
  const configPath = path.join(rootDir, "kit.config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const { validation } = JSON.parse(fs.readFileSync(path.join(repoRoot, "kit.config.json"), "utf8"));
  config.validation.headingRules["STATUS.md"] = validation.headingRules["STATUS.md"];
  config.validation.requiredFiles.push("STATUS.md");
  fs.writeFileSync(configPath, JSON.stringify(config));
  const file = path.join(rootDir, "STATUS.md");
  const read = () => fs.readFileSync(file, "utf8");
  fs.writeFileSync(file, "# Status — ProjectKit\n<!-- projectkit:initial-status -->\nOld\n<!-- /projectkit:initial-status -->\nNotes");
  const options = { rootDir, name: "Demo", date: "2026-12-19" };
  const before = read();
  runInitProject({ ...options, dryRun: true });
  assert.equal(read(), before);
  assert.equal(runInitProject(options).exitCode, 0);
  assert.match(read(), /^# Status — Demo[\s\S]*2026-12-19/);
  assert.ok(read().endsWith("Notes"));
  assert.equal(runValidateKit({ rootDir }).exitCode, 0);
  fs.appendFileSync(file, " updated");
  const saved = read();
  assert.equal(runInitProject({ ...options, date: "2026-12-20" }).exitCode, 0);
  assert.equal(read(), saved);
  fs.writeFileSync(file, saved.replace("## Kendala", ""));
  assert.match(runValidateKit({ rootDir }).errors.join("\n"), /STATUS\.md/);
});

test("init-project: dry-run makes no edits, full run bootstraps project cleanly", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);
    const readmeBefore = fs.readFileSync(path.join(tmpDir, "README.md"), "utf8");

    const dryRes = runInitProject({
      rootDir: tmpDir,
      name: "Acme Billing",
      dryRun: true,
    });
    assert.equal(dryRes.exitCode, 0);
    assert.equal(
      fs.readFileSync(path.join(tmpDir, "README.md"), "utf8"),
      readmeBefore,
    );

    const initRes = runInitProject({
      rootDir: tmpDir,
      name: "Acme Billing",
      slug: "acme-billing",
      description: "Sistem penagihan",
      repo: "https://github.com/acme/billing",
      securityContact: "security@acme.test",
      copyrightHolder: "Acme Corp",
      date: "2026-11-27",
    });
    assert.equal(initRes.exitCode, 0, initRes.errors.join("\n"));

    const pkg = JSON.parse(fs.readFileSync(path.join(tmpDir, "package.json"), "utf8"));
    assert.equal(pkg.name, "acme-billing");
    assert.equal(pkg.description, "Sistem penagihan");
    assert.equal(pkg.version, "0.1.0");

    const readmeEn = fs.readFileSync(path.join(tmpDir, "README.md"), "utf8");
    assert.match(readmeEn, /^# Acme Billing/m);
    assert.match(readmeEn, /Sistem penagihan/);
    assert.match(readmeEn, /README\.id\.md/);

    const readmeId = fs.readFileSync(path.join(tmpDir, "README.id.md"), "utf8");
    assert.match(readmeId, /^# Acme Billing/m);
    assert.match(readmeId, /Sistem penagihan/);
    assert.match(readmeId, /README\.md/);

    assert.match(
      fs.readFileSync(path.join(tmpDir, "LICENSE"), "utf8"),
      /Copyright \(c\) 2026 Acme Corp/,
    );
    assert.match(
      fs.readFileSync(path.join(tmpDir, "SECURITY.md"), "utf8"),
      /security@acme\.test/,
    );
    assert.match(
      fs.readFileSync(path.join(tmpDir, "CHANGELOG.md"), "utf8"),
      /## \[0\.1\.0\] - 2026-11-27/,
    );
    assert.match(
      fs.readFileSync(path.join(tmpDir, ".github/ISSUE_TEMPLATE/config.yml"), "utf8"),
      /https:\/\/github\.com\/acme\/billing\/security\/advisories\/new/,
    );
    const backlogContent = fs.readFileSync(
      path.join(tmpDir, "docs/planning/BACKLOG.md"),
      "utf8",
    );
    assert.match(backlogContent, /^# Product Backlog — Acme Billing/m);
    assert.match(backlogContent, /2026-11-27/);

    const cfg = JSON.parse(fs.readFileSync(path.join(tmpDir, "kit.config.json"), "utf8"));
    assert.equal(cfg.project.name, "Acme Billing");
    assert.equal(cfg.project.slug, "acme-billing");
    assert.equal(cfg.project.repositoryUrl, "https://github.com/acme/billing");

    const valRes = runValidateKit({ rootDir: tmpDir });
    assert.equal(valRes.exitCode, 0, valRes.errors.join("\n"));

    const syncRes = runSyncVersion({ rootDir: tmpDir, mode: "check" });
    assert.equal(syncRes.exitCode, 0, syncRes.errors.join("\n"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("init-project: handles quotes in name, --no-reset-changelog, package-lock sync, and CLI validation", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);
    writeFixtureFile(
      tmpDir,
      "CHANGELOG.md",
      "# Changelog\n\n## [Unreleased]\n\n## [0.2.0] - 2026-10-01\n\n### Added\n\n- Existing entry.\n\n[unreleased]: {{REPO_URL}}/compare/v0.2.0...HEAD\n",
    );
    writeFixtureFile(
      tmpDir,
      "package-lock.json",
      `${JSON.stringify(
        {
          name: "projectkit",
          version: "0.1.0",
          lockfileVersion: 3,
          packages: { "": { name: "projectkit", version: "0.1.0" } },
        },
        null,
        2,
      )}\n`,
    );

    const res = runInitProject({
      rootDir: tmpDir,
      name: 'Acme "Pro" Billing',
      slug: "acme-pro-billing",
      repo: "https://github.com/acme/pro",
      version: "0.2.0",
      date: "2026-11-28",
      resetChangelog: false,
    });
    assert.equal(res.exitCode, 0, res.errors.join("\n"));

    const cfg = JSON.parse(fs.readFileSync(path.join(tmpDir, "kit.config.json"), "utf8"));
    assert.equal(cfg.project.name, 'Acme "Pro" Billing');
    assert.equal(cfg.project.slug, "acme-pro-billing");

    const changelog = fs.readFileSync(path.join(tmpDir, "CHANGELOG.md"), "utf8");
    assert.match(changelog, /Existing entry\./);
    assert.match(changelog, /https:\/\/github\.com\/acme\/pro\/compare\/v0\.2\.0\.\.\.HEAD/);

    const lock = JSON.parse(
      fs.readFileSync(path.join(tmpDir, "package-lock.json"), "utf8"),
    );
    assert.equal(lock.name, "acme-pro-billing");
    assert.equal(lock.version, "0.2.0");
    assert.equal(lock.packages[""].name, "acme-pro-billing");
    assert.equal(lock.packages[""].version, "0.2.0");

    assert.equal(runInitProject({ rootDir: tmpDir, name: "" }).exitCode, 2);
    assert.equal(
      runInitProject({ rootDir: tmpDir, name: "Valid", slug: "INVALID_SLUG" }).exitCode,
      2,
    );
    assert.equal(
      runInitProject({ rootDir: tmpDir, name: "Valid", version: "01.0.0" }).exitCode,
      2,
    );
    assert.equal(
      runInitProject({ rootDir: tmpDir, name: "Valid", date: "2026-02-31" }).exitCode,
      2,
    );

    const cliErr = runCli("scripts/init-project.mjs", ["--unknown"]);
    assert.equal(cliErr.status, 2);
    const cliHelp = runCli("scripts/init-project.mjs", ["--help"]);
    assert.equal(cliHelp.status, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("init-project: replaces GitHub showcase README markers and removes boilerplate notice", () => {
  const tmpDir = createTempDir();
  try {
    createSyntheticBoilerplate(tmpDir);
    const showcaseEn = `# ProjectKit

<!-- project-description:start -->
Default showcase description.
<!-- project-description:end -->

<!-- kit-boilerplate-notice:start -->
> **Using this template?** Run \`npm run kit:init\`.
<!-- kit-boilerplate-notice:end -->

## Usage guide
`;
    const showcaseId = `# ProjectKit

<!-- project-description:start -->
Deskripsi bawaan.
<!-- project-description:end -->

<!-- kit-boilerplate-notice:start -->
> **Memakai template ini?** Jalankan \`npm run kit:init\`.
<!-- kit-boilerplate-notice:end -->

## Panduan penggunaan
`;
    writeFixtureFile(tmpDir, "README.md", showcaseEn);
    writeFixtureFile(tmpDir, "README.id.md", showcaseId);

    const dryRes = runInitProject({
      rootDir: tmpDir,
      name: "Showcase App",
      description: "Custom showcase description.",
      dryRun: true,
    });
    assert.equal(dryRes.exitCode, 0);
    assert.equal(fs.readFileSync(path.join(tmpDir, "README.md"), "utf8"), showcaseEn);

    const res = runInitProject({
      rootDir: tmpDir,
      name: "Showcase App",
      description: "Custom showcase description.",
      repo: "https://github.com/acme/showcase",
      securityContact: "sec@acme.test",
      copyrightHolder: "Acme",
      date: "2026-11-28",
    });
    assert.equal(res.exitCode, 0, res.errors.join("\n"));

    for (const fileName of ["README.md", "README.id.md"]) {
      const content = fs.readFileSync(path.join(tmpDir, fileName), "utf8");
      assert.match(content, /^# Showcase App$/m);
      assert.match(content, /Custom showcase description\./);
      assert.doesNotMatch(content, /kit-boilerplate-notice/);
      assert.doesNotMatch(content, /\n{3,}/);
    }

    const valRes = runValidateKit({ rootDir: tmpDir });
    assert.equal(valRes.exitCode, 0, valRes.errors.join("\n"));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test("validate-kit: git-aware secret scan ignores gitignored .env, rejects tracked .env, detects new secret rules, and validates config shape", (t) => {
  const tmpDir = createTempDir();
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  createSyntheticBoilerplate(tmpDir);

  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^GIT_/i.test(key)) delete env[key];
  env.GIT_CONFIG_GLOBAL = path.join(tmpDir, "unused-config");
  env.GIT_CONFIG_NOSYSTEM = "1";
  const git = (...args) => spawnSync("git", args, { cwd: tmpDir, env, encoding: "utf8" });

  writeFixtureFile(tmpDir, ".gitignore", ".env\n.dev.vars\n");
  const ghToken = ["ghp", "_", "b".repeat(36)].join("");
  writeFixtureFile(tmpDir, ".env", `TOKEN=${ghToken}\n`);
  assert.equal(git("init", "-q").status, 0);
  assert.equal(git("add", ".gitignore").status, 0);

  // Gitignored local .env with a token must NOT fail validate-kit
  const okRes = runValidateKit({ rootDir: tmpDir });
  assert.equal(okRes.exitCode, 0, okRes.errors.join("\n"));

  // Force-tracked .env must fail validate-kit
  assert.equal(git("add", "-f", ".env").status, 0);
  const trackedEnvRes = runValidateKit({ rootDir: tmpDir });
  assert.equal(trackedEnvRes.exitCode, 1);
  assert.match(trackedEnvRes.errors.join("\n"), /File environment sensitif tidak boleh di-track/);
  git("rm", "--cached", "-q", ".env");

  // New secret patterns + DB URI placeholder ignored
  const stripeKey = ["sk", "_live_", "1".repeat(24)].join("");
  const slackKey = ["xoxb", "-", "1234567890-abcdef"].join("");
  const npmKey = ["npm", "_", "z".repeat(36)].join("");
  const gitlabKey = ["glpat", "-", "x".repeat(20)].join("");
  const googleKey = ["AIza", "A".repeat(35)].join("");
  const dbReal = "postgres://admin:S3cr3tPassw0rd@db.example.test/app";
  const dbPlaceholder = "postgres://user:password@localhost/app";
  writeFixtureFile(
    tmpDir,
    "leaks.txt",
    [stripeKey, slackKey, npmKey, gitlabKey, googleKey, dbReal, dbPlaceholder].join("\n"),
  );
  const bigBuf = Buffer.alloc(520 * 1024, "a");
  fs.writeFileSync(path.join(tmpDir, "big.txt"), bigBuf);

  const cfgPath = path.join(tmpDir, "kit.config.json");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  cfg.version = 2;
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));

  const leakRes = runValidateKit({ rootDir: tmpDir });
  assert.equal(leakRes.exitCode, 1);
  const errText = leakRes.errors.join("\n");
  assert.match(errText, /Stripe Live Key/);
  assert.match(errText, /Slack Token/);
  assert.match(errText, /npm Access Token/);
  assert.match(errText, /GitLab Token/);
  assert.match(errText, /Google API Key/);
  assert.match(errText, /Database URL with Credentials/);
  assert.match(errText, /field "version" harus bernilai 1/);
  assert.ok(leakRes.warnings.some((w) => w.includes("big.txt")));
});

test("sync-version: rejects duplicate [unreleased] links, syncs subfolder lockfile and extraManifests", (t) => {
  const dup = parseChangelog(
    "# Changelog\n\n## [Unreleased]\n\n## [1.0.0] - 2026-12-01\n\n[unreleased]: https://x/a\n[unreleased]: https://x/b\n",
  );
  assert.ok(dup.errors.some((e) => /duplikat/i.test(e)));

  const tmpDir = createTempDir();
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  createSyntheticBoilerplate(tmpDir);
  writeFixtureFile(
    tmpDir,
    "CHANGELOG.md",
    "# Changelog\n\n## [Unreleased]\n\n## [2.0.0] - 2026-12-19\n\n### Added\n\n- Major.\n",
  );
  writeFixtureFile(tmpDir, "web/package.json", '{"name":"web","version":"1.0.0"}\n');
  writeFixtureFile(
    tmpDir,
    "web/package-lock.json",
    JSON.stringify({ version: "1.0.0", packages: { "": { version: "1.0.0" } } }, null, 2),
  );
  writeFixtureFile(tmpDir, "composer.json", '{"name":"acme/app","version":"1.0.0"}\n');
  writeFixtureFile(tmpDir, "Cargo.toml", '[package]\nname = "app"\nversion = "1.0.0"\n');
  writeFixtureFile(tmpDir, "pyproject.toml", '[project]\nname = "app"\nversion = "1.0.0"\n');
  writeFixtureFile(tmpDir, "src-tauri/tauri.conf.json", '{"version":"1.0.0"}\n');

  const cfgPath = path.join(tmpDir, "kit.config.json");
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  cfg.versionSync.extraManifests = [
    "composer.json",
    "Cargo.toml",
    "pyproject.toml",
    "src-tauri/tauri.conf.json",
  ];
  fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2));

  const res = runSyncVersion({ rootDir: tmpDir, mode: "write" });
  assert.equal(res.exitCode, 0, res.errors.join("\n"));
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmpDir, "web/package-lock.json"), "utf8")).version, "2.0.0");
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmpDir, "composer.json"), "utf8")).version, "2.0.0");
  assert.equal(JSON.parse(fs.readFileSync(path.join(tmpDir, "src-tauri/tauri.conf.json"), "utf8")).version, "2.0.0");
  assert.match(fs.readFileSync(path.join(tmpDir, "Cargo.toml"), "utf8"), /version = "2\.0\.0"/);
  assert.match(fs.readFileSync(path.join(tmpDir, "pyproject.toml"), "utf8"), /version = "2\.0\.0"/);
});

test("prepare-release: warns when bumping a prerelease version with patch/minor/major", (t) => {
  const tmpDir = createTempDir();
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  writeFixtureFile(
    tmpDir,
    "CHANGELOG.md",
    "## [Unreleased]\n\n- Next.\n\n## [1.2.3-rc.1] - 2026-12-19\n",
  );
  writeFixtureFile(tmpDir, "package.json", '{"version":"1.2.3-rc.1"}\n');
  const res = runPrepareRelease({ rootDir: tmpDir, target: "patch", dryRun: true });
  assert.equal(res.exitCode, 0, res.errors.join("\n"));
  assert.ok(res.warnings.some((w) => /prerelease/i.test(w)));
});

test("init-project: preserves $-patterns in README, keeps delivery markers, and writes baseline without --stack", (t) => {
  const tmpDir = createTempDir();
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  createSyntheticBoilerplate(tmpDir);
  writeFixtureFile(
    tmpDir,
    "docs/DEPLOYMENT.md",
    "# Deploy\n\n<!-- delivery:start -->\nstarter\n<!-- delivery:end -->\n",
  );
  writeFixtureFile(
    tmpDir,
    "README.md",
    "# ProjectKit\n\n<!-- project-description:start -->\nOld\n<!-- project-description:end -->\n",
  );
  const res = runInitProject({
    rootDir: tmpDir,
    name: "Price $& Co",
    description: "Costs $$50 and $'more",
    stack: "node",
    confirmPlan: true,
    release: "draft",
    platforms: "linux",
    provider: "none",
  });
  assert.equal(res.exitCode, 0, res.errors.join("\n"));
  const readme = fs.readFileSync(path.join(tmpDir, "README.md"), "utf8");
  assert.match(readme, /# Price \$& Co/);
  assert.match(readme, /Costs \$\$50 and \$'more/);
  const deployDoc = fs.readFileSync(path.join(tmpDir, "docs/DEPLOYMENT.md"), "utf8");
  assert.match(deployDoc, /<!-- delivery:start -->/);
  assert.match(deployDoc, /<!-- delivery:end -->/);

  const noStackDir = createTempDir();
  t.after(() => fs.rmSync(noStackDir, { recursive: true, force: true }));
  createSyntheticBoilerplate(noStackDir);
  assert.equal(runInitProject({ rootDir: noStackDir, name: "Meta Only" }).exitCode, 0);
  assert.ok(fs.existsSync(path.join(noStackDir, ".projectkit-baseline.json")));
});

test("init-project: full-copy cleanup removes template assets, resets skeletons, passes strict+docs, and is idempotent", (t) => {
  const copyDir = createTempDir("projectkit-fullcopy-");
  t.after(() => fs.rmSync(copyDir, { recursive: true, force: true }));
  fs.cpSync(repoRoot, copyDir, {
    recursive: true,
    filter: (src) => {
      const rel = path.relative(repoRoot, src).split(path.sep).join("/");
      return !rel.startsWith(".git/") && rel !== ".git" && !rel.startsWith("node_modules");
    },
  });

  const opts = {
    rootDir: copyDir,
    name: "Acme Portal",
    slug: "acme-portal",
    description: "Portal internal untuk tim produk.",
    stack: "node",
    tech: "Node.js 22",
    repo: "https://github.com/acme/portal",
    securityContact: "security@acme.test",
    copyrightHolder: "Acme Corp",
    date: "2026-12-19",
    confirmPlan: true,
  };

  // Dry-run reports cleanup plan without modifying or deleting files
  const dry = runInitProject({ ...opts, dryRun: true });
  assert.equal(dry.exitCode, 0, dry.errors.join("\n"));
  assert.ok(dry.cleanup.removed.includes("docs/PROJECT-KIT.md"));
  assert.ok(dry.cleanup.resetSkeleton.includes("PRD.md"));
  assert.ok(dry.cleanup.resetContent.includes("CHANGELOG.md"));
  assert.ok(dry.logs.some((l) => l.includes("menghapus aset/panduan template")));
  assert.ok(fs.existsSync(path.join(copyDir, "docs/PROJECT-KIT.md")));

  // Actual init cleans boilerplate and keeps core files intact
  const init = runInitProject(opts);
  assert.equal(init.exitCode, 0, init.errors.join("\n"));
  assert.ok(!fs.existsSync(path.join(copyDir, "docs/PROJECT-KIT.md")));
  assert.ok(!fs.existsSync(path.join(copyDir, "docs/assets")));
  assert.ok(fs.existsSync(path.join(copyDir, "kit.config.json")));
  assert.ok(fs.existsSync(path.join(copyDir, "kit.config.schema.json")));
  assert.ok(fs.existsSync(path.join(copyDir, "scripts/validate-kit.mjs")));
  assert.ok(fs.existsSync(path.join(copyDir, ".githooks/pre-commit")));
  assert.ok(fs.existsSync(path.join(copyDir, ".github/workflows/project-health.yml")));

  for (const rel of ["README.md", "README.id.md", "PRD.md", "DESIGN.md", "docs/planning/BACKLOG.md", "docs/RUNBOOK.md"]) {
    assert.ok(init.cleanup.resetSkeleton.includes(rel), `${rel} should be in resetSkeleton`);
    const content = fs.readFileSync(path.join(copyDir, rel), "utf8");
    assert.doesNotMatch(content, /\{\{[^{}\n]+\}\}/, `${rel} should have no remaining placeholders`);
  }

  const strictCheck = runValidateKit({ rootDir: copyDir, strict: true });
  assert.equal(strictCheck.exitCode, 0, strictCheck.errors.join("\n"));

  const versionCheck = runSyncVersion({ rootDir: copyDir, mode: "check" });
  assert.equal(versionCheck.exitCode, 0, versionCheck.errors.join("\n"));

  const docsCheck = spawnSync(process.execPath, ["scripts/workspace.mjs", "check"], {
    cwd: copyDir,
    encoding: "utf8",
  });
  assert.equal(docsCheck.status, 0, docsCheck.stderr || docsCheck.stdout);

  // Idempotency: customized docs must not be overwritten on subsequent init
  const customPrd = "# PRD — Custom\n\n## 5. Kebutuhan fungsional\n\nFR-1\n\n## 7. Metrik keberhasilan\n\nM-1\n";
  fs.writeFileSync(path.join(copyDir, "PRD.md"), customPrd, "utf8");
  const second = runInitProject({
    rootDir: copyDir,
    name: "Renamed",
    description: opts.description,
    resetChangelog: false,
  });
  assert.equal(second.exitCode, 0, second.errors.join("\n"));
  assert.equal(fs.readFileSync(path.join(copyDir, "PRD.md"), "utf8"), customPrd);
  assert.equal(second.cleanup.resetSkeleton.includes("PRD.md"), false);
});

test("init-project: --keep-template-assets preserves boilerplate guide and assets, and ignores custom asset files", (t) => {
  const keepDir = createTempDir("projectkit-keep-");
  t.after(() => fs.rmSync(keepDir, { recursive: true, force: true }));
  writeFixtureFile(keepDir, "docs/PROJECT-KIT.md", "# Guide\n");
  writeFixtureFile(keepDir, "docs/assets/logo.svg", "<svg/>\n");
  writeFixtureFile(keepDir, "docs/assets/custom.svg", "<svg>custom</svg>\n");
  writeFixtureFile(keepDir, "AGENTS.md", "# AGENTS\n- `docs/`: panduan ([PROJECT-KIT.md](docs/PROJECT-KIT.md)), dan aset visual (`docs/assets/`)\n");
  writeFixtureFile(keepDir, "kit.config.json", '{"version":1,"project":{}}\n');
  writeFixtureFile(keepDir, "package.json", '{"name":"projectkit","version":"0.1.0"}\n');

  const res = runInitProject({
    rootDir: keepDir,
    name: "Keep Assets App",
    keepTemplateAssets: true,
  });
  assert.equal(res.exitCode, 0, res.errors.join("\n"));
  assert.deepEqual(res.cleanup.removed, []);
  assert.ok(fs.existsSync(path.join(keepDir, "docs/PROJECT-KIT.md")));
  assert.ok(fs.existsSync(path.join(keepDir, "docs/assets/logo.svg")));
  assert.ok(fs.existsSync(path.join(keepDir, "docs/assets/custom.svg")));

  // Without flag, only template files are removed; custom.svg and non-empty docs/assets stay
  const cleanRes = runInitProject({
    rootDir: keepDir,
    name: "Keep Assets App",
  });
  assert.equal(cleanRes.exitCode, 0, cleanRes.errors.join("\n"));
  assert.ok(!fs.existsSync(path.join(keepDir, "docs/PROJECT-KIT.md")));
  assert.ok(!fs.existsSync(path.join(keepDir, "docs/assets/logo.svg")));
  assert.ok(fs.existsSync(path.join(keepDir, "docs/assets/custom.svg")));
});
