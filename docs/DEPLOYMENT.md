# Deployment dan pemulihan

## Keputusan proyek

<!-- delivery:start -->
Template menonaktifkan publikasi dan deploy. Jalankan `npm run kit:init` sebelum mengaktifkan integrasi proyek.
<!-- delivery:end -->

Sumber konfigurasi saat berjalan adalah [kit.config.json](../kit.config.json). Jalankan `npm run kit:ci` saat mengubahnya. Periksa [versi dan rilis](VERSIONING.md) dan [runbook](RUNBOOK.md).

## Siapkan target

1. Tentukan pemilik, lokasi data, biaya, batas downtime, backup, migrasi dan prosedur pemulihan. Catat di runbook. Pilih staging terlebih dahulu. Gunakan Docker hanya jika cocok dengan target.
2. Buat GitHub Environment bernama `staging` atau `production` sesuai `deploy.environment`. Batasi cabang dan tag yang diizinkan. Aktifkan required reviewers untuk persetujuan independen di production. Pilihan `manual` menonaktifkan pemanggilan otomatis. Tombol Run workflow sendiri tidak menjamin persetujuan orang kedua.
3. Tambahkan variabel environment `DEPLOY_TARGET` dan, bila diperlukan adaptor, secret environment `DEPLOY_TOKEN` dengan izin minimum. Jangan menyimpan nilainya di Git. Gunakan identitas berumur singkat bila penyedia mendukungnya. Workflow ini tidak memberi izin OIDC secara default.
4. Siapkan skrip aplikasi sesuai tabel. Untuk dependency Node, commit lockfile dan pastikan `npm ci` memasang alat build dan deploy. Tambahkan langkah instalasi runtime tambahan di workflow setelah disepakati. Pilih folder output melalui `release.artifactDir` (default `dist`). Gunakan satu direktori khusus hasil build, tanpa credential, data pengguna, atau symlink.
5. Uji di staging. Pastikan versi yang dilaporkan endpoint kesehatan sesuai `TAG`. Tetapkan `ROLLBACK_TAG` ke rilis sebelumnya yang sudah diuji sebelum mengaktifkan rollback otomatis. Jangan gunakan rilis pertama sebagai cadangan dirinya sendiri.

## Kontrak adaptor

Pilihan provider menentukan `KIT_PROVIDER`. ProjectKit menjalankan skrip npm milik aplikasi dari commit main yang dipilih job plan. Kit tidak memasang CLI vendor atau mengarang perintah produksi. Skrip harus mengonsumsi `KIT_ARTIFACT` (path absolut arsip tar.gz terverifikasi), `TAG`, `KIT_ENVIRONMENT` dan `DEPLOY_TARGET`. Ekstrak ke direktori sementara khusus, pastikan isinya sesuai aplikasi, dan hentikan dengan exit code nonzero bila gagal. Jangan membangun ulang HEAD saat rollback.

| Profil atau contoh | Provider dan isi artefak | Skrip aplikasi |
| --- | --- | --- |
| BikinCV | `cloudflare-workers` untuk bundle Worker dan aset, atau `cloudflare-pages` untuk statis | `deploy`, `rollback`, `health` melalui CLI yang disetujui |
| WebTools | `pages`, `vercel`, atau `cloudflare-pages` dengan hasil build web | `deploy`, `rollback`, `health` |
| Dompetku / FamilyTree | `monorepo` dengan folder API dan web dalam satu arsip | `deploy:api` lalu `deploy:web`, pemulihan `rollback:web` lalu `rollback:api`, diakhiri `health` |
| Laravel / Node | `vps`, `docker`, `railway`, `custom` dengan bundle atau referensi image ber-digest | `deploy`, `rollback`, `health` |
| Sonara / Nexora | `none`, sertakan installer, paket ekstensi atau manifest pembaruan dalam output per OS | distribusi melalui GitHub Release saja |
| CLI | `none` untuk unduhan atau `npm` bila registry disetujui | publikasi manual, pemulihan lewat dist-tag dan pemeriksaan registry |

Untuk GitHub Pages yang membutuhkan izin Pages khusus, registry, signing desktop, dan provider lain, pasang adaptor serta izin khusus sesuai kebijakan proyek sebelum mengaktifkan integrasi. Jangan mengganti pemeriksaan kesehatan dengan perintah yang selalu sukses.

## Operasi

- `deploy.enabled=false` menolak deployment. Mode `manual` menggunakan Actions → Deploy dari main dengan tag publik seperti `v1.2.3`. Mode `auto` memanggil workflow yang sama sesudah publikasi oleh Release. Publikasi draft melalui UI memerlukan pemicu Deploy manual.
- Job memeriksa manifest dan SHA-256 artefak Linux, lalu menjalankan adaptor dan health check. Checksum mendeteksi kerusakan file. Proteksi tag dan akses tulis rilis tetap diperlukan.
- Actions → Rollback dari main menerima tag publik yang sudah diuji. Rollback otomatis memeriksa kedua arsip terlebih dahulu, lalu memulihkan tag cadangan saat rollout gagal. Job tetap merah agar insiden terlihat. Perbarui `ROLLBACK_TAG` setelah rilis stabil. Rollback aplikasi tidak membalik migrasi database.
- Hentikan rollout jika pemulihan gagal. Ikuti runbook, periksa log yang sudah disanitasi, dan catat kejadian di STATUS.md.
