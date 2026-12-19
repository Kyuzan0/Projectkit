# AGENTS.md — {{PROJECT_NAME}}

<!-- onboarding:start -->
## Diskusi pertama untuk proyek turunan

1. Sebelum inisialisasi, tanyakan proyek tentang apa, siapa penggunanya, fitur utama, batasan, dan kriteria sukses. Gali pilihan tech stack, runtime, database, hosting, serta kebutuhan tes. Jangan ulangi informasi yang sudah diberikan.
2. Sebelum konfirmasi, diskusikan mode rilis, platform, Docker, target deploy per modul, staging/production, persetujuan, backup, health check, dan rollback. Catat di [DEPLOYMENT.md](docs/DEPLOYMENT.md). Terapkan pilihan melalui kit:init. Jangan mengaktifkan publikasi atau deploy tanpa keputusan pengguna.
3. Diskusikan pilihan dan konsekuensinya. Jalankan pratinjau dengan `--dry-run` sesuai [panduan profil](docs/STACK-PROFILES.md), lalu rangkum keputusan, struktur folder, perintah, dampak reset changelog, serta daftar pembersihan file bawaan template: **dihapus** (`docs/PROJECT-KIT.md`, `docs/assets/*`, kecuali pengguna meminta `--keep-template-assets`), **direset riwayatnya** (`CHANGELOG.md`, `STATUS.md`), dan **direset ke kerangka bersih** (`README.md`, `README.id.md`, `PRD.md`, `DESIGN.md`, `docs/planning/BACKLOG.md`, `docs/RUNBOOK.md`). Tunggu persetujuan eksplisit pengguna.
4. Setelah disetujui, jalankan `kit:init` dengan profil dan `--confirm-plan`. Blok pertanyaan ini dihapus otomatis dan dokumen bawaan dibersihkan ke kerangka siap pakai (idempoten). Lengkapi `README.md`, `README.id.md`, `PRD.md`, `DESIGN.md`, `docs/planning/BACKLOG.md`, `docs/RUNBOOK.md`, `docs/TESTING.md`, `AGENTS.md`, dan `STATUS.md` berdasarkan hasil diskusi. Jalankan `npm run verify` dan `npm run kit:check:strict` sebelum menyerahkan.
5. Jika mengadopsi kit ke proyek yang sudah berjalan, ikuti [panduan adopsi proyek eksisting](docs/PROJECT-KIT.md): buat branch terpisah, gabungkan file bawaan (`package.json`, `README`, `CHANGELOG`) tanpa menimpa, pertahankan riwayat dengan `--no-reset-changelog`, dan cek konflik hook sebelum menjalankan `kit:setup` atau `hooks:install`.
<!-- onboarding:end -->

## Tujuan proyek

{{Jelaskan tujuan proyek dalam 1-3 kalimat. Gunakan `PRD.md` untuk ruang lingkup produk dan `DESIGN.md` untuk keputusan pengalaman/teknis.}}

## Perintah kerja

```bash
npm run verify             # pemeriksaan sintaks skrip, unit test, dokumen, secret scan, dan versi
npm run check:scripts      # periksa sintaks skrip Node.js ProjectKit
npm run kit:check          # validasi dokumen inti, secret scan dasar, dan sinkronisasi versi
npm run kit:check:strict   # validasi ketat (gagal jika masih ada placeholder {{...}})
npm run kit:test           # jalankan unit test skrip project kit
npm run version:print      # tampilkan versi setelah pemeriksaan sinkronisasi
npm run version:check      # pemeriksaan versi tanpa perubahan file
npm run version:sync       # sinkronkan versi CHANGELOG.md ke seluruh package.json & lockfile
npm run kit:init           # inisialisasi proyek baru & bersihkan boilerplate (--dry-run, --keep-template-assets)
npm run kit:setup          # buat environment lokal dan aktifkan hook di repo Git
npm run hooks:install      # aktifkan auto-version setelah clone atau git init
git commit -m "fix: ringkasan"  # hanya bila pengguna meminta commit, hook membaca -m
npm run kit:env            # periksa isian wajib tanpa mencetak nilai
npm run kit:ci             # validasi kebijakan CI/CD tanpa publikasi
npm run kit:docs           # periksa template, tautan lokal dan skrip npm
npm run kit:update -- ../Projectkit  # pratinjau pembaruan proyek turunan
npm run release:prepare -- patch --dry-run  # pratinjau pembaruan changelog dan manifest
```

Tambahkan perintah `install`, `dev`, `lint`, `typecheck`, `test`, `test (single file)`, `build`, dan `migrate` setelah stack aplikasi dipilih. Sertakan langkah verifikasi yang berlaku di `npm run verify` agar pemeriksaan lokal dan CI memakai perintah yang sama.

## Struktur direktori

- [README.md](README.md), [README.id.md](README.id.md), [LICENSE](LICENSE), [kit.config.json](kit.config.json), [.env.example](.env.example): ringkasan proyek, lisensi, konfigurasi kit, dan template environment
- [PRD.md](PRD.md), [DESIGN.md](DESIGN.md), [CHANGELOG.md](CHANGELOG.md), [SECURITY.md](SECURITY.md), [CONTRIBUTING.md](CONTRIBUTING.md): dokumen tata kelola inti
- `docs/`: panduan ([PROJECT-KIT.md](docs/PROJECT-KIT.md)), [RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md), [RUNBOOK.md](docs/RUNBOOK.md), [adr/](docs/adr/README.md), [planning/](docs/planning/README.md), dan aset visual (`docs/assets/`)
- `scripts/`: skrip validasi, sinkronisasi versi, inisialisasi, dan `__tests__/`
- `.github/`: template PR/Issue, [CODEOWNERS](.github/CODEOWNERS), [dependabot.yml](.github/dependabot.yml), dan workflow CI
- {{app_source_dirs}}: TBD

Untuk monorepo atau modul dengan konvensi khusus, tempatkan `AGENTS.md` tambahan di subdirektori terkait; instruksi terdekat dengan file yang diubah berlaku lebih dulu.

## Sumber kebenaran

- [Versioning](docs/VERSIONING.md) dan [Deployment](docs/DEPLOYMENT.md) menjelaskan rilis, persetujuan, target, pemeriksaan kesehatan, serta pemulihan.

- [STATUS.md](STATUS.md) di root mencatat pekerjaan aktif dan hasil terakhir. Baca sebelum memulai atau melanjutkan tugas.

- [PRD.md](PRD.md): tujuan, kebutuhan, prioritas, persona, dan acceptance criteria.
- [DESIGN.md](DESIGN.md): UX, arsitektur, model data, kontrak API, keamanan arsitektural, dan rollout teknis.
- [SECURITY.md](SECURITY.md): baseline keamanan dan kebijakan pelaporan kerentanan.
- [CONTRIBUTING.md](CONTRIBUTING.md): alur branch/commit, review PR, dan Definition of Done.
- [CHANGELOG.md](CHANGELOG.md) & [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md): versi kanonikal, catatan perubahan, dan prosedur rilis.
- [docs/adr/README.md](docs/adr/README.md) & [docs/RUNBOOK.md](docs/RUNBOOK.md): keputusan arsitektur jangka panjang dan prosedur operasional.
- [docs/planning/README.md](docs/planning/README.md) & [docs/planning/BACKLOG.md](docs/planning/BACKLOG.md): prioritas Product Backlog dan Sprint Backlog aktif di `docs/planning/sprints/` (jika dipakai; baca hanya Sprint Backlog aktif, jangan memuat arsip sprint lama).

Baca hanya dokumen yang relevan dengan tugas; jangan memuat seluruh repositori tanpa kebutuhan.

## Batas kerja (Boundaries)

### Selalu (Always)

- Selalu perbarui [STATUS.md](STATUS.md) sebagai papan *handoff* pekerjaan aktif (bukan arsip riwayat) saat membuat atau mengubah rencana, mencapai tahap penting, menemukan atau mengatasi kendala, dan sebelum menyerahkan hasil. Kelompokkan per tugas dengan status `Direncanakan`, `Berjalan`, `Terhambat`, atau `Selesai` (sertakan versi, mis. `Selesai · vX.Y.Z`), beserta sisa pekerjaan dan titik lanjut bila sesi terputus. Pertahankan tugas lain yang masih aktif atau lintas versi.
- Pertahankan tugas `Selesai` selama siklus/versi berjalan agar bukti verifikasi tetap tersedia saat review PR. Hapus tugas `Selesai` dan log verifikasi lama hanya saat masuk ke versi rilis berikutnya atau memulai siklus kerja baru setelah review/merge (bukan otomatis di setiap commit auto-version), dan hanya setelah jejak permanennya tercatat di sumber kanonikal ([CHANGELOG.md](CHANGELOG.md), [DESIGN.md](DESIGN.md)/`docs/adr/`, [docs/RUNBOOK.md](docs/RUNBOOK.md), [docs/TESTING.md](docs/TESTING.md), atau backlog/issue).
- Jika ada masalah, segera beri tahu pengguna dan catat dampak, upaya yang sudah dicoba, serta tindakan atau keputusan yang diperlukan tanpa data sensitif.
- Pada `## Verifikasi`, catat hanya perintah dan hasil verifikasi terbaru untuk tugas aktif dan baseline versi berjalan (bila tidak ada tugas aktif, sisakan ringkasan 1–3 baris baseline terakhir), termasuk pemeriksaan yang belum dijalankan beserta alasannya. Tandai selesai hanya setelah kriteria penerimaan dan Definition of Done terpenuhi. Tautkan backlog atau issue bila tersedia.

- Ikuti pola kode yang sudah ada sebelum menambah abstraksi atau dependency baru; buat perubahan sekecil mungkin yang tetap mudah diuji.
- Perbarui tes untuk perilaku yang berubah (termasuk uji negatif/kegagalan untuk perubahan akses atau keamanan) dan jalankan `npm run verify` serta pemeriksaan platform yang relevan sebelum selesai.
- Catat perubahan signifikan di `## [Unreleased]` pada [CHANGELOG.md](CHANGELOG.md), lalu penuhi seluruh Definition of Done di [CONTRIBUTING.md](CONTRIBUTING.md).
- Tandai informasi yang belum pasti sebagai `TBD` daripada mengarang requirement, metrik, credential, atau hasil tes.

### Minta persetujuan dulu (Ask First)

- Sebelum tindakan destruktif, perubahan produksi, migrasi data berisiko, atau operasi eksternal yang sulit dibatalkan.
- Sebelum mengubah alur autentikasi/otorisasi, kontrak publik, atau menambah dependency eksternal baru.

### Jangan pernah (Never)

- Menyimpan, menampilkan, atau meng-commit password, token, private key, secret, atau data sensitif di kode, fixture, log, error, screenshot, atau dokumentasi (patuhi [SECURITY.md](SECURITY.md)).
- Menghapus atau menimpa perubahan pengguna yang tidak terkait dengan tugas.
- Melewati pemeriksaan wajib (`npm run kit:check`, tes, lint) atau memalsukan hasil verifikasi.

## Konvensi proyek

- Runtime dan package manager: TBD
- Gaya kode/formatter: mengikuti [.editorconfig](.editorconfig) (detail stack: TBD)
- Strategi branch dan commit: lihat [CONTRIBUTING.md](CONTRIBUTING.md)
- Lingkungan deploy dan approval: TBD
