---
name: playwright-scout
description: AI-agent skill for crawling a running web app and generating deterministic Playwright QA tests, plans, and reports through the local playwright-scout Node.js CLI. Use when an agent needs to inspect localhost, staging, or production URLs, infer page intent, create generated Playwright specs, or produce a QA report without relying on an external LLM API.
---

# Playwright Scout

Use this skill to generate QA coverage for a running website. The skill instructions guide the agent; the executable backend is the local Node.js CLI in this folder.

## What It Does

`playwright-scout` crawls same-origin pages, extracts page inventories, infers likely page purpose, and writes Playwright test files plus a QA test plan and final report. It is deterministic and local-first; do not call an external LLM API for the MVP workflow.

## When To Use

Use when the user provides a running app URL and wants generated QA automation, a test plan, smoke/navigation/form/table/API tests, or a QA report. Suitable targets include `localhost`, preview/staging URLs, and production URLs with read-only behavior.

## Required Input

- `--url <url>`: Running website URL, for example `http://localhost:3000`.

## Optional Inputs

- `--mode frontend|functionality|backend|full`
- `--max-pages <number>`
- `--max-depth <number>`
- `--safe-mode`
- `--allow-destructive-actions`
- `--install`
- `--run`
- `--output-dir <dir>`
- `--auth-file <path>`
- `--storage-state <path>`
- `--hints-file <path>`

Defaults for direct CLI usage: frontend mode, 30 pages, depth 3, safe mode enabled, destructive actions disabled, generated output in `tests/generated`.

## Coverage Preflight (Required In Skill Mode)

Before running the CLI for a user, ask how much of the site to scan:

- Maximum pages: the upper limit for page inventories (`--max-pages`).
- Maximum depth: how many same-origin link levels to follow from the starting URL (`--max-depth`); depth `0` scans only the starting page, depth `1` follows links found on that page, and so on.

Do not silently use the direct-CLI defaults in skill mode. Ask for both values when either is missing, confirm the values in the planned command, and pass both flags explicitly. For a public site, suggest a conservative starting point such as 5–10 pages and depth 1, but wait for the user’s choice before launching the crawl.

## Dependencies

Playwright is required: `@playwright/test`.

Crawlee is optional. If installed, the CLI uses the Crawlee-backed crawl path. If missing, the CLI falls back to the Playwright-only crawler. The CLI should install dependencies only when the user explicitly passes `--install`.

## How To Run

From a project that has the package available:

```bash
npx playwright-scout generate --url http://localhost:3000
```

From this skill/source folder during development:

```bash
npm install
npm run build
node bin/playwright-scout.js generate --url http://localhost:3000
```

In agent skill mode, ask for the target URL, maximum pages, and maximum depth before invoking the command. Include the confirmed values explicitly, for example:

```bash
node bin/playwright-scout.js generate --url http://localhost:3000 --max-pages 10 --max-depth 1
```

For OpenCode, place this folder at one of OpenCode's skill discovery paths, such as `~/.config/opencode/skills/playwright-scout`, `.opencode/skills/playwright-scout`, or `.agents/skills/playwright-scout`. The containing folder name must match `playwright-scout`.

For Pi, install this as a Pi package or place it in one of Pi's skill locations. Pi package usage:

```bash
pi install ./playwright-scout
```

Direct skill usage:

```txt
~/.pi/agent/skills/playwright-scout/SKILL.md
.pi/skills/playwright-scout/SKILL.md
~/.agents/skills/playwright-scout/SKILL.md
.agents/skills/playwright-scout/SKILL.md
```

Run generated tests only when requested:

```bash
npx playwright-scout generate --url http://localhost:3000 --run
```

## Safety Rules

Keep safe mode enabled unless the user explicitly asks for destructive workflows and the target is a safe local or staging environment.

Never execute actions whose text or intent suggests delete, remove, archive, deactivate, disable, cancel subscription, pay, purchase, checkout, submit payment, transfer, withdraw, confirm deletion, reset database, drop, or destroy. Inspect those controls, generate skipped tests, and mention skipped actions in the report.

## Production URLs

Treat production-like URLs as read-only. Do not submit forms, mutate data, upload files, perform payment/account actions, or delete anything. The CLI forces safe behavior for production-like hosts.

## Auth Files

Use `--auth-file <path>` for non-production test credentials and login metadata. Do not print passwords in summaries or reports. Generated auth tests expect the password at runtime through `QA_GENERATOR_PASSWORD`.

Use `--storage-state <path>` for a Playwright storage-state JSON file when the crawl and generated `--run` tests must be authenticated. Credential metadata and storage state are separate inputs. The authenticated crawl uses the Playwright crawler so cookies and local storage are applied consistently; the generated runner reuses the path through `QA_SCOUT_STORAGE_STATE` without embedding session contents in test source.

Example shape:

```json
{
  "loginUrl": "http://localhost:3000/login",
  "username": "test@example.com",
  "password": "password123",
  "usernameSelectorHint": "email",
  "passwordSelectorHint": "password",
  "expectedRedirect": "/dashboard"
}
```

## Hints Files

Use `--hints-file <path>` to provide business rules, important workflows, seed data assumptions, and forbidden actions. Prefer hints when deterministic inference cannot know domain rules.

## Generated Files

By default, write output under `tests/generated`:

```txt
qa-report.md
qa-results.json
qa-test-plan.md
tests/
  playwright.generated.config.ts
  *.generated.spec.ts
crawl/discovered-pages.json
artifacts/                 # created by --run for HTML reports, traces, screenshots, and test results
```

## Report Interpretation

Read `qa-report.md` first to understand what the skill inspected, what it generated, and whether generated tests were executed. Read `qa-results.json` when a machine-readable result is needed. Read `qa-test-plan.md` for discovered pages, inferred intents, confidence scores, planned tests, skipped destructive workflows, and hints needed.

After completion, the CLI also prints a terminal handoff showing the absolute output directory, scan counts including dialogs/modals, generated-test and supporting-file counts, execution status, diagnostics, skipped unsafe actions, and paths to the report, JSON results, QA plan, crawl inventory, generated tests, and optional Playwright artifacts.

The skill has two phases: crawl/inspect the running site, then generate deterministic Playwright `.ts` files and reports. Do not assume generated `.ts` files ran. They run only when the CLI receives `--run`; otherwise the report marks test execution as `not-run`. Treat low confidence pages as review targets and improve future runs with hints.

Present `qa-report.md` as the primary user-facing result. Use `qa-results.json` for CI or follow-up automation. Mention whether `--run` was used and distinguish crawl findings from generated-test results.
