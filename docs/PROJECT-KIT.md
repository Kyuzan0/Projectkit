# Panduan Bootstrap Project Kit

![Peta Arsitektur ProjectKit](assets/kit-overview.svg)

Dokumen ini memandu adaptasi boilerplate `projectkit` untuk proyek baru maupun proyek yang sudah berjalan. Setelah proyek selesai diinisialisasi, file ini dapat dipertahankan sebagai referensi atau dihapus.

## 1. Inisialisasi cepat (disarankan)

Mulai dengan [diskusi, profil stack, setup dan pembaruan](STACK-PROFILES.md). Gunakan [strategi tes](TESTING.md) untuk menentukan cakupan per modul. Contoh berikut hanya mengganti metadata tanpa memilih profil.

Jalankan perintah berikut untuk mengganti placeholder utama (`{{PROJECT_NAME}}`, `{{PROJECT_DESCRIPTION}}`, `{{REPO_URL}}`, `{{SECURITY_CONTACT}}`, `{{COPYRIGHT_HOLDER}}`, `{{YEAR}}`, `{{YYYY-MM-DD}}`) pada [README.md](../README.md), [README.id.md](../README.id.md), dokumen inti, [LICENSE](../LICENSE), [kit.config.json](../kit.config.json), dan [.github/ISSUE_TEMPLATE/config.yml](../.github/ISSUE_TEMPLATE/config.yml), sekaligus memperbarui [package.json](../package.json) serta mereset [CHANGELOG.md](../CHANGELOG.md):

```bash
npm run kit:init -- \
  --name "Nama Proyek Anda" \
  --slug "nama-proyek-anda" \
  --description "Ringkasan singkat proyek." \
  --repo "https://github.com/org/repo" \
  --security-contact "security@example.com" \
  --copyright-holder "Nama Pemilik"
```

Untuk pratinjau tanpa menulis file, tambahkan `--dry-run`. Untuk mode interaktif, jalankan `npm run kit:init` tanpa argumen.

## 2. Adopsi pada proyek yang sudah berjalan

Gunakan langkah berikut untuk menerapkan ProjectKit ke repositori eksisting tanpa menimpa kode, konfigurasi, riwayat Git, atau versi aplikasi yang sedang berjalan.

### a. Siapkan branch terpisah

Pastikan pekerjaan aktif sudah di-commit, lalu buat branch khusus sebelum menyalin file kit agar perubahan mudah ditinjau dan dibatalkan bila diperlukan:

```bash
git checkout -b chore/adopt-projectkit
```

### b. Pisahkan file salin-langsung vs wajib merge

- **Salin jika belum ada di proyek:**
  - `scripts/` (periksa dulu agar tidak bentrok dengan 11 skrip kit dan `scripts/__tests__/`).
  - `docs/` (`PROJECT-KIT.md`, `STACK-PROFILES.md`, `TECH-STACK.md`, `TESTING.md`, `VERSIONING.md`, `DEPLOYMENT.md`, `RELEASE-CHECKLIST.md`, `RUNBOOK.md`, `adr/`, dan `planning/`).
  - [kit.config.json](../kit.config.json) dan `.githooks/` (opsional, untuk auto-version saat commit).
  - Template `.github/` (`ISSUE_TEMPLATE/`, `pull_request_template.md`, `CODEOWNERS`, `dependabot.yml`, dan workflow di `.github/workflows/` — publikasi serta deploy bawaan nonaktif).
  - Dokumen inti yang belum ada: [PRD.md](../PRD.md), [DESIGN.md](../DESIGN.md), [STATUS.md](../STATUS.md), [AGENTS.md](../AGENTS.md), [SECURITY.md](../SECURITY.md), dan [CONTRIBUTING.md](../CONTRIBUTING.md).
- **Wajib merge manual (jangan copy-overwrite):**
  - [package.json](../package.json): pertahankan `dependencies`, `devDependencies`, `version`, serta skrip aplikasi yang sudah berjalan. Salin hanya skrip milik ProjectKit (`check:scripts`, `verify`, `kit:*`, `version:*`, `hooks:install`, `release:prepare`), lalu perluas `verify` untuk menggabungkan pemeriksaan kit dengan `lint`, `typecheck`, `test`, dan `build` aplikasi.
  - [README.md](../README.md), [README.id.md](../README.id.md), [LICENSE](../LICENSE), `.gitignore`, [.env.example](../.env.example), [AGENTS.md](../AGENTS.md), dan [CHANGELOG.md](../CHANGELOG.md): pertahankan isi dan riwayat proyek, lalu sesuaikan heading/bagian yang disyaratkan pada [kit.config.json](../kit.config.json).

### c. Pertahankan riwayat & versi berjalan saat `kit:init`

1. Pastikan [CHANGELOG.md](../CHANGELOG.md) memakai format Keep a Changelog (`# Changelog`, lalu `## [Unreleased]` di atas `## [X.Y.Z] - YYYY-MM-DD`) dengan versi kanonikal yang sama dengan versi proyek saat ini.
2. Jalankan pratinjau terlebih dahulu dengan `--no-reset-changelog` dan `--dry-run`:

```bash
npm run kit:init -- \
  --name "Nama Proyek Anda" \
  --description "Ringkasan proyek eksisting." \
  --stack custom \
  --tech "Stack aktual proyek" \
  --no-reset-changelog \
  --dry-run
```

Perilaku aktual [scripts/init-project.mjs](../scripts/init-project.mjs) dan [scripts/profiles.mjs](../scripts/profiles.mjs):

- Tanpa `--no-reset-changelog`, `kit:init` mereset seluruh [CHANGELOG.md](../CHANGELOG.md) ke versi awal.
- Dengan `--no-reset-changelog`, versi diambil otomatis dari versi kanonikal `CHANGELOG.md` (bila `--version` disertakan, nilainya harus sama).
- `kit:init` memperbarui field `name`, `description`, dan `version` di `package.json` serta `package-lock.json` root tanpa menghapus dependensi atau skrip.
- Gunakan `--stack custom` (atau profil di [STACK-PROFILES.md](STACK-PROFILES.md) yang sesuai struktur proyek) agar tidak membuat folder duplikat. Profil menulis file dengan mode eksklusif (tidak menimpa file yang sudah ada) dan akan menolak jika `docs/TECH-STACK.md` sudah tidak memiliki penanda `<!-- projectkit:stack -->`.
- Setelah hasil pratinjau sesuai, ganti `--dry-run` dengan `--confirm-plan`. Penerapan `--stack` dengan `--confirm-plan` membuat `.projectkit-baseline.json` sebagai acuan `kit:update` berikutnya.

### d. Sesuaikan `kit.config.json`

- Untuk proyek non-Node atau tanpa `package.json`, atur `"versionSync": { "enabled": false }` atau sesuaikan `requiredManifests` dan `ignoredDirectories`.
- Untuk proyek satu bahasa atau yang tidak memakai `docs/planning/`, hapus `README.id.md` atau `docs/planning/*` dari `requiredFiles`, `headingRules`, dan `placeholderScanFiles`.
- Daftarkan nama variabel environment wajib (tanpa nilainya) di bagian `environment` agar selaras dengan [.env.example](../.env.example), dan tambahkan direktori build/vendor khusus stack ke `secretScan.ignoredDirectories`.

### e. Aktifkan environment dan hook Git dengan aman

- `npm run kit:setup` menyalin `.env.example` (dan `.dev.vars.example` jika ada) ke file lokal hanya bila belum ada, memeriksa variabel wajib tanpa mencetak nilainya, lalu mencoba mengaktifkan hook `.githooks`.
- Pengaman di [scripts/auto-version.mjs](../scripts/auto-version.mjs): `npm run kit:setup` dan `npm run hooks:install` akan **menolak pemasangan** jika `core.hooksPath` sudah menunjuk ke lokasi lain (mis. Husky) atau jika terdapat hook lokal non-`.sample` di `.git/hooks`.
- Jika proyek sudah memiliki hook sendiri, integrasikan `node scripts/auto-version.mjs --hook` di akhir hook `pre-commit` yang ada, atau lewati instalasi hook bila proyek tidak memakai kenaikan versi otomatis saat commit.
- Saat hook aktif, pastikan `CHANGELOG.md`, `kit.config.json`, serta seluruh `package.json`/`package-lock.json` terkait sudah ter-track di Git dan tidak memiliki perubahan unstaged sebelum melakukan commit.

### f. Verifikasi dan pembaruan berkala

```bash
npm run kit:env
npm run kit:docs
npm run kit:check
npm run verify
npm run kit:check:strict
```

Jalankan `kit:check:strict` setelah seluruh placeholder `{{...}}` selesai dilengkapi.

Untuk menerima pembaruan skrip ProjectKit di kemudian hari, commit pekerjaan lokal dahulu lalu jalankan:

```bash
npm run kit:update -- ../Projectkit
npm run kit:update -- ../Projectkit --apply
npm run verify
```

`kit:update` memerlukan `.projectkit-baseline.json` dan akan membatalkan seluruh penerapan otomatis jika ada file terkelola di [scripts/update-kit.mjs](../scripts/update-kit.mjs) yang sudah diubah lokal agar Anda bisa menggabungkannya secara manual. `package.json`, `kit.config.json`, workflow, dan dokumen proyek tetap dibandingkan secara manual.

## 3. Checklist penyesuaian manual

Jika tidak memakai `kit:init`, pastikan hal berikut diperbarui:

- [ ] Perbarui [README.md](../README.md), [README.id.md](../README.id.md), [package.json](../package.json), dan reset [CHANGELOG.md](../CHANGELOG.md).
- [ ] Isi [LICENSE](../LICENSE) (`{{YEAR}}` dan `{{COPYRIGHT_HOLDER}}`) atau ganti lisensi sesuai kebutuhan.
- [ ] Isi kanal pelaporan privat di [SECURITY.md](../SECURITY.md) (`{{SECURITY_CONTACT}}`) dan tautan di [.github/ISSUE_TEMPLATE/config.yml](../.github/ISSUE_TEMPLATE/config.yml).
- [ ] Atur [.github/CODEOWNERS](../.github/CODEOWNERS) dan aktifkan [.github/dependabot.yml](../.github/dependabot.yml) untuk ekosistem stack Anda.
- [ ] Perbarui [kit.config.json](../kit.config.json) (`project.name`, `project.slug`, `project.repositoryUrl`).
- [ ] Lengkapi [PRD.md](../PRD.md), [DESIGN.md](../DESIGN.md), [AGENTS.md](../AGENTS.md), Product Backlog ([planning/BACKLOG.md](planning/BACKLOG.md)), dan [RUNBOOK.md](RUNBOOK.md).
- [ ] Sesuaikan aset visual di [docs/assets/](assets/logo.svg) (`banner.png`, `logo.svg`) dengan identitas proyek Anda bila perlu.

## 4. Adaptasi lintas stack & bahasa

- **Proyek non-Node (Python, Go, Rust, PHP, dll.):** atur `"versionSync": { "enabled": false }` di [kit.config.json](../kit.config.json) jika proyek tidak menggunakan `package.json`, atau tambahkan direktori fixture/build ke `ignoredDirectories`.
- **Proyek berbahasa Inggris:** sesuaikan pola regex di `validation.headingRules` pada [kit.config.json](../kit.config.json) (pola default sudah mendukung heading utama bahasa Indonesia maupun Inggris).
- **Proyek satu bahasa (tanpa README dwibahasa):** hapus `README.id.md` dari daftar `requiredFiles`, `headingRules`, dan `placeholderScanFiles` di [kit.config.json](../kit.config.json).
- **Tracker eksternal (Jira/Linear/GitHub Projects):** `docs/planning/` bersifat opsional; tautkan board eksternal di Product Backlog ([planning/BACKLOG.md](planning/BACKLOG.md)) atau hapus entri `docs/planning/*` dari [kit.config.json](../kit.config.json).
- **Monorepo:** tambahkan `AGENTS.md` khusus di subfolder paket/layanan bila konvensi tiap modul berbeda; [scripts/sync-version.mjs](../scripts/sync-version.mjs) otomatis menyinkronkan `package.json` di subfolder beserta entri workspace di `package-lock.json`.

## 5. Verifikasi dan rilis awal

```bash
npm run verify
npm run kit:check:strict
npm run release:prepare -- patch --dry-run
```

Jalankan `verify` secara lokal dan di CI. Perluas skrip ini sesuai stack, misalnya dengan `typecheck` dan tes kontrak. Tambahkan instalasi dengan `npm ci` ke CI setelah proyek memiliki dependensi dan `package-lock.json`.

Mode ketat ditujukan untuk proyek turunan setelah placeholder dilengkapi. Pratinjau rilis memerlukan catatan di `## [Unreleased]` dan versi manifest yang sinkron dengan changelog. Gunakan checklist rilis untuk menyiapkan versi, menguji artefak, dan mengatur publikasi. [Checklist rilis](RELEASE-CHECKLIST.md)

Untuk repositori publik atau tim produksi, disarankan menambah pemindai secret khusus di CI (misalnya Gitleaks) melengkapi pemindaian dasar bawaan [scripts/validate-kit.mjs](../scripts/validate-kit.mjs).

## 6. Referensi penerapan

### Pilihan pemeriksaan berdasarkan proyek lokal (19 Desember 2026)

Tambahkan pemeriksaan yang relevan ke `verify` dan dokumentasikan prasyaratnya di AGENTS.md. Pisahkan deploy dan operasi yang mengubah data dari pemeriksaan rutin.

| Contoh | Struktur dan skrip | Adaptasi |
| --- | --- | --- |
| BikinCV | Vite, worker, `.dev.vars.example` | Sediakan contoh variabel tanpa rahasia. Uji tipe, unit, dan build sebelum deploy. |
| Dompetku | Tes web dan API terpisah, `verify:full` | Jalankan tes per modul. Dokumentasikan kapan CI menjalankan pemeriksaan lengkap dan build keduanya. |
| FamilyTree | Migrasi, `db:check`, `ops:rehearsal`, `ops:smoke` | Uji migrasi pada database sementara. Catat prosedur dan bukti pemulihan di runbook. |
| WebTools | Playwright dan `test:e2e` | Dokumentasikan instalasi browser CI dan uji alur utama. Abaikan laporan lokal di Git. |
| Sonara | Ekstensi, native host, `PRIVACY.md` | Catat izin, data yang keluar dari perangkat, dan uji komunikasi antar komponen pada OS sasaran. |

### Serah terima

Mengadaptasi [pembaruan GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/sharing-project-updates), gunakan [STATUS.md](../STATUS.md) sebagai papan *handoff* pekerjaan aktif (bukan arsip riwayat) agar sesi yang terputus dapat langsung dilanjutkan. Kelompokkan progres per tugas dengan status `Direncanakan`, `Berjalan`, `Terhambat`, atau `Selesai` (sertakan label versi seperti `Selesai · v0.1.3`). Contoh: **Terhambat** — tes browser menunggu instalasi Chromium di CI. Tes unit lulus. Berikutnya, perbaiki langkah instalasi dan ulangi tes browser.

Pertahankan tugas `Selesai` selama siklus/versi tempat ia dikerjakan masih berlangsung, lalu hapus saat masuk ke versi rilis berikutnya atau memulai siklus kerja baru setelah jejak permanennya tercatat di [CHANGELOG.md](../CHANGELOG.md), [DESIGN.md](../DESIGN.md)/`docs/adr/`, [RUNBOOK.md](RUNBOOK.md), [TESTING.md](TESTING.md), atau [backlog](planning/BACKLOG.md). Tugas yang masih aktif atau lintas versi tidak boleh dihapus. Skrip (`auto-version.mjs` dan `release:prepare`) sengaja tidak memangkas `STATUS.md` secara otomatis agar tidak menghapus konteks paralel atau kendala yang masih relevan.

Saat pertama menjalankan `kit:init`, blok bertanda `projectkit:initial-status` diganti dengan rencana awal proyek. Jalankan sebelum mencatat pekerjaan baru. Setelah itu status dipertahankan. Validasi memeriksa struktur, sedangkan peninjau memastikan isi sesuai hasil aktual.

### Referensi sebelumnya

Kajian didasarkan pada tiga checkout lokal per 29 November 2026.

| Proyek | Pola yang diamati | Adaptasi ProjectKit |
| --- | --- | --- |
| `agy-cli` 2.7.0 (`f24b100`) | Satu versi untuk paket Node, manifest plugin, dan wrapper Go. Tes kontrak dijalankan bersama syntax check dan unit test. | Gunakan `verify` untuk menyatukan pemeriksaan. Untuk CLI lintas runtime, tambahkan pemeriksa keselarasan versi komponen dan tes per platform. |
| `agy` 1.5.2 (`75aac3a`) | CI memverifikasi sebelum mengemas VSIX. Paket dan checksum tersedia di `build/`, dengan workflow publikasi tersendiri. | Checklist rilis mencakup integritas paket, checksum jika disediakan, serta izin dan pemicu publikasi. |
| `agy-browser` 0.3.0 (`04ded28`) | Menambahkan typecheck, build, dan tes ekstensi ke verifikasi ProjectKit serta mendokumentasikan persetujuan dan kontrol telemetri. | Jadikan `verify` pintu masuk CI dan dokumentasikan kontrol telemetri di desain serta checklist rilis bila fitur tersebut digunakan. |

Ketiga repo memiliki skrip penyiapan versi SemVer dan hook commit yang dapat melakukan bump. ProjectKit menyediakan penyiapan versi manual dengan changelog sebagai sumber kanonikal. Proyek turunan dapat menentukan kapan dan bagaimana rilis dipicu.
