# Memilih teknologi saat inisialisasi

Jalankan `npm run kit:init` di salinan baru. Periksa pratinjau dan dampak pada changelog. Enter pada konfirmasi membatalkan tanpa menulis. Jawaban `ya` menyimpan keputusan di [TECH-STACK.md](TECH-STACK.md) dan menghapus pertanyaan awal di AGENTS.md. Isi di luar blok bertanda tetap disimpan.

Gunakan salinan ProjectKit yang bersih. Bahas pengguna, alur utama, data, platform, kebutuhan offline, biaya hosting dan batasan tim. Pilih profil sesuai struktur repositori. Catat framework dan versi yang disepakati lewat `--tech`. Jangan masukkan credential.

| Profil | Folder awal | Kapan dipakai |
| --- | --- | --- |
| node | src, tests | API atau CLI Node.js |
| react | src/components, src/pages, public, tests/e2e | UI seperti WebTools |
| cloudflare | src, worker, tests/worker | Worker seperti BikinCV, termasuk .dev.vars.example |
| monorepo | apps/web, apps/api, packages/shared, tests/e2e | Modul terpisah seperti FamilyTree atau Dompetku |
| extension | extension, native-host, tests/integration | Ekstensi dan aplikasi pendamping seperti Sonara |
| laravel | app, routes, database/migrations, tests/Feature | Proyek PHP dengan Laravel |
| go | cmd, internal, tests | CLI atau layanan backend Go |
| python | src, tests | Layanan, skrip, atau pipeline Python |
| desktop | src, src-tauri, tests/e2e | Aplikasi desktop Tauri atau Electron |
| custom | tests | Struktur lain yang disepakati tim |

Gabungkan profil dengan koma untuk menggabungkan direktori di root. Untuk React di dalam monorepo pilih `monorepo` saja dan sebutkan React di `--tech`. Profil menyiapkan direktori dengan .gitkeep dan catatan keputusan. Instalasi framework dan dependency memerlukan persetujuan tersendiri.

## Contoh alur

```bash
npm run kit:init -- --name Portal --description "Portal anggota" --stack react,cloudflare --tech "React, Vite, Workers" --dry-run
npm run kit:init -- --name Portal --description "Portal anggota" --stack react,cloudflare --tech "React, Vite, Workers" --confirm-plan
npm run kit:setup
npm run kit:env
npm run verify
```

Jalankan baris kedua hanya setelah disetujui. Tambahkan `--no-reset-changelog` jika riwayat harus dipertahankan. Secara otomatis `kit:init` membersihkan konten boilerplate agar proyek dimulai bersih:

- **Dihapus** (kecuali `--keep-template-assets` diberikan): `docs/PROJECT-KIT.md` dan aset visual template di `docs/assets/` (folder kosong ikut dihapus).
- **Direset riwayatnya**: `CHANGELOG.md` (kecuali `--no-reset-changelog`) dan blok awal `STATUS.md`.
- **Direset ke kerangka bersih siap diisi agent**: `README.md`, `README.id.md`, `PRD.md`, `DESIGN.md`, `docs/planning/BACKLOG.md`, dan `docs/RUNBOOK.md` (idempoten: tidak menimpa file yang sudah dikustomisasi).

Mode interaktif tanpa argumen menampilkan daftar file yang akan diubah, direset, dan dihapus sebelum konfirmasi. CLI lama tanpa profil tetap tersedia untuk penggantian metadata dan tidak menghapus pertanyaan. Setelah konfirmasi, tinjau docs/TECH-STACK.md, AGENTS.md dan STATUS.md. Ubah keputusan lanjutan secara manual.

## Pilih CI/CD

Diskusikan [kebijakan rilis](VERSIONING.md) serta [target dan pemulihan](DEPLOYMENT.md). Contoh pratinjau monorepo web dan API:

```bash
npm run kit:init -- --name Portal --description "Portal anggota" --stack monorepo --release draft --platforms linux --provider monorepo --deploy manual --environment staging --rollback manual --dry-run
```

Untuk distribusi desktop gunakan `--platforms linux,windows,macos` dengan `--provider none`. Opsi tanpa konfigurasi memakai `--release off`. Tinjau pilihan sebelum mengganti `--dry-run` dengan `--confirm-plan`.

## Environment dan dokumentasi

Di root Git, `npm run kit:setup` juga mengaktifkan [versi otomatis](../CONTRIBUTING.md#versi-otomatis-saat-commit). Jika Git baru diinisialisasi kemudian, jalankan `npm run hooks:install`. Sertakan direktori tersembunyi `.githooks` saat menyalin template.

Sesuaikan daftar nama wajib di `environment` dalam [konfigurasi](../kit.config.json) dan sertakan setiap nama dalam file contoh yang sesuai. Gunakan nilai contoh aman atau kosong. `npm run kit:setup` menyalin .env.example dan .dev.vars.example jika ada ke file lokal yang belum ada, lalu memeriksa isian. Isi nilai kosong secara lokal. `npm run kit:env` juga menerima variabel proses yang mengalahkan nilai file.

`npm run kit:docs` mengecek nama di template tanpa membutuhkan secret CI, referensi npm run dan tautan Markdown lokal inline di root, docs dan .github. Arsip sprint, URL eksternal dan fragmen heading tidak diperiksa. Lihat [strategi pengujian](TESTING.md).

## Memperbarui proyek turunan

Simpan .projectkit-baseline.json yang dibuat ketika profil diterapkan pada kit bersih. Commit pekerjaan lokal dahulu. Gunakan salinan sumber tepercaya dan tinjau diff sumber karena pembaruan berisi kode yang akan dijalankan.

```bash
npm run kit:update -- ../Projectkit
npm run kit:update -- ../Projectkit --apply
npm run verify
```

Pratinjau hanya membaca file. Perubahan lokal, file hilang atau baseline tidak cocok membatalkan seluruh penerapan. Gabungkan perubahan secara manual jika terjadi konflik. Daftar file yang dikelola ada di [update-kit.mjs](../scripts/update-kit.mjs). Bandingkan package.json, kit.config.json, workflow dan dokumen khusus proyek secara manual. Jika verifikasi gagal, pulihkan file yang diperbarui beserta baseline dari commit sebelum pembaruan.
