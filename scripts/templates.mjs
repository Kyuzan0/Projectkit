export const TEMPLATE_REMOVE_FILES = [
  "docs/PROJECT-KIT.md",
  "docs/assets/banner.png",
  "docs/assets/kit-overview.svg",
  "docs/assets/logo.svg",
  "docs/assets/workflow-diagram.svg",
];

export function isBoilerplateReadme(content) {
  return /<!--\s*kit-boilerplate-notice:start\s*-->/.test(content) || /^#\s+ProjectKit\s*$/m.test(content);
}

export function isBoilerplatePrd(content) {
  return /^#\s+PRD\s+—\s+\{\{PROJECT_NAME\}\}/m.test(content);
}

export function isBoilerplateDesign(content) {
  return /^#\s+Design\s+—\s+\{\{PROJECT_NAME\}\}/m.test(content);
}

export function isBoilerplateBacklog(content) {
  return /^#\s+Product Backlog\s+—\s+\{\{PROJECT_NAME\}\}/m.test(content);
}

export function isBoilerplateRunbook(content) {
  return /^#\s+Runbook Operasional\s+—\s+\{\{PROJECT_NAME\}\}/m.test(content);
}

export function buildReadmeEn({ name, description }) {
  return `# ${name}

[![English](https://img.shields.io/badge/Lang-English-2563eb?style=for-the-badge)](README.md) [![Bahasa Indonesia](https://img.shields.io/badge/Lang-Bahasa-Indonesia-64748b?style=for-the-badge)](README.id.md)

<!-- project-description:start -->
${description}
<!-- project-description:end -->

## Overview

${description}

## Getting started

\`\`\`bash
npm run kit:setup
npm run kit:env
\`\`\`

## Verification

\`\`\`bash
npm run verify
\`\`\`

## Documentation

- [PRD.md](PRD.md) — Product scope, requirements, and success metrics
- [DESIGN.md](DESIGN.md) — Technical architecture, data model, APIs, and security
- [AGENTS.md](AGENTS.md) — Working instructions and boundaries for AI agents
- [STATUS.md](STATUS.md) — Current plan, progress, blockers, and verification
- [CHANGELOG.md](CHANGELOG.md) — Release history and canonical version source
- [CONTRIBUTING.md](CONTRIBUTING.md) — Contribution workflow and Definition of Done
- [SECURITY.md](SECURITY.md) — Vulnerability reporting and security baseline
- [docs/RUNBOOK.md](docs/RUNBOOK.md) — Operations, incident response, and recovery
- [docs/TECH-STACK.md](docs/TECH-STACK.md) — Stack decisions and constraints
- [docs/TESTING.md](docs/TESTING.md) — Test strategy
- [docs/VERSIONING.md](docs/VERSIONING.md) & [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Release and deployment workflow
- [docs/adr/README.md](docs/adr/README.md) — Architecture Decision Records
- [docs/planning/README.md](docs/planning/README.md) — Product & Sprint Backlog workflow
`;
}

export function buildReadmeId({ name, description }) {
  return `# ${name}

[![English](https://img.shields.io/badge/Lang-English-64748b?style=for-the-badge)](README.md) [![Bahasa Indonesia](https://img.shields.io/badge/Lang-Bahasa-Indonesia-2563eb?style=for-the-badge)](README.id.md)

<!-- project-description:start -->
${description}
<!-- project-description:end -->

## Ringkasan

${description}

## Mulai cepat

\`\`\`bash
npm run kit:setup
npm run kit:env
\`\`\`

## Verifikasi

\`\`\`bash
npm run verify
\`\`\`

## Dokumentasi

- [PRD.md](PRD.md) — Ruang lingkup produk, kebutuhan, dan metrik keberhasilan
- [DESIGN.md](DESIGN.md) — Arsitektur teknis, model data, kontrak API, dan keamanan
- [AGENTS.md](AGENTS.md) — Instruksi kerja dan batas aman untuk AI agent
- [STATUS.md](STATUS.md) — Rencana, progres, kendala, dan hasil verifikasi terkini
- [CHANGELOG.md](CHANGELOG.md) — Riwayat perubahan dan sumber versi kanonikal
- [CONTRIBUTING.md](CONTRIBUTING.md) — Alur kontribusi dan Definition of Done
- [SECURITY.md](SECURITY.md) — Kebijakan pelaporan kerentanan dan baseline keamanan
- [docs/RUNBOOK.md](docs/RUNBOOK.md) — Operasional layanan, penanganan insiden, dan pemulihan
- [docs/TECH-STACK.md](docs/TECH-STACK.md) — Keputusan teknologi dan batasan
- [docs/TESTING.md](docs/TESTING.md) — Strategi pengujian
- [docs/VERSIONING.md](docs/VERSIONING.md) & [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Alur rilis dan deployment
- [docs/adr/README.md](docs/adr/README.md) — Rekaman keputusan arsitektur (ADR)
- [docs/planning/README.md](docs/planning/README.md) — Alur Product & Sprint Backlog
`;
}

export function buildPrdSkeleton({ name, description, date }) {
  return `# PRD — ${name}

## Kontrol dokumen

| Atribut | Nilai |
| --- | --- |
| Status | Draft |
| Pemilik | TBD |
| Target rilis | TBD |
| Terakhir diperbarui | ${date} |

## 1. Ringkasan

${description}

## 2. Latar belakang dan masalah

TBD

## 3. Tujuan dan non-tujuan

- **Tujuan:** TBD
- **Non-tujuan:** TBD

## 4. Pengguna dan ruang lingkup

- **Persona utama:** TBD
- **MVP:** TBD
- **Di luar ruang lingkup:** TBD

## 5. Kebutuhan fungsional

| ID | Kebutuhan | Prioritas | Kriteria penerimaan |
| --- | --- | --- | --- |
| FR-001 | TBD | Must | TBD |

## 6. Kebutuhan non-fungsional

| ID | Area | Target terukur |
| --- | --- | --- |
| NFR-001 | Keamanan | Mengacu pada [SECURITY.md](SECURITY.md) |

## 7. Metrik keberhasilan

| Metrik | Baseline | Target | Sumber data |
| --- | --- | --- | --- |
| TBD | TBD | TBD | TBD |

## 8. Risiko & pertanyaan terbuka

- TBD
`;
}

export function buildDesignSkeleton({ name, date }) {
  return `# Design — ${name}

## Kontrol dokumen

| Atribut | Nilai |
| --- | --- |
| Status | Draft |
| Pemilik | TBD |
| PRD terkait | [PRD.md](PRD.md) |
| ADR terkait | TBD |
| Terakhir diperbarui | ${date} |

## 1. Ringkasan keputusan

TBD

## 2. Konteks dan batasan

TBD

## 3. Pengalaman pengguna

TBD

## 4. Arsitektur sistem

TBD

## 5. Model data

TBD

## 6. Kontrak API atau antarmuka

TBD

## 7. Keamanan dan privasi

Baseline keamanan kanonikal mengacu pada [SECURITY.md](SECURITY.md).

TBD

## 8. Reliabilitas dan observabilitas

Prosedur operasional dan respons insiden dicatat di [docs/RUNBOOK.md](docs/RUNBOOK.md).

TBD

## 9. Strategi pengujian

Lihat [docs/TESTING.md](docs/TESTING.md).

TBD

## 10. Rollout dan rollback teknis

TBD

## 11. Alternatif & pertanyaan terbuka

Catat keputusan jangka panjang di [docs/adr/README.md](docs/adr/README.md).

TBD
`;
}

export function buildBacklogSkeleton({ name, date }) {
  return `# Product Backlog — ${name}

| Atribut | Nilai |
| --- | --- |
| Terakhir diperbarui | ${date} |
| Pemilik Backlog | TBD |
| Tracker eksternal (opsional) | TBD |

> **Batas isi file ini:** dokumen ini adalah **Product Backlog**. Progres harian dikelola terpisah di \`docs/planning/sprints/sprint-NN.md\` — lihat [docs/planning/README.md](README.md).

## Definition of Ready (DoR)

- Merujuk masalah atau ID stabil di [PRD.md](../../PRD.md) / [DESIGN.md](../../DESIGN.md) / ADR.
- Memiliki kriteria penerimaan yang jelas dan dapat diuji.
- Ketergantungan dan risiko utama sudah diidentifikasi.
- Lihat *Definition of Done* di [CONTRIBUTING.md](../../CONTRIBUTING.md).

## Siap masuk sprint (Ready)

| ID | Item | Ref (PRD/DESIGN/ADR) | Prioritas | Ukuran | Status | Target Sprint |
| --- | --- | --- | --- | --- | --- | --- |

## Sedang berjalan di sprint (In Sprint)

Saat sprint ditutup, item \`Done\` dicatat di [CHANGELOG.md](../../CHANGELOG.md) lalu dihapus dari tabel ini.

| ID | Item | Ref | Sprint Aktif | Catatan |
| --- | --- | --- | --- | --- |

## Perlu penyempurnaan (Needs Refinement)

| ID | Item | Ref | Pertanyaan / syarat agar Ready | Pemilik |
| --- | --- | --- | --- | --- |

## Icebox / Setelah MVP

- TBD
`;
}

export function buildRunbookSkeleton({ name, securityContact }) {
  const contact = securityContact || "{{SECURITY_CONTACT}}";
  return `# Runbook Operasional — ${name}

## 1. Ringkasan layanan

- **Tujuan layanan:** TBD
- **Pemilik / On-call:** TBD
- **Lingkungan:** TBD
- **Dependensi kritis:** TBD

## 2. Health check & observabilitas

- **Endpoint / Health check:** TBD
- **Dashboard utama:** TBD
- **Log & tracing:** TBD (bebas secret sesuai [SECURITY.md](../SECURITY.md))
- **Alert utama:** TBD

## 3. Penanganan insiden umum

TBD

## 4. Rollback & pemulihan

- **Kriteria pemicu rollback:** TBD
- **Langkah rollback:** TBD
- **Backup & restore:** TBD (RPO/RTO: TBD)

## 5. Rotasi credential & secret

TBD

## 6. Eskalasi

| Peran | Kontak | Kapan dihubungi |
| --- | --- | --- |
| On-call Primary | TBD | Insiden P1/P2 |
| Security Contact | ${contact} | Dugaan insiden keamanan / kebocoran data |
`;
}
