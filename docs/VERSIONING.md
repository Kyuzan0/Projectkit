# Versioning dan GitHub Release

[CHANGELOG.md](../CHANGELOG.md) menentukan versi. Ikuti [aturan commit](../CONTRIBUTING.md#versi-otomatis-saat-commit) dan [checklist rilis](RELEASE-CHECKLIST.md). Sebelum publikasi, jalankan `npm run verify` dan `npm run version:print`. Commit perubahan versi, manifest, dan lockfile bersama-sama.

| Pemicu | Perilaku |
| --- | --- |
| PR | Project health dengan akses baca. Dependency review untuk perubahan manifest, lockfile, dan workflow. Aktifkan dependency graph dan dukungan dependency review di GitHub. |
| Push cabang selain main | Project health. Run lama pada ref yang sama dibatalkan. |
| Push main | Release memakai ulang Project health. Jika autoRelease aktif, versi belum bertag dibangun dan dirilis. Tidak ada bump kedua. |
| Push tag v* | Tag harus sama dengan versi changelog dan commit harus bagian dari main. Tag berbeda ditolak. |
| Actions → Release | Jalankan dari main. Pilih build, draft atau publish. Build hanya menyimpan artefak Actions. Draft dan publish mendukung bump none, patch, minor, major. |

## Mode kit:init

- `off` menonaktifkan publikasi dan tetap mengizinkan simulasi build manual.
- `manual` mengizinkan tag atau dispatch eksplisit. Push main hanya memverifikasi.
- `draft` membuat draft saat push main atau tag. Tinjau sebelum publikasi.
- `publish` memublikasikan otomatis. Pilih hanya setelah konfigurasi dan izin disetujui.

Push main melewati versi yang sudah bertag. Jika tag ada tetapi unggahan gagal, jalankan ulang dari main pada commit yang sama dengan bump none. Release yang sudah publik tidak ditimpa. `release.autoTag=false` memerlukan tag yang sudah ada untuk publikasi. Lindungi main dan pola tag v*. Jangan memberikan izin push melewati branch protection. Jika push bot ditolak, siapkan versi lewat PR dan pilih bump none.

## Build dan distribusi

1. Bump manual membutuhkan izin contents write. Langkah ini mengubah changelog dan manifest melalui mesin SemVer yang sama dengan hook, memverifikasi lalu mendorong commit sebelum build. Jika build gagal sesudah push, perbaiki penyebabnya dan hindari bump kedua. Commit tanpa perubahan aplikasi dapat memakai catatan generik jika Unreleased kosong.
2. Setiap OS yang dipilih menjalankan skrip build aplikasi bila tersedia. Tanpa skrip build, kit untuk distribusi source memakai git archive dari HEAD. Pastikan seluruh file terlacak boleh didistribusikan. Mode deploy memerlukan hasil build aplikasi Linux.
3. Sesudah semua build berhasil, job publikasi memeriksa checksum, membuat tag, menyiapkan draft, mengunggah arsip tar.gz per OS, SHA256SUMS dan release.json, lalu memublikasikan sesuai mode. Catatan berasal dari bagian changelog untuk versi tersebut. Artefak Actions disimpan tujuh hari.
4. Untuk desktop, sertakan installer dan tanda tangan yang dibutuhkan aplikasi dalam langkah build yang disetujui. Manifest umum release.json mencatat tag, commit, daftar platform dan jenis build. Sesuaikan jika updater membutuhkan kontrak khusus.

Lihat [deployment](DEPLOYMENT.md) untuk otorisasi, pemeriksaan kesehatan dan pemulihan.
