# PULSE Facebook Lean MVP — Cursor staged implementation pack

**Created:** 6 December 2026  
**Scope:** Facebook Pages only; original image/caption creation, Brand DNA, deterministic overlays, library, manual approval, scheduling, Page publishing, basic supported engagement analytics.  
**Cash ceiling:** USD $500 total, excluding development labor.  
**Design reference:** `reference/pulse-approved-concept.png`.

## What is included

- `prompts/STAGE_00_...md` through `STAGE_15_...md` — sixteen **self-contained, copy/paste Cursor Agent prompts**. Always run ONE at a time and require a STOP at each gate.
- `docs/UI_DESIGN_SPEC.md` — locked page layouts, routes, CSS color tokens, type sizes, spacing, component inventory, states, screen responsive rules and screenshot QA.
- `docs/SAFETY_AND_RELEASE_GATES.md` — CI/test, RLS, wallet, Meta and billing stop conditions; exact budget allocations.
- `reference/pulse-approved-concept.png` — approved mock showing homepage on top, separate dashboard examples below.
- `reference/PULSE_PRD_EXTRACTED.md` and original `reference/PULSE_Facebook_Lean_MVP_PRD.docx`, `reference/PULSE_schema.sql`, `reference/PULSE_api_contract.md` — original source build pack; not pre-approved production code.
- `CURSOR_MASTER_PROMPTS.md` — all 16 stage prompts in one searchable document.
- `CURSOR_RULES_STARTER.md` — short rule file to copy into repo root as `AGENTS.md` before Stage 00, or let Stage 00 generate it.

## How to use in Cursor

1. Create/open the PULSE repo. Unzip the pack **inside the repo root**, preserving `prompts/`, `docs/`, `reference/`. The image should also be attached in the Cursor chat, as intended. If the pack sits within a `PULSE_Cursor_Implementation_Pack/` folder, move its contents to the repository root before pasting Stage 00.
2. Optionally copy `CURSOR_RULES_STARTER.md` to `AGENTS.md`. Review the current repo before overwriting an existing `AGENTS.md`.
3. Open a fresh Cursor Agent chat for each stage or ensure a context reset, with the same repo files available. Paste **only** the text of the stage prompt. Do NOT paste all stages at once.
4. Cursor first inspects docs/files, then implements that stage, then runs tests and produces an end-of-stage report. If a test fails, stay on that stage; don't jump forward.
5. Review screenshots and functionality at each UI stage. Commit a passing stage (`git commit -m "pulse: stage 03 homepage"` etc.) and make a checkpoint/tag before backend migrations and live API tests.
6. Do not configure billable model keys, real Page publishing or live Stripe until the relevant controlled stage. Only Stage 11 permits a human-approved actual **test Page** publish; Stage 15 is a gated invite-only release, not a blanket auto-enable.

## Stage order

| Stage | Domain | Output | External-write default |
|---|---|---|---|
| 00 | Audit | Locked scope, decisions, AGENTS rules | All off |
| 01 | Infrastructure scaffold | Monorepo, Next.js, tests, CI | All off |
| 02 | Design foundation | Tokens, components, visual catalog | All off |
| 03 | Public homepage | One-screen responsive hero | All off |
| 04 | Dashboard shell | Shared layout + overview mock | All off |
| 05 | UI completion | Studio, Library, Calendar, Queue, Analytics, Brand, Settings mock screens | All off |
| 06 | Secure data foundation | Local migrations, SSR auth, RLS | All off |
| 07 | Content domain | Brand DNA, ideas, draft/revisions/approvals | All off |
| 08 | AI + cost controls | Atomic wallet, caption/image job mocks, provider adapter | Billable off |
| 09 | Asset engine | R2, uploads, deterministic text overlay renderer | Meta off |
| 10 | Meta connect | OAuth, Page picker, encrypted tokens | Publish off |
| 11 | Publishing test | Explicit allowlisted test Page photo | Off except approved test |
| 12 | Worker + calendar | Schedule, leases, retries, reconciliation | Mock default |
| 13 | Analytics | Supported engagement snapshots, transparent UI | No publish |
| 14 | Pilot commercial | Stripe test billing, privacy/deletion, Meta review package | Live Stripe off |
| 15 | Production hardening | CI/security audit, deploy and gated invite pilot | Human-gated |

## Why visual-first is deliberate

The approved mock includes an eye-catching landing page and separate mini dashboard designs. Stage 03 implements only the landing page; Stage 04–05 implement the internal app. This prevents Cursor from inventing unrelated layouts during backend integration. The design system is locked in `UI_DESIGN_SPEC.md` and linked in every subsequent stage prompt.

## What this DOES NOT automatically do

These documents guide implementation; they do not create working APIs or provision accounts. A Meta App, eligible Page permissions, database credentials, hosting accounts and a human go/no-go decision are required later. Meta approval cannot be guaranteed or bypassed. No production write should be enabled merely because tests pass.
