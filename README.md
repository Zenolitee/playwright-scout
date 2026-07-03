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
```

### Agent Skill Mode

Use this folder as an AI-agent skill. The top-level `SKILL.md` tells the agent when to use the skill, what inputs are required, how to preserve safety, and how to invoke the local CLI backend.

In skill mode, the agent should:

1. Read `SKILL.md`.
2. Confirm the target URL and options from the user request.
3. Run the local CLI backend, usually `npx playwright-scout generate --url <url>`.
4. Inspect `tests/generated/qa-test-plan.md` and `tests/generated/qa-report.md`.
5. Summarize generated coverage, skipped unsafe actions, failures, and next steps.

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

## Generated Output

By default files are written to `tests/generated`:

```txt
smoke.generated.spec.ts
navigation.generated.spec.ts
forms.generated.spec.ts
tables.generated.spec.ts
auth.generated.spec.ts
api.generated.spec.ts
qa-test-plan.md
qa-report.md
discovered-pages.json
```

Generated tests use `test` and `expect` from `@playwright/test`, prefer role, label, placeholder, and test ID locators, and avoid brittle selectors unless no stronger locator is available.

Read `qa-test-plan.md` for discovered pages, inferred intents, confidence notes, planned tests, skipped destructive tests, and hints needed. Read `qa-report.md` for scan counts, generated files, avoided actions, network/console issues, run results, failures, and recommended next steps.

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
