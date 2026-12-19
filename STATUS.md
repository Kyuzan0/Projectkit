# Status — ProjectKit
<!-- projectkit:initial-status -->

Diperbarui 2026-12-19 · **Selesai**

## Rencana

Terapkan CI/CD untuk proyek turunan dan uji pada salinan lokal tanpa publikasi.

## Progres

- [x] Tambahkan panduan adopsi ProjectKit pada proyek eksisting di [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md), rujukan ringkas pada blok onboarding [AGENTS.md](AGENTS.md), serta pembaruan peta dokumen di [README.id.md](README.id.md) dan [README.md](README.md).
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

- Panduan adopsi eksisting — `npm run kit:docs` dan `npm run verify` dijalankan setelah pembaruan dokumentasi (lihat hasil terbaru di laporan sesi).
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
