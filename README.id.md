![ProjectKit Banner](docs/assets/banner.png)

# ProjectKit

[![English](https://img.shields.io/badge/Lang-English-64748b?style=for-the-badge)](README.md) [![Bahasa Indonesia](https://img.shields.io/badge/Bahasa-Indonesia-2563eb?style=for-the-badge)](README.id.md)

![Node.js >= 22](https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square&logo=node.js&logoColor=white) ![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-0ea5e9?style=flat-square) ![Keep a Changelog](https://img.shields.io/badge/Changelog-Keep%20a%20Changelog%201.1.0-f59e0b?style=flat-square) ![SemVer](https://img.shields.io/badge/Versioning-SemVer%202.0.0-6366f1?style=flat-square) ![License](https://img.shields.io/badge/License-MIT-64748b?style=flat-square)

<!-- project-description:start -->
Starter kit proyek tanpa dependency untuk dokumentasi (`PRD`, `DESIGN`, `ADR`, `Runbook`, `Product/Sprint Backlog`), tata kelola AI agent (`AGENTS.md`), dan sinkronisasi versi SemVer.
<!-- project-description:end -->

<!-- kit-boilerplate-notice:start -->
> **Memakai template ini?** Klik **Use this template** di GitHub (atau salin folder ini secara lokal), lalu jalankan `npm run kit:init` untuk mengganti judul/deskripsi `ProjectKit`, lisensi, kontak keamanan, dan mereset `CHANGELOG.md` untuk proyek Anda (lihat [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md)).
<!-- kit-boilerplate-notice:end -->

## Panduan penggunaan

Tidak ada dependency npm eksternal yang wajib dipasang (`Node.js >= 22`).

### Untuk Developer

1. **Inisialisasi proyek:** jalankan `npm run kit:init` (interaktif atau via flag CLI; lihat [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md) untuk opsi dan adaptasi proyek non-Node).
2. **Lengkapi dokumen inti:** tetapkan ruang lingkup produk di [PRD.md](PRD.md), desain teknis di [DESIGN.md](DESIGN.md), alur kontribusi di [CONTRIBUTING.md](CONTRIBUTING.md), pelihara [CHANGELOG.md](CHANGELOG.md) sebagai sumber versi kanonikal (`## [Unreleased]` wajib berada di atas `## [X.Y.Z] - YYYY-MM-DD`), dan kelola Product Backlog serta Sprint Backlog opsional di [docs/planning/README.md](docs/planning/README.md).
3. **Verifikasi dan siapkan rilis.**

   ```bash
   # Jalankan pemeriksaan sintaks, tes, dokumen, dan versi yang sama dengan CI
   npm run verify

   # Validasi ketat (gagal jika masih ada placeholder {{...}})
   npm run kit:check:strict

   # Pratinjau rilis patch setelah menambahkan catatan Unreleased
   npm run release:prepare -- patch --dry-run

   # Periksa atau sinkronkan versi CHANGELOG.md ke seluruh package.json & package-lock.json
   npm run version:check
   npm run version:sync
   ```

Lihat [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) untuk aturan Semantic Versioning dan checklist rilis lengkap.

### Untuk AI Agents

1. **Mulai dari [AGENTS.md](AGENTS.md):** gunakan perintah kerja, peta direktori, serta batas `Selalu / Minta persetujuan dulu / Jangan pernah` sebagai acuan utama.
2. **Rujuk dokumen sumber kebenaran secara selektif:** baca hanya bagian yang relevan dengan tugas — [PRD.md](PRD.md) (ruang lingkup & acceptance criteria), [DESIGN.md](DESIGN.md) & [docs/adr/README.md](docs/adr/README.md) (arsitektur & API), [docs/planning/BACKLOG.md](docs/planning/BACKLOG.md) & Sprint Backlog aktif (Product Backlog & eksekusi sprint, jika dipakai), [SECURITY.md](SECURITY.md) & [CONTRIBUTING.md](CONTRIBUTING.md) (keamanan & DoD), atau [CHANGELOG.md](CHANGELOG.md) / [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) / [docs/RUNBOOK.md](docs/RUNBOOK.md) (rilis & operasional) — tanpa memuat seluruh repositori.
3. **Jalankan pemeriksaan sebelum selesai.** Perbarui tes, catat perubahan signifikan di `## [Unreleased]`, tandai informasi yang belum pasti sebagai `TBD`, lalu jalankan `npm run verify`. [CHANGELOG.md](CHANGELOG.md)

## Peta dokumen

![Peta Arsitektur ProjectKit](docs/assets/kit-overview.svg)

| File | Fungsi |
| --- | --- |
| [README.md](README.md) | Versi bahasa Inggris dari README ini |
| [PRD.md](PRD.md) | Mengapa produk dibuat, pengguna, ruang lingkup, kebutuhan, dan metrik keberhasilan |
| [DESIGN.md](DESIGN.md) | Pengalaman pengguna, arsitektur, data, API, keamanan, pengujian, dan rollout teknis |
| [CHANGELOG.md](CHANGELOG.md) | Sumber kebenaran versi dan riwayat perubahan yang dirilis |
| [AGENTS.md](AGENTS.md) | Instruksi kerja dan batas aman untuk coding agent di repositori |
| [STATUS.md](STATUS.md) | Rencana, progres, kendala, verifikasi, dan langkah berikutnya |
| [Profil stack](docs/STACK-PROFILES.md) | Inisialisasi, environment, dan pembaruan kit |
| [Strategi tes](docs/TESTING.md) | Skenario pengujian per stack |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Alur kontribusi, konvensi commit, review PR, dan Definition of Done |
| [SECURITY.md](SECURITY.md) | Kebijakan pelaporan kerentanan dan baseline keamanan |
| [LICENSE](LICENSE) | Ketentuan lisensi proyek |
| [kit.config.json](kit.config.json) | Konfigurasi validasi dokumen, secret scan, dan sinkronisasi versi |
| [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md) | Panduan bootstrap proyek baru, adopsi proyek eksisting, dan adaptasi lintas stack |
| [docs/adr/README.md](docs/adr/README.md) | Indeks ADR dan [0000-template.md](docs/adr/0000-template.md) untuk rekaman keputusan arsitektur |
| [docs/planning/README.md](docs/planning/README.md) | Alur kerja Product Backlog ([BACKLOG.md](docs/planning/BACKLOG.md)) & Sprint Backlog ([sprints/00-template.md](docs/planning/sprints/00-template.md)) opsional |
| [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) | Checklist sebelum, saat, dan setelah rilis (kanon alur rilis & SemVer) |
| [Versi](docs/VERSIONING.md) dan [deployment](docs/DEPLOYMENT.md) | Pilih rilis GitHub, platform build, persetujuan, pemeriksaan kesehatan dan rollback saat inisialisasi. Publikasi dan deploy awalnya nonaktif. |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | Panduan operasional layanan, penanganan insiden, dan pemulihan |
| [docs/assets/](docs/assets/logo.svg) | Aset visual: banner utama, logo, serta diagram arsitektur dan alur kerja SVG |

## Urutan kerja yang disarankan

![Alur Kerja ProjectKit](docs/assets/workflow-diagram.svg)

```text
PRD -> DESIGN -> implementasi -> verify -> CHANGELOG -> release:prepare -> publikasi
```

Jangan mengisi metrik, tanggal target, pemilik, atau keputusan yang belum diketahui. Gunakan `TBD` dan ubah setelah ada keputusan nyata.
