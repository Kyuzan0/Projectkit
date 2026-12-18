# Design — {{PROJECT_NAME}}

## Kontrol dokumen

| Atribut | Nilai |
| --- | --- |
| Status | Draft |
| Pemilik | TBD |
| PRD terkait | [PRD.md](PRD.md) |
| ADR terkait | TBD |
| Terakhir diperbarui | {{YYYY-MM-DD}} |

## 1. Ringkasan keputusan

{{Ringkas solusi yang dipilih, alasan utamanya, dan konsekuensi paling penting.}}

## 2. Konteks dan batasan

- Kebutuhan PRD yang dicakup: {{FR-001, NFR-001, ...}}
- Batas teknis: {{platform, runtime, data, kompatibilitas}}
- Batas produk: {{MVP, persona, pasar}}
- Keputusan yang tidak dibahas: {{di luar ruang lingkup}}

## 3. Prinsip desain

- **Jelas:** pengguna memahami status, pilihan, dan akibat tindakannya.
- **Aman secara default:** akses minimum, validasi server-side, dan tidak ada secret di log/UI.
- **Dapat dipulihkan:** kegagalan memiliki retry, rollback, atau langkah pemulihan yang eksplisit.
- **Terukur:** alur penting memiliki indikator hasil dan guardrail.

Tambahkan atau ganti prinsip sesuai konteks proyek.

## 4. Pengalaman pengguna

> Lewati atau ringkas bagian ini jika proyek non-UI (API, CLI, worker, atau library).

### Arsitektur informasi

```text
[Beranda]
├── [Area utama]
│   ├── [Daftar]
│   └── [Detail]
└── [Pengaturan]
```

### Alur utama

1. {{Pengguna memulai dari ...}}
2. {{Sistem meminta/menampilkan ...}}
3. {{Pengguna mengonfirmasi ...}}
4. {{Sistem menampilkan hasil ...}}

### State antarmuka wajib

Untuk setiap layar/komponen penting, definisikan:

- Initial/loading
- Empty
- Success
- Validation error
- System/network error
- Partial/permission denied
- Destructive confirmation dan hasil pemulihan

### Responsif dan aksesibilitas

- Breakpoint dan perilaku layout: {{isi}}
- Urutan fokus dan navigasi keyboard: {{isi}}
- Label, instruksi, dan error yang dapat dibaca screen reader: {{isi}}
- Kontras warna dan indikator nonwarna: {{isi}}
- Reduced motion dan target sentuh: {{isi}}

## 5. Arsitektur sistem

```text
[Client] -> [API/Service] -> [Database]
                 |
                 +-> [Queue/Worker/Provider]
```

### Komponen dan tanggung jawab

| Komponen | Tanggung jawab | Tidak bertanggung jawab atas |
| --- | --- | --- |
| {{Komponen A}} | {{Batas tugas}} | {{Batas eksplisit}} |
| {{Komponen B}} | {{Batas tugas}} | {{Batas eksplisit}} |

### Alur data kritis

1. {{Input masuk dan divalidasi}}
2. {{Otorisasi/kepemilikan diverifikasi}}
3. {{Perubahan state dilakukan secara atomik/idempoten}}
4. {{Efek samping diproses}}
5. {{Hasil dan audit dicatat tanpa data rahasia}}

## 6. Model data

| Entitas | Field penting | Aturan/invarian | Retensi |
| --- | --- | --- | --- |
| {{Entity}} | {{id, status, ...}} | {{unik, ownership, state}} | {{durasi}} |

Catat migrasi, indeks, foreign key, soft delete, dan strategi kompatibilitas jika relevan.

## 7. Kontrak API atau antarmuka

### {{METHOD}} /{{path}}

- **Aktor/izin:** {{role/scope}}
- **Request:** {{schema ringkas atau tautan}}
- **Response:** {{schema ringkas atau tautan}}
- **Error:** {{kode stabil dan kondisi}}
- **Idempotensi:** {{key/aturan retry}}
- **Rate limit:** {{kebijakan}}

Jika proyek bukan API, gunakan bagian ini untuk event, CLI, SDK, file format, atau kontrak antarmuka lain.

## 8. State machine dan konkurensi

| State awal | Aksi | State akhir | Guard | Efek samping |
| --- | --- | --- | --- | --- |
| {{state}} | {{action}} | {{state}} | {{condition}} | {{effect}} |

- Sumber kebenaran state: {{isi}}
- Strategi optimistic/pessimistic locking: {{isi}}
- Perilaku request duplikat: {{isi}}
- Recovery job yang terhenti: {{isi}}

## 9. Keamanan dan privasi

Baseline keamanan kanonikal mengacu pada [SECURITY.md](SECURITY.md). Bagian ini merinci desain keamanan spesifik arsitektur proyek:

- Trust boundary: {{client, service, vendor, admin}}
- Authentication & session: {{mekanisme}}
- Authorization & ownership: {{role/scope/ownership; deny by default}}
- Input/output validation: {{mekanisme di boundary}}
- Secret management: {{lokasi aman, rotasi}}
- Data sensitif: {{klasifikasi, enkripsi, retensi, penghapusan}}
- Abuse controls: {{rate limit, quota, anomaly detection}}

Jika proyek mengirim telemetri, jelaskan tujuan dan daftar field per event, mekanisme persetujuan atau pengaturan pengguna yang berlaku, aturan redaksi, masa retensi, dan pengujian ketika pengiriman dinonaktifkan.

### Threats utama

| Threat | Skenario | Kontrol | Residual risk |
| --- | --- | --- | --- |
| {{Threat}} | {{Skenario}} | {{Kontrol}} | {{Risiko tersisa}} |

## 10. Reliabilitas dan observabilitas

- SLO/SLI: {{target}}
- Log terstruktur: {{event dan field aman}}
- Metrics: {{latency, error, saturation, business outcome}}
- Tracing/correlation ID: {{strategi}}
- Alert & respons insiden: {{kondisi, penerima}}; prosedur operasional dicatat di [docs/RUNBOOK.md](docs/RUNBOOK.md).
- Backup/restore dan disaster recovery: {{RPO/RTO}}

## 11. Strategi pengujian

| Lapisan | Yang diverifikasi | Contoh kasus |
| --- | --- | --- |
| Unit | Aturan bisnis murni | batas, transisi, validasi |
| Integration | Database/provider/queue | transaksi, retry, timeout |
| Contract | Stabilitas antarmuka | request/response/event |
| End-to-end | Alur pengguna kritis | happy path dan kegagalan utama |
| Security | Kontrol akses/input | IDOR, injection, secret leak |

## 12. Rollout dan rollback teknis

Bagian ini mengatur mekanik deploy, migrasi, dan rollback teknis (strategi peluncuran produk ada di [PRD.md](PRD.md)).

1. {{Migrasi kompatibel ke belakang}}
2. {{Deploy kode dalam keadaan aman/flag off}}
3. {{Aktifkan bertahap dan pantau}}
4. {{Hapus kompatibilitas lama setelah aman}}

- Kriteria go/no-go teknis: {{isi}}
- Kriteria rollback teknis: {{isi}}
- Langkah rollback: {{isi}}

## 13. Alternatif yang dipertimbangkan

| Opsi | Kelebihan | Kekurangan | Keputusan |
| --- | --- | --- | --- |
| {{Opsi A}} | {{isi}} | {{isi}} | Dipilih/Ditolak |

Gunakan ADR di [docs/adr/README.md](docs/adr/README.md) untuk keputusan yang berdampak panjang atau sulit dibalik.

## 14. Pertanyaan terbuka

| ID | Pertanyaan | Pemilik | Status |
| --- | --- | --- | --- |
| DQ-001 | {{Pertanyaan}} | TBD | Open |
