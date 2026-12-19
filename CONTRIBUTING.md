# Panduan Kontribusi

## Sebelum mulai

1. Pastikan kebutuhan atau masalah memiliki konteks dan acceptance criteria (jika memakai alur sprint, pastikan item berstatus `Ready` di Product Backlog [docs/planning/BACKLOG.md](docs/planning/BACKLOG.md) dan telah ditarik ke Sprint Backlog aktif).
2. Baca bagian [PRD.md](PRD.md) dan [DESIGN.md](DESIGN.md) yang relevan.
3. Untuk keputusan besar atau sulit dibalik, buat ADR dari [docs/adr/0000-template.md](docs/adr/0000-template.md) (lihat [docs/adr/README.md](docs/adr/README.md)).

## Branch dan commit

- Gunakan branch singkat dan deskriptif, misalnya `feat/login-passkey` atau `fix/invoice-rounding`.
- Buat commit terfokus; jangan mencampur refactor tidak terkait dengan perubahan perilaku.
- Format commit mengikuti Conventional Commits: `type(scope): ringkasan`, misalnya `feat(auth): add passkey enrollment`.

Tipe standar (`@commitlint/config-conventional`): `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`. Untuk perbaikan keamanan, gunakan `fix(security): ...` (atau tipe relevan dengan scope `security`).

Untuk perubahan yang memutus kompatibilitas (*breaking change*), tambahkan `!` setelah tipe/scope (mis. `feat(api)!: ubah format respons`) atau sertakan `BREAKING CHANGE:` di footer commit.

## Versi otomatis saat commit

Jalankan `npm run hooks:install` sekali per clone atau gunakan `npm run kit:setup` setelah `git init`. Instalasi mengatur `core.hooksPath` lokal ke `.githooks`. Jika hook lain sudah aktif, integrasikan `node scripts/auto-version.mjs --hook` di akhir pre-commit yang ada dan pertahankan pemeriksaan sebelumnya.

1. Tulis catatan perubahan di `## [Unreleased]`, lalu stage file yang akan disertakan. Periksa `git diff --cached`. Gunakan `git add` dahulu jika ada perubahan manifest, lockfile, konfigurasi kit, atau changelog.
2. Jalankan `npm run verify`. Hook memeriksa sinkronisasi versi, memindahkan catatan ke entri rilis dan menyertakan file versi di commit yang sama. Jika catatan kosong, hook menggunakan subjek commit yang tersedia atau keterangan umum.
3. Cek `npm run version:print` dan `git status --short`. Hook tidak membuat tag, push, atau publikasi.

| Cara commit | Kenaikan |
| --- | --- |
| `git commit -m "fix: perbaiki tampilan"` atau commit dokumentasi | patch |
| `git commit -m "feat(web): tambah pencarian"` | minor |
| `git commit -m "feat(api)!: ubah kontrak"` | major |
| `git commit -m "refactor: migrasi" -m "BREAKING CHANGE: format baru"` | major |

Hook membaca argumen `-m` atau `--message` dari proses Git induk melalui PowerShell dan CIM di Windows, `/proc` di Linux, atau `ps` di macOS. Pesan yang baru ditulis di editor, masukan dari file, dan proses yang tidak dapat dibaca memicu peringatan dan memakai patch. Gunakan `npm run kit:commit -- "feat: ringkasan"` untuk kompatibilitas lintas platform atau atur `AUTO_RELEASE_TYPE` untuk satu commit. Nilai eksplisit `patch`, `minor`, atau `major` diutamakan.

Kontrol opsional hook:

- `SKIP_AUTO_RELEASE=1`: melewati kenaikan versi dan catatan changelog untuk satu commit.
- `AUTO_RELEASE_DRY_RUN=1`: menampilkan pratinjau kenaikan versi tanpa menulis atau men-stage file.
- `versionSync.skipCommitTypes` di `kit.config.json`: daftar tipe Conventional Commit non-breaking (mis. `["docs", "chore", "test", "ci", "style"]`) yang tidak memicu kenaikan versi. Commit `Merge`, `Revert`, `fixup!`, `squash!`, `chore(release):`, dan `release:` otomatis dilewati kecuali `AUTO_RELEASE_TYPE` ditentukan.

Untuk rilis eksplisit ikuti [checklist rilis](docs/RELEASE-CHECKLIST.md) dan stage semua hasilnya. Versi yang sudah lebih tinggi dari HEAD dipertahankan.

Commit tanpa perubahan staged tidak memicu kenaikan. Hindari commit dengan argumen path. Jika commit batal setelah pre-commit, periksa index dan perubahan versi sebelum mencoba lagi. Untuk mematikan instalasi kit, periksa bahwa `git config --local --get core.hooksPath` masih bernilai `.githooks`, lalu jalankan `git config --local --unset core.hooksPath`.

## Pull request

PR harus menjelaskan:

- Masalah dan alasan perubahan.
- Solusi dan trade-off.
- Cara memverifikasi perubahan.
- Risiko, migrasi, rollout, dan rollback jika relevan.
- Screenshot atau rekaman untuk perubahan UI.
- Perubahan kontrak, data, keamanan, atau operasional.

Gunakan template di [.github/pull_request_template.md](.github/pull_request_template.md).

## Pemeriksaan minimum

```bash
npm run verify
```

Hubungkan `lint`, `typecheck`, unit/integration test, dan `build` yang berlaku ke `verify` setelah stack aplikasi tersedia. Untuk rilis, ikuti [checklist rilis](docs/RELEASE-CHECKLIST.md).

## Definition of Done

Dokumen ini adalah sumber kanonikal Definition of Done proyek:

- Acceptance criteria terpenuhi.
- [STATUS.md](STATUS.md) mencatat progres terakhir, kendala, hasil verifikasi, dan tindak lanjut.
- Tes relevan ditambah/diperbarui dan lulus (termasuk uji negatif untuk perubahan akses/keamanan).
- Error, empty, loading, permission, dan edge state ditangani bila relevan.
- Dokumentasi, kontrak, migrasi, [docs/RUNBOOK.md](docs/RUNBOOK.md), dan [CHANGELOG.md](CHANGELOG.md) (`## [Unreleased]`) diperbarui bila relevan.
- Perubahan tidak menambah secret, data sensitif, atau akses berlebih ([SECURITY.md](SECURITY.md)).
- Rollout dan rollback dapat dijelaskan untuk perubahan berisiko.
