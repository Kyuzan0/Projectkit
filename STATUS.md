# Status — ProjectKit
<!-- projectkit:initial-status -->

Diperbarui 2026-12-19 · **Selesai**

## Rencana

Naikkan versi otomatis pada setiap commit melalui Git hook dan uji di salinan terisolasi.

## Progres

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

Teratasi. Penulisan melalui commit-msg meninggalkan versi di index. Pre-commit menyertakan versi di HEAD yang benar. Git belum menyediakan pesan pada tahap ini sehingga klasifikasi pesan memakai kit:commit.

## Verifikasi

- Salinan Git — `npm run kit:setup`, satu commit biasa dan tiga `npm run kit:commit` menghasilkan 0.1.0 → 0.1.1 → 0.2.0 → 0.2.1 → 1.0.0. HEAD dan index diperiksa. `npm run verify` lulus (20/20), termasuk uji rilis manual, konflik hook, lockfile workspace, dan manifest dengan perubahan lokal.
- Root — `npm run hooks:install` berhasil. `npm run --silent version:print` menghasilkan 0.1.0. `npm run verify` (20/20) dan `git diff --check` lulus. Tidak ada commit pengujian di root.

- Terminal Windows, salinan monorepo — Enter membatalkan tanpa perubahan hash. `npm run kit:init -- --no-reset-changelog` mempertahankan hash changelog. `npm run --silent version:print` menghasilkan 0.1.0. Pratinjau patch menghasilkan 0.1.1 tanpa rilis.
- `npm run verify` lulus di monorepo dan root (19/19), termasuk uji konflik versi, manifest hilang dan perlindungan catatan stack. `git diff --check` lulus.

`npm run kit:init` interaktif React + Cloudflare berhasil di salinan. `npm run kit:setup`, `npm run kit:env`, dan `npm run verify` lulus (17/17). Dokumen stack, AGENTS dan STATUS diperiksa.

Tes pembaruan mencakup pratinjau, penerapan dan penolakan saat ada modifikasi lokal. Pengujian tidak mencakup instalasi framework atau deploy.

## Langkah berikutnya

Pada clone baru, ikuti [panduan aktivasi dan pemilihan versi](CONTRIBUTING.md#versi-otomatis-saat-commit). Tidak ada tugas aktif yang tersisa.
<!-- /projectkit:initial-status -->
