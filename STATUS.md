# Status — ProjectKit
<!-- projectkit:initial-status -->

Diperbarui 2026-12-19 · Versi berjalan `v0.1.5` · **Selesai**

## Rencana

Menggabungkan pembaruan `origin/main` (pembersihan template `kit:init`, profil multi-stack, perbaikan workflow, dan penguatan validasi/keamanan) dengan panduan adopsi proyek eksisting serta kebijakan `STATUS.md` sebagai papan *handoff* pekerjaan aktif (Opsi C).

## Progres

### [Selesai · v0.1.5] Panduan adopsi proyek eksisting
- [x] Tambahkan bagian adopsi proyek eksisting di [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md), pointer ringkas di blok onboarding [AGENTS.md](AGENTS.md), dan pembaruan peta dokumen di [README.id.md](README.id.md) serta [README.md](README.md).

### [Selesai · v0.1.5] Kebijakan `STATUS.md` sebagai papan handoff aktif (Opsi C)
- [x] Perbarui aturan retensi & *graduation check* di [AGENTS.md](AGENTS.md), [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md), dan [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md).
- [x] Rampingkan [STATUS.md](STATUS.md) dan selaraskan template awal pada [scripts/init-project.mjs](scripts/init-project.mjs).

### [Selesai · v0.1.5] Penggabungan pembaruan audit internal & multi-stack (`origin/main`)
- [x] Selesaikan merge conflict pada [CHANGELOG.md](CHANGELOG.md), [STATUS.md](STATUS.md), dan [scripts/init-project.mjs](scripts/init-project.mjs) tanpa kehilangan perubahan lokal maupun `origin/main` (`scripts/templates.mjs`, `kit.config.schema.json`, profil `go`/`python`/`desktop`, perbaikan workflow/secret scan/auto-version).

## Kendala

Workflow baru belum dijalankan di GitHub atau hosting eksternal. Runner lintas OS, izin publikasi, reviewer environment, dan kredensial provider memerlukan validasi pada proyek turunan. Publikasi serta deploy template tetap nonaktif.

## Verifikasi

- `npm run verify` → lulus (`check:scripts`, `kit:test` **32/32**, `kit:check`, `kit:docs`, `kit:ci`, manifest sinkron pada `0.1.5`).
- `git diff --check` → lulus.

## Langkah berikutnya

- Lakukan commit merge dan push ke `origin/main`.
- Saat memulai versi rilis berikutnya atau siklus tugas baru, bersihkan tiga blok `[Selesai · v0.1.5]` di atas setelah perubahan di `## [Unreleased]` pada [CHANGELOG.md](CHANGELOG.md) dirilis.
- Pada proyek turunan, siapkan [adaptor deploy](docs/DEPLOYMENT.md), aktifkan proteksi environment, lalu uji build manual dan staging sebelum publikasi produksi.
<!-- /projectkit:initial-status -->
