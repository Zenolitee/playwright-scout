# Playwright Scout

`playwright-scout` is both a reusable Node.js CLI tool and an AI-agent skill. It crawls a running web app, builds a page inventory, infers likely page intent with deterministic heuristics, and writes executable Playwright tests plus a human-readable QA plan and report.

It is local-first and does not require an external LLM API.

## Usage Modes

### CLI Mode

Use the package directly from a terminal or npm script:

```bash
npx playwright-scout generate --url http://localhost:3000
npx playwright-scout generate --url http://localhost:5173 --mode full --max-pages 50
npx playwright-scout generate --url https://staging.example.com --hints-file examples/qa-hints.example.md
npx playwright-scout generate --url http://localhost:3000 --auth-file examples/auth.example.json --run
npx playwright-scout generate --url http://localhost:3000 --storage-state .auth/state.json --run
```

### Agent Skill Mode

Use this folder as an AI-agent skill. The top-level `SKILL.md` tells the agent when to use the skill, what inputs are required, how to preserve safety, and how to invoke the local CLI backend.

In skill mode, the agent should:

1. Read `SKILL.md`.
2. Confirm the target URL and options from the user request.
3. Ask how many pages and how many same-origin link levels to scan; do not assume the CLI defaults.
4. Run the local CLI backend with explicit `--max-pages` and `--max-depth` values.
5. Inspect `<output-dir>/qa-report.md` first, then `<output-dir>/qa-results.json` and `<output-dir>/qa-test-plan.md`.
6. Summarize generated coverage, skipped unsafe actions, failures, and next steps.

#### OpenCode

OpenCode discovers skills from folders such as:

```txt
.opencode/skills/playwright-scout/SKILL.md
~/.config/opencode/skills/playwright-scout/SKILL.md
.agents/skills/playwright-scout/SKILL.md
~/.agents/skills/playwright-scout/SKILL.md
```

Copy the whole `playwright-scout` folder into one of those locations so `SKILL.md`, `bin`, `dist`, `package.json`, and examples stay together. The folder name must be `playwright-scout`.

#### Pi

Pi supports Agent Skills and Pi packages. This package declares its skill through the `pi.skills` manifest field in `package.json`.

Install as a local Pi package:

```bash
pi install ./playwright-scout
```

Or copy the skill folder into a Pi skill location:

```txt
~/.pi/agent/skills/playwright-scout/SKILL.md
.pi/skills/playwright-scout/SKILL.md
~/.agents/skills/playwright-scout/SKILL.md
.agents/skills/playwright-scout/SKILL.md
```

In Pi interactive mode, invoke it explicitly with:

```txt
/skill:playwright-scout generate tests for http://localhost:3000
```

## Installation

```bash
npm install -D playwright-scout @playwright/test
npx playwright install
```

From this source tree:

```bash
npm install
npm run build
node bin/playwright-scout.js generate --url http://localhost:3000
```

Maintainer verification uses a local deterministic fixture instead of a public website:

```bash
npm run test:unit
npm run test:fixture
```

## Options

```txt
--url <url>
--mode frontend|functionality|backend|full
--max-pages <number>
--max-depth <number>
--safe-mode
--allow-destructive-actions
--install
--run
--output-dir <dir>
--auth-file <path>
--storage-state <path>
--hints-file <path>
```

Defaults:

```ts
{
  mode: "frontend",
  maxPages: 30,
  maxDepth: 3,
  safeMode: true,
  allowDestructiveActions: false,
  install: false,
  run: false,
  outputDir: "tests/generated"
}
```

These defaults apply to direct CLI usage. When an agent uses the skill, it asks the user to choose `max-pages` and `max-depth` first and includes both values in the command.

## Modes

- `frontend`: safe UI smoke coverage for page loads, headings, navigation, buttons, forms, tables, and modal presence. It does not submit forms by default.
- `functionality`: adds workflow-oriented tests for auth, create/edit forms, search, filters, sorting, pagination, validation, and modals when safe.
- `backend`: generates API-oriented tests from captured network calls. GET requests are executable by default; mutating calls are skipped unless explicitly allowed.
- `full`: combines frontend, functionality, and backend behavior while preserving safe defaults.

## Safety Behavior

Safe mode is enabled by default. The crawler inspects but does not execute controls whose text suggests destructive or sensitive behavior, including delete, remove, archive, deactivate, payment, checkout, transfer, withdraw, reset database, drop, and destroy.

Production-like URLs are forced to read-only behavior. The tool will not submit forms, mutate data, upload files, perform payments, or delete anything against production by default.

Only pass `--allow-destructive-actions` for controlled local or staging environments where the user has explicitly allowed mutating workflows.

## Dependencies

Playwright is required through `@playwright/test`.

Crawlee is optional. If `crawlee` is installed, the tool uses the Crawlee-backed crawl path. If Crawlee is missing, it continues with the Playwright-only crawler. Use `--install` only when you explicitly want missing dependencies installed.

## Auth File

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

Reports mask secrets. Generated auth tests expect the password at runtime through `QA_GENERATOR_PASSWORD`.

Use `--storage-state <path>` separately when the crawl needs an existing authenticated Playwright session. The credentials file is not treated as storage state. When `--run` is enabled, the generated Playwright config reuses that state through `QA_SCOUT_STORAGE_STATE` without writing session contents into the generated files.

## Hints File

Hints improve domain-specific coverage and unsafe workflow skipping:

```md
# QA Hints

## Business Rules

- Recipes require title, category, ingredients, and steps.
- Delete actions should never be executed.

## Important Workflows

- Login
- Create recipe
- Search recipe
```

## Execution Lifecycle

The skill has two separate phases:

1. Crawl and inspect the running site. This reads same-origin pages and inventories links, buttons, forms, tables, dialogs, and network signals.
2. Generate deterministic Playwright `.ts` files, a QA plan, and result artifacts.

The generated `.ts` files are not executed by default. Add `--run` when you want the CLI to launch Playwright against the generated tests. The runner uses one worker, captures failures, screenshots, traces, and an HTML report, and writes the result to `qa-report.md` and `qa-results.json`.

When the run finishes, the terminal prints a final handoff with the absolute output directory, a scan breakdown (pages, forms, buttons, tables, dialogs/modals, API calls, console errors, and failed requests), generated-test counts, execution status, skipped unsafe-action count, and the location of every important result file. The same information is available in `qa-report.md` and `qa-results.json`.

## Generated Output

By default the output root is `tests/generated`. The report is the human-facing entry point:

```txt
qa-report.md                 # Start here
qa-results.json              # Machine-readable summary
qa-test-plan.md
tests/
  playwright.generated.config.ts
  smoke.generated.spec.ts
  navigation.generated.spec.ts
  forms.generated.spec.ts
  tables.generated.spec.ts
  auth.generated.spec.ts
  api.generated.spec.ts
crawl/
  discovered-pages.json
artifacts/                   # Created when --run is used
  playwright-report/
  test-results/
```

Generated tests use `test` and `expect` from `@playwright/test`, prefer role, label, placeholder, and test ID locators, and avoid brittle selectors unless no stronger locator is available.

Read `qa-report.md` for the lifecycle summary, scan counts, generated files, avoided actions, network/console issues, run status, failures, and recommended next steps. Read `qa-results.json` from CI or another tool. Read `qa-test-plan.md` for discovered pages, inferred intents, confidence notes, planned tests, skipped destructive tests, and hints needed.

CI runs the fixture app from `tests/fixture-app/`, executes the complete crawl/generate/run flow, and uploads the resulting `qa-report.md`, `qa-results.json`, HTML report, traces, screenshots, and test results as an artifact.

## Limitations

The tool can infer likely page intent, but it cannot always know business rules.

For example, it can infer that `/recipes/new` is probably a recipe creation page. It may not know that a title must be unique, a recipe must have at least one ingredient, an image must be under 5MB, only admins can publish, or delete should archive instead of hard-delete.

Use a hints file for business rules, seed data assumptions, important workflows, and forbidden actions.

The first repair implementation is intentionally conservative. It records repair notes but does not rewrite failing tests automatically because locator failures may hide real application defects.

## Roadmap

- LLM-assisted intent inference
- Visual regression testing
- Accessibility testing with axe
- OpenAPI/Swagger ingestion
- Database seed/reset integration
- Git diff mode to test only changed features
- CI integration
- Test coverage dashboard
- Self-healing selectors
- Staging vs production comparison
- Component-level testing
