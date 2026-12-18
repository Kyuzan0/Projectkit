# Status — ProjectKit
<!-- projectkit:initial-status -->

Diperbarui 2026-12-19 · **Selesai**

## Rencana

Evaluasi alur auto-bump, GitHub Release, dan deploy dengan referensi Nexora.

## Progres

- [x] Kajian workflow Nexora dan ProjectKit selesai. Rekomendasi: pakai versi kanonikal saat push main, verifikasi tag, bangun artefak sebelum publikasi, dan pisahkan deploy berdasarkan target aplikasi.
- [ ] Implementasi workflow rilis dan deploy belum dimulai. Target hosting dan kebijakan publikasi belum ditetapkan.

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

Deteksi langsung berlaku untuk -m dan --message. Editor, -F, atau metadata proses yang tidak bisa diakses memakai patch dengan peringatan. Jalur Linux belum diuji di mesin Windows ini.

## Verifikasi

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

Tentukan apakah rilis default berupa draft atau publikasi otomatis. Pilih tujuan deploy dan pemeriksaan kesehatan saat inisialisasi tiap aplikasi.
<!-- /projectkit:initial-status -->
