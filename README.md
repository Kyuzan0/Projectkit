![ProjectKit Banner](docs/assets/banner.png)

# ProjectKit

[![English](https://img.shields.io/badge/Lang-English-2563eb?style=for-the-badge)](README.md) [![Bahasa Indonesia](https://img.shields.io/badge/Bahasa-Indonesia-64748b?style=for-the-badge)](README.id.md)

![Node.js >= 22](https://img.shields.io/badge/Node.js-%3E%3D22-339933?style=flat-square&logo=node.js&logoColor=white) ![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-0ea5e9?style=flat-square) ![Keep a Changelog](https://img.shields.io/badge/Changelog-Keep%20a%20Changelog%201.1.0-f59e0b?style=flat-square) ![SemVer](https://img.shields.io/badge/Versioning-SemVer%202.0.0-6366f1?style=flat-square) ![License](https://img.shields.io/badge/License-MIT-64748b?style=flat-square)

<!-- project-description:start -->
Zero-dependency project starter kit for documentation (`PRD`, `DESIGN`, `ADR`, `Runbook`, `Product/Sprint Backlog`), AI agent governance (`AGENTS.md`), and SemVer changelog sync.
<!-- project-description:end -->

<!-- kit-boilerplate-notice:start -->
> **Using this template?** Click **Use this template** on GitHub (or copy this folder locally), then run `npm run kit:init` to replace the `ProjectKit` title/description, license, security contact, and reset `CHANGELOG.md` for your project (see [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md)).
<!-- kit-boilerplate-notice:end -->

## Usage guide

No external npm dependencies are required (`Node.js >= 22`).

### For Developers

1. **Initialize the project:** run `npm run kit:init` (interactive or with CLI flags; see [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md) for options and non-Node adaptation).
2. **Complete core documents:** define product scope in [PRD.md](PRD.md), technical design in [DESIGN.md](DESIGN.md), contribution workflow in [CONTRIBUTING.md](CONTRIBUTING.md), maintain [CHANGELOG.md](CHANGELOG.md) as the canonical version source (`## [Unreleased]` is required above `## [X.Y.Z] - YYYY-MM-DD`), and optionally manage Product Backlog & Sprint Backlog in [docs/planning/README.md](docs/planning/README.md).
3. **Verify and prepare a release.**

   ```bash
   # Run the same syntax, test, document, and version checks as CI
   npm run verify

   # Strict check (fails if any {{...}} placeholder remains)
   npm run kit:check:strict

   # Preview a patch release after adding Unreleased notes
   npm run release:prepare -- patch --dry-run

   # Check or sync CHANGELOG.md version to all package.json & package-lock.json files
   npm run version:check
   npm run version:sync
   ```

See [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) for Semantic Versioning rules and the full release checklist.

### For AI Agents

1. **Start from [AGENTS.md](AGENTS.md):** follow its commands, directory map, and `Always / Ask First / Never` boundaries as the primary operating reference.
2. **Read source-of-truth docs selectively:** inspect only what matches the task — [PRD.md](PRD.md) (scope & acceptance criteria), [DESIGN.md](DESIGN.md) & [docs/adr/README.md](docs/adr/README.md) (architecture & APIs), [docs/planning/BACKLOG.md](docs/planning/BACKLOG.md) & active Sprint Backlog (Product Backlog & sprint execution, if used), [SECURITY.md](SECURITY.md) & [CONTRIBUTING.md](CONTRIBUTING.md) (security & DoD), or [CHANGELOG.md](CHANGELOG.md) / [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) / [docs/RUNBOOK.md](docs/RUNBOOK.md) (releases & ops) — rather than loading the entire repository.
3. **Verify before finishing.** Add or update tests, record significant changes under `## [Unreleased]`, mark unknown values as `TBD`, and run `npm run verify`. [CHANGELOG.md](CHANGELOG.md)

## Documentation map

![ProjectKit Architecture Overview](docs/assets/kit-overview.svg)

| File | Purpose |
| --- | --- |
| [README.id.md](README.id.md) | Indonesian version of this README |
| [PRD.md](PRD.md) | Product rationale, target users, scope, requirements, and success metrics |
| [DESIGN.md](DESIGN.md) | User experience, architecture, data model, APIs, security, testing, and technical rollout |
| [CHANGELOG.md](CHANGELOG.md) | Canonical version source and release history |
| [AGENTS.md](AGENTS.md) | Working instructions and guardrails for coding agents in the repository |
| [STATUS.md](STATUS.md) | Plan, progress, blockers, verification and next steps |
| [Stack profiles](docs/STACK-PROFILES.md) | Project setup, environment checks and kit updates |
| [Testing strategy](docs/TESTING.md) | Test scenarios by stack |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Contribution workflow, commit conventions, PR review, and Definition of Done |
| [SECURITY.md](SECURITY.md) | Vulnerability reporting policy and security baseline |
| [LICENSE](LICENSE) | Project license terms |
| [kit.config.json](kit.config.json) | Configuration for document validation, secret scanning, and version syncing |
| [docs/PROJECT-KIT.md](docs/PROJECT-KIT.md) | Boilerplate bootstrap, existing-project adoption, and cross-stack adaptation guide |
| [docs/adr/README.md](docs/adr/README.md) | ADR index and [0000-template.md](docs/adr/0000-template.md) for Architecture Decision Records |
| [docs/planning/README.md](docs/planning/README.md) | Optional Product Backlog ([BACKLOG.md](docs/planning/BACKLOG.md)) & Sprint Backlog ([sprints/00-template.md](docs/planning/sprints/00-template.md)) workflow |
| [docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md) | Pre-, during-, and post-release checklist (canonical release & SemVer workflow) |
| [Versioning](docs/VERSIONING.md) and [Deployment](docs/DEPLOYMENT.md) | Set up GitHub Releases, platform builds, approvals, health checks and rollback. Publishing and deployment start disabled. |
| [docs/RUNBOOK.md](docs/RUNBOOK.md) | Service operations guide, incident handling, and recovery procedures |
| [docs/assets/](docs/assets/logo.svg) | Visual assets: hero banner, logo, and SVG architecture/workflow diagrams |

## Recommended workflow

![ProjectKit Workflow](docs/assets/workflow-diagram.svg)

```text
PRD -> DESIGN -> implementation -> verify -> CHANGELOG -> release:prepare -> publish
```

Do not fabricate unknown metrics, target dates, owners, or decisions. Use `TBD` and replace it once a real decision is made.
