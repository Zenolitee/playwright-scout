# Playwright Scout Agent Handoff

Updated: 2026-08-01

## Project status

Playwright Scout is a deterministic, local-first Node.js CLI and agent skill. It crawls same-origin pages, inventories forms, tables, links, and API calls, infers page intent, generates Playwright specs, and writes a QA plan/report.

The user-facing output contract is report-first: `qa-report.md` is the document to open first, `qa-results.json` is for CI/automation, generated tests live under `tests/`, crawl data lives under `crawl/`, and `artifacts/` is created when `--run` executes the generated tests. The CLI also ends with an absolute-path terminal handoff and a scan/execution breakdown so users can find and understand the results immediately. In agent skill mode, the agent must ask the user for maximum pages and maximum crawl depth before starting.

The repository is on main. Existing trial artifacts under trial-output-login/ and trial-output-tables/ are retained as historical examples.

## Completed in this pass

- Fixed generated URL regexes for paths such as /login and auth redirects such as /dashboard.
- Made --run target the generated Playwright config, including output directories outside the normal testDir.
- Propagated generated-test failures to the CLI process exit code.
- Included redacted test-runner output in qa-report.md.
- Replaced shell-based package-manager spawning with direct process spawning and Windows command resolution.
- Added --storage-state path for authenticated crawls. --auth-file remains credential/login metadata and is no longer treated as storage state.
- Routed storage-state crawls through the Playwright crawler so cookies and local storage are applied consistently.
- Generated a runner config that reuses storage state for `--run` through `QA_SCOUT_STORAGE_STATE` without embedding session contents in test source.
- Added sensitive URL/body/log redaction for generated discovery artifacts and reports.
- Restructured output into a report-first layout with grouped `tests/`, `crawl/`, and optional `artifacts/` directories.
- Added `qa-results.json` with a redacted, versioned machine-readable summary of scan counts, lifecycle stages, run status, failures, and output files.
- Added dialog/modal counts to the machine-readable result and human-readable report.
- Added a final terminal summary with absolute result locations, scan counts, generated-file counts, run status, diagnostics, and optional Playwright artifact paths.
- Updated skill-mode preflight so the agent asks for `--max-pages` and `--max-depth` instead of silently choosing crawl limits; direct CLI defaults remain available for scripts and CI.
- Added Playwright HTML reporting plus grouped test-result, trace, and screenshot artifact output when `--run` is used.
- Clarified that crawling/generation always happens, while generated `.ts` tests execute only when `--run` is supplied.
- Added a deterministic local fixture app and `npm run test:fixture` end-to-end verification covering pages, navigation, forms, tables, dialogs, API capture, generation, and generated-test execution.
- Added `scripts/validate-skill.mjs` and `.github/workflows/ci.yml` to build, typecheck, validate metadata, run unit tests, run fixture E2E, and upload output artifacts.
- Limited API test generation to backend and full modes; sensitive query URLs are skipped instead of written into generated tests.
- Added safe functionality-mode form filling and GET search submission checks. Destructive controls remain inspection-only.
- Improved login-form inference for username/password forms.
- Added `domcontentloaded` waits to generated navigation/form/table/smoke tests and limited generated runs to one worker for deterministic, polite execution against shared targets.
- Fixed source-mode element extraction under `tsx` and ensured its temporary page-context compatibility helper is cleaned up even when extraction fails.
- Removed unsupported compatibility frontmatter from SKILL.md.
- Added ten unit regression tests under tests/unit/.

## Verification

Run from the repository root:

    npx.cmd tsc -p tsconfig.json --noEmit
    npm.cmd run test:unit                 # 10 passing
    npm.cmd run test:fixture              # 29 passing, 1 intentionally skipped
    npm.cmd run test:generated            # 3 passing, 4 intentionally skipped
    node scripts/validate-skill.mjs
    python C:\Users\Zen\.codex\skills\.system\skill-creator\scripts\quick_validate.py (Get-Location).Path
    npx.cmd tsx src/cli.ts generate --url https://example.com --mode full --max-pages 1 --max-depth 0 --run --output-dir trial-output-restructured

The completed restructured example.com smoke run is retained in `trial-output-restructured/`; it includes the new report-first layout and generated-test artifacts. The login trial is retained in `trial-output-login-fixed/` and correctly exits nonzero when the public demo host times out during generated tests; `qa-report.md` includes the captured failure output.

The historical trials in `trial-output-login/` and `trial-output-tables/` are also retained. Public targets can be flaky, so use a local fixture for deterministic CI checks.

The alternate-output build also passed:

    npx.cmd tsc -p tsconfig.json --outDir build-check --pretty false

The final verification should also run the table target and inspect its generated report:

    npx.cmd tsx src/cli.ts generate --url https://the-internet.herokuapp.com/tables --mode full --max-pages 1 --max-depth 0 --run --output-dir trial-output-tables-fixed

Use `npm.cmd run build` in a normal writable checkout. In the current managed workspace, overwriting the pre-existing `dist/` files returns EPERM; the alternate `build-check/` build and no-emit typecheck are the reliable local checks.

## Needs to be done

- Add explicit tests for storage-state loading, output-directory execution, report redaction, and CLI nonzero exits.
- Improve intent confidence for tables, dashboards, search/filter pages, and multi-step workflows.
- Add response-schema assertions for API tests instead of only checking status below 500.

## Recommended next steps

1. Add accessibility checks with axe-core in a read-only mode.
2. Add OpenAPI/Swagger ingestion to complement network inference.
3. Add Git-diff mode so CI can focus on changed routes/components.
4. Add visual regression snapshots after artifact retention is stable.
5. Improve intent confidence for dashboards and multi-step workflows.

## Roadmap assessment

| Roadmap item | Recommendation |
|---|---|
| LLM-assisted intent inference | Later; keep deterministic inference as the fallback and require opt-in/API configuration. |
| Visual regression testing | High value after screenshot baselines, viewport settings, and artifact retention are defined. |
| Accessibility testing with axe | Best next feature; it is read-only and fits the current page crawl. |
| OpenAPI/Swagger ingestion | High value for backend mode and stronger request/response assertions. |
| Database seed/reset integration | Useful for local/staging only; require explicit adapters and strict production blocking. |
| Git-diff mode | High value for CI speed once route/component ownership is modeled. |
| CI integration | Implemented in this pass; keep it required for future roadmap features. |
| Test coverage dashboard | Follow CI and machine-readable reporting. |
| Self-healing selectors | Later; record suggestions first so real application defects are not hidden. |
| Staging vs production comparison | Add after environment allowlists and redaction are stronger. |
| Component-level testing | Later; it requires framework-specific adapters beyond page crawling. |

## Safety decisions

- Safe mode is enabled by default.
- Production-like targets are forced read-only.
- Delete, payment, account, transfer, and similar controls are inspected and annotated, not executed.
- Credential files and storage-state files are separate.
- Sensitive query values and captured request/response previews are redacted before writing discovery/report artifacts.
- Do not add real credentials, cookies, storage state, or production URLs with secrets to the repository.

## Useful commands

    npx.cmd playwright-scout generate --url http://localhost:3000
    npx.cmd playwright-scout generate --url http://localhost:3000 --run
    npx.cmd playwright-scout generate --url http://localhost:3000 --auth-file examples/auth.example.json --run
    npx.cmd playwright-scout generate --url http://localhost:3000 --storage-state .auth/state.json --run
