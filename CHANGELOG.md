# Changelog

Semua perubahan penting pada proyek ini dicatat di file ini.

Format mengikuti [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) dan versi mengikuti [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

<!-- Kategori standar: Added, Changed, Deprecated, Removed, Fixed, Security -->

## [Unreleased]

## [0.1.6] - 2026-12-19

### Added

- Menambahkan mekanisme pembersihan konten bawaan ProjectKit pada `kit:init` melalui `scripts/templates.mjs` (menghapus `docs/PROJECT-KIT.md` dan aset visual `docs/assets/` kecuali `--keep-template-assets`, mereset `CHANGELOG.md` & `STATUS.md`, serta mereset `README.md`, `README.id.md`, `PRD.md`, `DESIGN.md`, `docs/planning/BACKLOG.md`, dan `docs/RUNBOOK.md` ke kerangka bersih idempoten yang lolos `kit:check:strict` dan `kit:docs`).
- Menambahkan `kit.config.schema.json` untuk validasi dan autocomplete konfigurasi kit.
- Menambahkan profil stack `go`, `python`, dan `desktop` pada `scripts/profiles.mjs`, `docs/STACK-PROFILES.md`, dan `docs/TESTING.md`.
- Menambahkan dukungan sinkronisasi `package-lock.json` di subfolder serta `versionSync.extraManifests` (`composer.json`, `Cargo.toml`, `pyproject.toml`, dan JSON lain) di `scripts/sync-version.mjs`.
- Menambahkan `SKIP_AUTO_RELEASE=1`, `AUTO_RELEASE_DRY_RUN=1`, dan `versionSync.skipCommitTypes` pada `scripts/auto-version.mjs`, serta dukungan pembacaan argumen commit di macOS dan multi-level shell parent di `scripts/commit-message.mjs`.

### Changed

- Memperluas cakupan `dependency-review.yml` untuk ekosistem `bun`, Rust (`Cargo`), dan Python (`pyproject.toml`, `requirements*.txt`, `uv.lock`).
- Memperluas `validation.placeholderScanFiles` di `kit.config.json` dan menyelaraskan `DEFAULT_CONFIG` di `scripts/validate-kit.mjs`.
- Menjadikan `scripts/update-kit.mjs` mendukung penambahan file baru dari upstream secara aman dengan rollback atomik bila penulisan gagal.

### Fixed

- Menambahkan `secrets: inherit` pada caller job `release.yml` dan `rollback.yml` serta deklarasi `on.workflow_call.secrets.DEPLOY_TOKEN` di `deploy.yml`.
- Mengubah `release.yml` agar membaca path changelog dinamis dari `kit.config.json` dan men-stage lockfile subfolder; menambahkan guard pesan jelas saat `ROLLBACK_TAG` kosong di `deploy.yml`.
- Membersihkan tautan `[unreleased]:` duplikat dan baris kosong di `CHANGELOG.md`, menambahkan deteksi duplikat di `parseChangelog()`, menyeragamkan tanggal default lokal di `prepare-release.mjs`, dan memperbaiki edge case `end === -1`.
- Memperbaiki korupsi karakter `$` di `README.md`/`README.id.md`, menjaga marker `<!-- delivery:start -->` di `docs/DEPLOYMENT.md`, menambahkan validasi input interaktif `platforms`, dan membuat `.projectkit-baseline.json` juga saat `kit:init` tanpa `--stack`.
- Membuat `pipeline.mjs bundle` idempoten saat `.kit-release` sudah ada dan memperbaiki edge case `workspace.mjs` (`package.json` tanpa `scripts`, blok kode `~~~`, pengecualian folder `docs/planning/sprints`, dan env path kustom).

### Security

- Membuat pemindaian secret di `scripts/validate-kit.mjs` sadar-Git sehingga `.env`/`.dev.vars` lokal yang di-gitignore tidak memblokir `npm run verify`, sekaligus menolak file env sensitif yang ter-track Git.
- Memperluas aturan deteksi secret (`Google API Key`, `OpenAI / Anthropic API Key`, `Stripe Live Key`, `Slack Token`, `npm Access Token`, `GitLab Token`, dan URI database berkredensial) serta menambahkan peringatan untuk file >512 KB yang dilewati.

## [0.1.5] - 2026-12-19

### Changed

- Pembaruan proyek (patch).

## [0.1.4] - 2026-12-19

### Added

- Menambahkan panduan adopsi ProjectKit untuk proyek yang sudah berjalan di [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md) serta rujukan ringkas pada blok onboarding [AGENTS.md](AGENTS.md).

### Changed

- Menetapkan [STATUS.md](STATUS.md) sebagai papan *handoff* pekerjaan aktif dengan aturan pembersihan tugas `Selesai` saat masuk versi/siklus berikutnya setelah *graduation check* (Opsi C), memperbarui [AGENTS.md](AGENTS.md), [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md), [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md), serta merampingkan [STATUS.md](STATUS.md) dan template awalnya di [scripts/init-project.mjs](scripts/init-project.mjs).

## [0.1.3] - 2026-12-18

### Added

- Konfigurasi CI/CD melalui `kit:init`, review dependency, verifikasi push dan PR, rilis draft atau publik dengan matriks platform, checksum, deploy dan rollback berbasis GitHub Environments.

## [0.1.2] - 2026-12-18

### Added

- Deteksi Conventional Commits langsung dari argumen Git di Windows dan Linux, termasuk scope, tanda `!`, dan footer breaking change pada beberapa opsi `-m`.

## [0.1.1] - 2026-12-18

### Added

- Hook Git lokal untuk menaikkan versi pada commit, sinkronisasi manifest dan lockfile, serta `kit:commit` untuk pemilihan SemVer berdasarkan Conventional Commits. Hook menolak perubahan versi yang belum di-stage dan menghindari kenaikan ganda saat rilis manual.

- Pratinjau interaktif sebelum konfirmasi, validasi ulang input, dan keputusan teknologi di `docs/TECH-STACK.md`.
- `version:print` dan daftar manifest wajib untuk rilis multi-paket. Inisialisasi tanpa reset mengikuti versi changelog.

- Profil stack dan konfirmasi saat bootstrap, setup environment lokal, pemeriksaan dokumentasi dan variabel, strategi pengujian, serta pembaruan file kit berdasarkan hash.

- Pelacakan pekerjaan di `STATUS.md`, validasi struktur, inisialisasi satu kali, dan panduan pemeriksaan berdasarkan jenis proyek.

- Menambahkan `npm run release:prepare` untuk memindahkan catatan Unreleased ke rilis SemVer baru dan menyinkronkan manifest serta lockfile, dengan dukungan pratinjau.
- Menambahkan konfigurasi kit (`kit.config.json`), skrip bootstrap (`npm run kit:init`), dan unit test bawaan (`npm run kit:test`).
- Menambahkan template `LICENSE`, `.gitattributes`, `.env.example`, `docs/PROJECT-KIT.md`, `docs/RUNBOOK.md`, `docs/adr/README.md`, `.github/CODEOWNERS`, `.github/dependabot.yml`, dan `.github/ISSUE_TEMPLATE/`.
- Menambahkan README dwibahasa: `README.md` (English) dan `README.id.md` (Bahasa Indonesia) dengan tombol pengalih bahasa EN/ID, penyelarasan tautan lintas dokumen, serta integrasi `kit:check` dan `kit:init`.
- Menambahkan aset visual repositori di `docs/assets/` (`banner.png`, `logo.svg`, `workflow-diagram.svg`, `kit-overview.svg`) serta badge metadata pada `README.md` dan `README.id.md`.
- Menambahkan modul perencanaan sprint dan backlog opsional di `docs/planning/` dengan pemisahan **Product Backlog** (`BACKLOG.md`) dan **Sprint Backlog** (`sprints/00-template.md`), beserta panduan di `docs/planning/README.md` dan integrasi `kit:check` serta `kit:init`.

### Changed

- Menyatukan verifikasi skrip, tes kit, validasi dokumen, dan sinkronisasi versi di `npm run verify` untuk penggunaan lokal dan CI.
- Menambahkan panduan adaptasi untuk CLI lintas platform dan ekstensi IDE, pemeriksaan artefak rilis, serta dokumentasi telemetri.
- Menyeragamkan sintaks placeholder ke `{{...}}`, memusatkan aturan kanonikal (keamanan, DoD, rilis), serta memperketat parser SemVer, validasi tanggal, lockfile, dan `[YANKED]` di `scripts/sync-version.mjs` dan `scripts/validate-kit.mjs`.
- Memperbarui target runtime Node.js ke `>=22` dan mem-pin commit SHA pada workflow CI.
- Menampilkan judul dan deskripsi `ProjectKit` yang bersih pada `README.md` dan `README.id.md` di GitHub dengan penanda komentar HTML agar tetap diganti otomatis oleh `npm run kit:init`.

### Fixed

- Memperbaiki false-positive deteksi placeholder dari blok kode dan mencegah kegagalan `kit:check` saat proyek mengganti judul/bahasa dokumen.
- Memperbaiki `scripts/__tests__/kit.test.mjs` agar memakai fixture terisolasi sehingga `npm run kit:test` tetap lulus pada proyek turunan setelah `npm run kit:init` dan pengisian dokumen.
- Memperbaiki penanganan karakter khusus JSON pada `kit.config.json`, dukungan `--no-reset-changelog` & `package-lock.json` di `scripts/init-project.mjs`, deteksi duplikat `## [Unreleased]` di `scripts/sync-version.mjs`, serta penanganan regex `headingRules` tidak valid di `scripts/validate-kit.mjs`.

### Security

- Menambahkan pemindaian secret dasar pada `scripts/validate-kit.mjs` dan menyelaraskan `SECURITY.md` serta `CONTRIBUTING.md`.

## [0.1.0] - 2026-09-25

### Added

- Menambahkan project kit awal: PRD, design, changelog, instruksi agent, pedoman kontribusi, kebijakan keamanan, ADR, checklist rilis, validasi kit, dan sinkronisasi versi paket.

[unreleased]: {{REPO_URL}}/compare/v0.1.6...HEAD
[0.1.6]: {{REPO_URL}}/compare/v0.1.5...v0.1.6
[0.1.5]: {{REPO_URL}}/compare/v0.1.4...v0.1.5
[0.1.4]: {{REPO_URL}}/compare/v0.1.3...v0.1.4
[0.1.3]: {{REPO_URL}}/compare/v0.1.2...v0.1.3
[0.1.2]: {{REPO_URL}}/compare/v0.1.1...v0.1.2
[0.1.1]: {{REPO_URL}}/compare/v0.1.0...v0.1.1
[0.1.0]: {{REPO_URL}}/releases/tag/v0.1.0
