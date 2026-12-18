# Panduan Bootstrap Project Kit

![Peta Arsitektur ProjectKit](assets/kit-overview.svg)

Dokumen ini memandu adaptasi boilerplate `projectkit` untuk proyek baru. Setelah proyek selesai diinisialisasi, file ini dapat dipertahankan sebagai referensi atau dihapus.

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

## 2. Checklist penyesuaian manual

Jika tidak memakai `kit:init`, pastikan hal berikut diperbarui:

- [ ] Perbarui [README.md](../README.md), [README.id.md](../README.id.md), [package.json](../package.json), dan reset [CHANGELOG.md](../CHANGELOG.md).
- [ ] Isi [LICENSE](../LICENSE) (`{{YEAR}}` dan `{{COPYRIGHT_HOLDER}}`) atau ganti lisensi sesuai kebutuhan.
- [ ] Isi kanal pelaporan privat di [SECURITY.md](../SECURITY.md) (`{{SECURITY_CONTACT}}`) dan tautan di [.github/ISSUE_TEMPLATE/config.yml](../.github/ISSUE_TEMPLATE/config.yml).
- [ ] Atur [.github/CODEOWNERS](../.github/CODEOWNERS) dan aktifkan [.github/dependabot.yml](../.github/dependabot.yml) untuk ekosistem stack Anda.
- [ ] Perbarui [kit.config.json](../kit.config.json) (`project.name`, `project.slug`, `project.repositoryUrl`).
- [ ] Lengkapi [PRD.md](../PRD.md), [DESIGN.md](../DESIGN.md), [AGENTS.md](../AGENTS.md), Product Backlog ([planning/BACKLOG.md](planning/BACKLOG.md)), dan [RUNBOOK.md](RUNBOOK.md).
- [ ] Sesuaikan aset visual di [docs/assets/](assets/logo.svg) (`banner.png`, `logo.svg`) dengan identitas proyek Anda bila perlu.

## 3. Adaptasi lintas stack & bahasa

- **Proyek non-Node (Python, Go, Rust, PHP, dll.):** atur `"versionSync": { "enabled": false }` di [kit.config.json](../kit.config.json) jika proyek tidak menggunakan `package.json`, atau tambahkan direktori fixture/build ke `ignoredDirectories`.
- **Proyek berbahasa Inggris:** sesuaikan pola regex di `validation.headingRules` pada [kit.config.json](../kit.config.json) (pola default sudah mendukung heading utama bahasa Indonesia maupun Inggris).
- **Proyek satu bahasa (tanpa README dwibahasa):** hapus `README.id.md` dari daftar `requiredFiles`, `headingRules`, dan `placeholderScanFiles` di [kit.config.json](../kit.config.json).
- **Tracker eksternal (Jira/Linear/GitHub Projects):** `docs/planning/` bersifat opsional; tautkan board eksternal di Product Backlog ([planning/BACKLOG.md](planning/BACKLOG.md)) atau hapus entri `docs/planning/*` dari [kit.config.json](../kit.config.json).
- **Monorepo:** tambahkan `AGENTS.md` khusus di subfolder paket/layanan bila konvensi tiap modul berbeda; [scripts/sync-version.mjs](../scripts/sync-version.mjs) otomatis menyinkronkan `package.json` di subfolder beserta entri workspace di `package-lock.json`.

## 4. Verifikasi dan rilis awal

```bash
npm run verify
npm run kit:check:strict
npm run release:prepare -- patch --dry-run
```

Jalankan `verify` secara lokal dan di CI. Perluas skrip ini sesuai stack, misalnya dengan `typecheck` dan tes kontrak. Tambahkan instalasi dengan `npm ci` ke CI setelah proyek memiliki dependensi dan `package-lock.json`.

Mode ketat ditujukan untuk proyek turunan setelah placeholder dilengkapi. Pratinjau rilis memerlukan catatan di `## [Unreleased]` dan versi manifest yang sinkron dengan changelog. Gunakan checklist rilis untuk menyiapkan versi, menguji artefak, dan mengatur publikasi. [Checklist rilis](RELEASE-CHECKLIST.md)

Untuk repositori publik atau tim produksi, disarankan menambah pemindai secret khusus di CI (misalnya Gitleaks) melengkapi pemindaian dasar bawaan [scripts/validate-kit.mjs](../scripts/validate-kit.mjs).

## 5. Referensi penerapan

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

Mengadaptasi [pembaruan GitHub Projects](https://docs.github.com/en/issues/planning-and-tracking-with-projects/sharing-project-updates), gunakan [STATUS.md](../STATUS.md) untuk kondisi terkini. Contoh progres per tugas — **Terhambat** — tes browser menunggu instalasi Chromium di CI. Tes unit lulus. Berikutnya, perbaiki langkah instalasi dan ulangi tes browser.

Saat pertama menjalankan `kit:init`, blok bertanda `projectkit:initial-status` diganti dengan rencana awal proyek. Jalankan sebelum mencatat pekerjaan baru. Setelah itu status dipertahankan. Validasi memeriksa struktur, sedangkan peninjau memastikan isi sesuai hasil aktual.

### Referensi sebelumnya

Kajian didasarkan pada tiga checkout lokal per 29 November 2026.

| Proyek | Pola yang diamati | Adaptasi ProjectKit |
| --- | --- | --- |
| `agy-cli` 2.7.0 (`f24b100`) | Satu versi untuk paket Node, manifest plugin, dan wrapper Go. Tes kontrak dijalankan bersama syntax check dan unit test. | Gunakan `verify` untuk menyatukan pemeriksaan. Untuk CLI lintas runtime, tambahkan pemeriksa keselarasan versi komponen dan tes per platform. |
| `agy` 1.5.2 (`75aac3a`) | CI memverifikasi sebelum mengemas VSIX. Paket dan checksum tersedia di `build/`, dengan workflow publikasi tersendiri. | Checklist rilis mencakup integritas paket, checksum jika disediakan, serta izin dan pemicu publikasi. |
| `agy-browser` 0.3.0 (`04ded28`) | Menambahkan typecheck, build, dan tes ekstensi ke verifikasi ProjectKit serta mendokumentasikan persetujuan dan kontrol telemetri. | Jadikan `verify` pintu masuk CI dan dokumentasikan kontrol telemetri di desain serta checklist rilis bila fitur tersebut digunakan. |

Ketiga repo memiliki skrip penyiapan versi SemVer dan hook commit yang dapat melakukan bump. ProjectKit menyediakan penyiapan versi manual dengan changelog sebagai sumber kanonikal. Proyek turunan dapat menentukan kapan dan bagaimana rilis dipicu.
