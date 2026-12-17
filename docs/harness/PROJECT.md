# Project harness — Odontogram

Harness version: 1 | Baseline inspected: 2026-12-07 | Default branch: main
Baseline commit: `60df178ecc6490339f48afc25c1aa35db0b194a9` (2026-11-19). This is a repository observation, not a test or deployment attestation.

## Goal and expected outcome
Provide a reusable, clinically coherent FDI five-surface odontogram for React/Next.js and iframe consumers, including Codexdentist. Users can inspect and edit permanent/primary dentition and independent treatment stages without losing data, and hosts can consume stable, versioned JSON and UI APIs.

## Sources of truth
- Product, public API and integration: [README](../../README.md); [data model](../../src/data-model.ts); actual exports in [src/index.ts](../../src/index.ts).
- Delivery history: [CHANGELOG](../../CHANGELOG.md); version and commands: [package.json](../../package.json).
- Required checks: [CONTRIBUTING](../../CONTRIBUTING.md), [CI](../../.github/workflows/ci.yml), [SECURITY](../../SECURITY.md).

## Current progress and plan
| Work item | State | Expected result / acceptance |
| --- | --- | --- |
| Existing package v0.8.3 | IMPLEMENTED (source/changelog) | Repeat activation clears an active surface and remains undoable; confirm current CI and browser evidence before marking release verified. |
| ODO-H01 behavioral baseline | PROPOSED | Automated fixtures for FDI, legacy JSON migration, selection, bridges, undo, clear and stage isolation; existing builds and desktop/mobile checks pass. |
| ODO-H02 bounded refactor | PROPOSED; after H01 | Separate pure normalization/state/geometry from rendering in narrow slices; public exports, saved JSON, accessibility and clinical visuals unchanged. |
| ODO-H03 release/consumer check | PROPOSED; after H02 | Build package, run a synthetic Codexdentist integration and record version/compatibility evidence; no release without approval. |

No product roadmap or next task was approved by this harness update. The proposed items are not committed product scope. Review open issues/owner intent first.

## Current handoff
- Active task: none confirmed at baseline. Next suggested action: agree on ODO-H01 and establish regression evidence before moving code.
- Blockers / unknowns: no dedicated behavioral test command in baseline package scripts; actual CI, browser and consumer deployment not checked.
- Required baseline commands (run from root): `npm ci --ignore-scripts`, `npm run typecheck`, `npm run build`, `npm run build:demo`. For UI work also run the desktop/390x844 checks in CONTRIBUTING; record exact results. Test commands added later must be verified.
- Risk boundaries: clinical meaning, public data contract, keyboard/touch interaction, source assets and patient privacy. Do not use real patient records.

## Maintain this handoff
For selected tasks record ID/goal, status, acceptance, scope, evidence (command/result/SHA/artifact), blockers, and one next action here or in a linked story. Update CHANGELOG only for actual release changes. Never mark an unrun test or unpublished release complete.

## Executable harness v2–v5

Read [OPERATING.md](OPERATING.md), [project configuration](../../.harness/project.json) and [current machine-readable state](../../.harness/state.json). Run `python .harness/harness.py plan` and `validate` at the start of work. Keep state and canonical evidence current. Passing harness CI is not production authorization.
