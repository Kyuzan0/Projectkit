# Checklist Rilis

Dokumen ini adalah sumber kanonikal prosedur rilis dan aturan Semantic Versioning proyek.

## Sebelum menetapkan versi

- Mengikuti pola satu sumber versi Nexora, gunakan `npm run --silent version:print` untuk nama artefak dan tag. ProjectKit mengambil versi dari CHANGELOG.md dan menolak mencetaknya jika pemeriksaan sinkronisasi gagal. Hentikan proses rilis jika kode keluar bukan nol.
- Untuk paket yang dirilis bersama seperti web dan worker Dompetku, daftarkan jalur relatif di `versionSync.requiredManifests` dalam kit.config.json, misalnya `["package.json", "web/package.json", "backend-worker/package.json"]`. Gunakan garis miring biasa. Manifest wajib yang hilang, diabaikan, atau tanpa field versi menggagalkan pemeriksaan dan sinkronisasi. Paket lain tetap mengikuti aturan penemuan otomatis.
- Saat bootstrap dengan `--no-reset-changelog`, pertahankan versi kanonikal. Jika `--version` disertakan, nilainya harus sama. Gunakan `npm run release:prepare -- patch --dry-run` untuk meninjau kenaikan sebelum rilis.

- [ ] Ruang lingkup rilis disepakati dan acceptance criteria terpenuhi.
- [ ] Tes, lint, typecheck, build, migrasi, dan pemeriksaan keamanan yang relevan lulus.
- [ ] Perubahan kontrak/API/data memiliki strategi kompatibilitas dan migrasi.
- [ ] Risiko, rollout, rollback, monitoring, dan [RUNBOOK.md](RUNBOOK.md) sudah jelas.
- [ ] Tidak ada secret, credential, data produksi, atau debug logging sensitif.

## Menetapkan versi

[Auto-version](../CONTRIBUTING.md#versi-otomatis-saat-commit) menangani commit rutin. Gunakan prosedur berikut untuk menyiapkan versi tertentu sebelum commit. Stage changelog, seluruh manifest, dan lockfile yang berubah bersama-sama supaya hook dapat mengenali rilis yang telah disiapkan.

1. Isi `## [Unreleased]` dengan perubahan yang akan dirilis. Pilih `patch` untuk perbaikan kompatibel, `minor` untuk fitur kompatibel, atau `major` untuk perubahan yang memutus kompatibilitas. [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html)
2. Jika proyek memakai sinkronisasi versi ProjectKit, pratinjau lalu siapkan rilis.

   ```bash
   npm run release:prepare -- patch --dry-run
   npm run release:prepare -- patch
   npm run verify
   npm run kit:check:strict
   ```

   Skrip memakai tanggal lokal secara default (selaras dengan `kit:init`). Gunakan `--date YYYY-MM-DD` untuk tanggal yang ditentukan dan versi eksplisit seperti `1.2.0-rc.1` untuk kandidat rilis. Untuk mempromosikan prerelease, berikan versi stabil yang dituju secara eksplisit. Target harus lebih tinggi dari entri teratas, termasuk jika entri itu berstatus `[YANKED]`.

3. Tinjau perubahan pada changelog, manifest, lockfile, dan tautan perbandingan. Jalankan pemeriksaan versi tambahan untuk manifest lintas runtime jika ada. Jika sinkronisasi ProjectKit dinonaktifkan, pindahkan catatan ke heading `## [X.Y.Z] - YYYY-MM-DD` dan ikuti prosedur versi stack proyek. [CHANGELOG.md](../CHANGELOG.md)
4. Bersihkan tugas `Selesai` dari versi sebelumnya pada [STATUS.md](../STATUS.md) setelah memastikan perubahan, keputusan arsitektur, pelajaran operasional, dan tindak lanjut yang ditunda sudah tercatat di sumber kanonikalnya (`CHANGELOG.md`, `DESIGN.md`/`docs/adr/`, `RUNBOOK.md`, `TESTING.md`, atau backlog/issue). Pertahankan tugas yang masih aktif atau lintas versi.

Jika proses penulisan dihentikan paksa dan file `.projectkit-version.lock` tertinggal, pastikan proses sudah berhenti. Periksa diff serta cadangan `original` di direktori sementara `.projectkit-version-*`. Setelah memulihkan file yang perlu dikembalikan, hapus lock yang tertinggal dan jalankan `npm run version:check`.

## Artefak dan publikasi

- [ ] Jika proyek mendistribusikan paket, buat artefak dari versi yang telah diverifikasi dan uji isi paket atau instalasinya. Gunakan direktori output yang konsisten seperti `dist/` (atau `build/`) untuk artefak dan `SHA256SUMS` bila checksum disediakan.
- [ ] Tentukan pemilik publikasi, pemicu workflow, dan izin minimum. Pisahkan workflow verifikasi PR dari job yang membuat tag atau memublikasikan paket.
- [ ] Cocokkan tag, catatan rilis, nama artefak, dan metadata paket dengan versi kanonikal saat publikasi.
- [ ] Jika proyek mengirim telemetri, uji perilaku saat pengiriman dinonaktifkan dan pastikan catatan rilis mencerminkan perubahan pengumpulan data.

## Deploy

Ikuti [workflow rilis](VERSIONING.md) dan [prosedur deploy serta rollback](DEPLOYMENT.md).

- [ ] Backup/snapshot tersedia bila diperlukan.
- [ ] Migrasi dijalankan dalam urutan aman.
- [ ] Feature flag/canary/batch rollout digunakan sesuai risiko.
- [ ] Dashboard, log, trace, alert, dan health check dipantau.
- [ ] Kriteria rollback belum terpicu.

## Setelah deploy

- [ ] Smoke test alur kritis lulus.
- [ ] Metrik teknis dan produk berada dalam guardrail.
- [ ] Dokumentasi pengguna, [RUNBOOK.md](RUNBOOK.md), dan status page diperbarui.
- [ ] Follow-up dan debt yang ditemukan dicatat dengan pemilik nyata atau `TBD`.
