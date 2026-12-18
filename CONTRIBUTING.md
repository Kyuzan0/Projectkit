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
