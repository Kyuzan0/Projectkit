# Status — ProjectKit
<!-- projectkit:initial-status -->

Diperbarui 2026-12-19 · **Selesai**

## Rencana

Terapkan perbaikan audit internal, penguatan validasi/keamanan, dan peningkatan multi-stack pada ProjectKit.

## Progres

- [x] Mekanisme pembersihan file konten bawaan ProjectKit di `kit:init` melalui `scripts/templates.mjs` (penghapusan aset/panduan template, reset riwayat `CHANGELOG.md`/`STATUS.md`, reset kerangka bersih idempoten `README.md`, `README.id.md`, `PRD.md`, `DESIGN.md`, `docs/planning/BACKLOG.md`, `docs/RUNBOOK.md`, serta flag `--keep-template-assets`).
- [x] Perbaikan workflow GitHub Actions (`secrets: inherit`, deklarasi `DEPLOY_TOKEN`, path changelog dinamis, guard `ROLLBACK_TAG` kosong, dan perluasan `dependency-review.yml`).
- [x] Pembersihan `CHANGELOG.md`, deteksi tautan `[unreleased]:` duplikat, penyelarasan tanggal lokal di `prepare-release.mjs`, perbaikan `end === -1`, peringatan bump prerelease, dukungan subfolder `package-lock.json`, serta `versionSync.extraManifests`.
- [x] Pembuatan `kit.config.schema.json`, perluasan `placeholderScanFiles`, penyelarasan `DEFAULT_CONFIG`, pemindaian secret sadar-Git, dan penambahan aturan deteksi secret.
- [x] Perbaikan `init-project.mjs` (karakter `$` di README, marker `delivery`, validasi `platforms`, baseline tanpa `--stack`) dan penambahan profil `go`, `python`, dan `desktop`.
- [x] Penguatan `update-kit.mjs` (file baru & rollback atomik), `workspace.mjs`, `pipeline.mjs` (`bundle` idempoten), `auto-version.mjs` (`SKIP_AUTO_RELEASE`, `AUTO_RELEASE_DRY_RUN`, `skipCommitTypes`), dan `commit-message.mjs` (macOS & multi-level shell parent).
- [x] Kajian workflow Nexora dan ProjectKit selesai. Rekomendasi: pakai versi kanonikal saat push main, verifikasi tag, bangun artefak sebelum publikasi, dan pisahkan deploy berdasarkan target aplikasi.
- [x] Integrasikan kebijakan rilis, deploy, dan rollback ke kit:init.
- [x] Tambahkan workflow dan dokumentasi sesuai profil aplikasi. Tes lokal manifest, deploy, rollback dan checksum lulus.
- [x] Uji di salinan dengan target lokal, tanpa publikasi eksternal.

- [x] Uji sumber pesan pre-commit. Proses Git induk menyediakan argumen -m di Windows.
- [x] Enam commit Git biasa di salinan Windows menghasilkan versi yang diharapkan dan index bersih.
- [x] Jalankan tes regresi dan verifikasi akhir.

- [x] Tinjau klasifikasi commit Dompetku dan sumber versi tunggal Nexora.
- [x] Implementasikan pre-commit dan lindungi perubahan yang belum di-stage.
- [x] Uji commit Git, sinkronisasi versi, dan kondisi gagal di salinan. Aktifkan hook lokal ProjectKit.

- [x] Uji konfirmasi, pembatalan, dan validasi input pada terminal Windows.
- [x] Pindahkan panduan dan tujuan penulisan keputusan teknologi ke docs.
- [x] Periksa versi kanonikal dan manifest wajib.

- [x] Prioritas tinggi — profil stack, diskusi awal, pemeriksaan environment dan dokumentasi.
- [x] Prioritas menengah — setup lokal, strategi tes, pembaruan aman.
- [x] Uji pada salinan proyek dan verifikasi ulang.

- [x] Bandingkan struktur dan perintah proyek lokal dengan ProjectKit.
- [x] Integrasikan status ke panduan, inisialisasi, dan validasi.
- [x] Uji inisialisasi dan verifikasi repositori.

## Kendala

Workflow baru belum dijalankan di GitHub atau hosting eksternal. Runner lintas OS, izin publikasi, reviewer environment dan kredensial provider memerlukan validasi pada proyek turunan. Publikasi serta deploy template dinonaktifkan.

## Verifikasi

- `npm run verify` lulus (`check:scripts` 12/12, `kit:test` **32/32** pass, `0` fail, `0` skipped, `kit:check` lulus, `kit:docs` lulus, `kit:ci` lulus). Termasuk uji salinan penuh `kit:init` yang lulus `kit:check:strict`, `version:check`, `workspace.mjs check`, dan uji idempotensi/`--keep-template-assets`.
- `npm run verify` lulus (`check:scripts` 11/11, `kit:test` **30/30** pass, `0` fail, `0` skipped, `kit:check` lulus, `kit:docs` lulus, `kit:ci` lulus).
- `npm run verify` lulus di root dan dua salinan (24/24). Lima workflow lolos actionlint 1.7.7 dan 14 blok perintah lolos bash -n. `git diff --check` lulus.
- Salinan ekstensi — inisialisasi noninteraktif, matriks Linux/Windows/macOS, manifest release.json, arsip sumber dan checksum diverifikasi secara lokal. Tidak ada publikasi eksternal atau penulisan ke hosting.

- Kit interaktif di salinan monorepo menghasilkan konfigurasi draft, staging manual, dan matriks Linux/Windows. Verifikasi salinan lulus 24/24. Health check lokal v0.2.0 sengaja dibuat gagal. Simulasi pemulihan memakai arsip v0.1.1, diikuti health check yang lulus. Tag duplikat dilewati.

- Kajian lokal membaca workflow CI dan release Nexora serta project-health ProjectKit. `npm run verify` lulus (21/21) dan `git diff --check` lulus. Tidak ada workflow yang dipicu, tag dibuat, atau aplikasi di-deploy.

- `npm run verify` di root dan salinan Windows lulus (21/21). `git diff --check` lulus. Di salinan, `git commit -qm` dengan feat menghasilkan 0.2.0, lalu `git commit -F -` memberi peringatan dan menghasilkan 0.2.1. Tidak ada commit uji di root.

- Terminal Windows — git commit -qm dan -m menghasilkan 0.1.2 → 0.2.0 → 0.2.1 → 1.0.0 → 1.0.1 → 2.0.0, termasuk footer BREAKING CHANGE di -m kedua. Versi diperiksa di HEAD tiap langkah.

- Salinan Git — `npm run kit:setup`, satu commit biasa dan tiga `npm run kit:commit` menghasilkan 0.1.0 → 0.1.1 → 0.2.0 → 0.2.1 → 1.0.0. HEAD dan index diperiksa. `npm run verify` lulus (20/20), termasuk uji rilis manual, konflik hook, lockfile workspace, dan manifest dengan perubahan lokal.
- Root — `npm run hooks:install` berhasil. `npm run --silent version:print` menghasilkan 0.1.0. `npm run verify` (20/20) dan `git diff --check` lulus. Tidak ada commit pengujian di root.

- Terminal Windows, salinan monorepo — Enter membatalkan tanpa perubahan hash. `npm run kit:init -- --no-reset-changelog` mempertahankan hash changelog. `npm run --silent version:print` menghasilkan 0.1.0. Pratinjau patch menghasilkan 0.1.1 tanpa rilis.
- `npm run verify` lulus di monorepo dan root (19/19), termasuk uji konflik versi, manifest hilang dan perlindungan catatan stack. `git diff --check` lulus.

`npm run kit:init` interaktif React + Cloudflare berhasil di salinan. `npm run kit:setup`, `npm run kit:env`, dan `npm run verify` lulus (17/17). Dokumen stack, AGENTS dan STATUS diperiksa.

Tes pembaruan mencakup pratinjau, penerapan dan penolakan saat ada modifikasi lokal. Pengujian tidak mencakup instalasi framework atau deploy.

## Langkah berikutnya

Saat membuat proyek turunan, siapkan [adaptor deploy](docs/DEPLOYMENT.md), aktifkan proteksi environment, lalu uji build manual dan staging sebelum publikasi produksi.
<!-- /projectkit:initial-status -->
