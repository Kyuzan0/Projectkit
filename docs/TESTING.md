# Strategi pengujian

Pilih baris sesuai [profil](STACK-PROFILES.md). Isi perintah nyata di AGENTS.md dan jalankan pemeriksaan rutin yang sama di lokal dan CI melalui `npm run verify`. Catat hasil dan kendala di [STATUS.md](../STATUS.md).

| Profil | Skenario berhasil | Skenario gagal atau batas |
| --- | --- | --- |
| node | Unit aturan bisnis dan kontrak respons API | Input kosong, izin ditolak, layanan tidak tersedia |
| react | Render, navigasi keyboard, alur utama di browser | Loading, data kosong, kegagalan jaringan, layar sempit |
| cloudflare | Request Worker dengan binding lokal | Binding hilang, timeout, respons upstream gagal |
| monorepo | Tes per paket dan kontrak web/API | Versi kontrak berbeda, migrasi gagal di database sementara |
| laravel | Feature test dan migrasi pada database uji | Validasi gagal, akses lintas pengguna ditolak, rollback |
| extension | Pertukaran pesan dengan native host | Izin dicabut, host tidak terpasang, pesan tidak valid |
| go | `go test ./...` untuk layanan/handler | Timeout context, input tidak valid, error dependensi |
| python | `pytest` untuk logika inti dan CLI | Dependency hilang, input rusak, exit code nonzero |
| desktop | Build UI + pengujian alur inti aplikasi | IPC gagal, izin OS ditolak, pembaruan artefak rusak |
| custom | Alur utama sesuai PRD | Pemulihan setelah kegagalan dependensi |

## Isian proyek

- Alur prioritas dan kriteria penerimaan dari PRD — TBD
- Data sintetis, layanan tiruan dan cara reset lingkungan uji — TBD
- Perintah satu tes, seluruh tes, build dan pemeriksaan sebelum rilis — TBD
- Matriks OS, browser dan versi runtime yang didukung — TBD
- Penanggung jawab dan bukti hasil CI — TBD

Gunakan database uji terisolasi untuk migrasi dan simulasi pemulihan. Pisahkan deploy dan perubahan data produksi dari tes rutin. Sebelum membagikan laporan, periksa agar log, rekaman browser, dan screenshot bebas data sensitif.
