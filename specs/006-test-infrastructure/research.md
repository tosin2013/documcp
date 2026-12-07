# Research: test infrastructure (006)

Measured on 2026-12-07 at `main` (`2893f40` and later), in the Node 24 toolchain container that
Chalkeus grades in (3.5 CPU, 4 GiB, `CI=true`, `npm ci --ignore-scripts`).

## R1 — Worker count

`jest.config.js` sets no `maxWorkers`. Jest uses the number of CPUs `os.availableParallelism()`
reports, which is the host's (14 on the measuring machine), not the container's CPU quota.
**Decision:** `maxWorkers: 2` when `CI=true`; local runs keep jest's default.

## R2 — Output volume

| Run (2 workers) | Time | Output |
|---|---|---|
| `npx jest` | 25 s | 305,993 bytes |
| `npx jest --silent` | 16 s | 4,622 bytes |

The largest sources: `tests/scripts/generate-release-notes.test.ts` (about 100 KB),
`tests/tools/deploy-pages.test.ts` (38 KB), `tests/tools/deploy-pages-tracking.test.ts` (26 KB),
`tests/tools/kg-health-check.test.ts` (22 KB). **Decision:** `silent: true` when `CI=true`; it
removes `console.*` output and keeps results and failures.

## R3 — Files left in the working tree

After one full run: `.documcp/`, two `backup_<timestamp>.json`, `user/test-repo/`,
`invalid/repo/format/` (all hidden by `.gitignore`).

- `.documcp/memory`: `src/memory/kg-integration.ts:31` and `src/index.ts:3888` use
  `DOCUMCP_STORAGE_DIR` or default to `${process.cwd()}/.documcp/memory`.
  `src/memory/storage.ts:56` already uses a temp folder under jest.
- `backup_<timestamp>.json`: `src/memory/export-import.ts:1429` writes a relative
  `backup_${Date.now()}.json` (imports back up by default, `:359`). Running each `tests/*/`
  folder on its own shows one source: `tests/memory/` adds one file, from
  `tests/memory/export-import.test.ts` "should create backup before import" (`:430`,
  `backup: true`). The two files after the first measurement came from two full runs.
- `user/test-repo/` and `invalid/repo/format/`: `tests/tools/tool-error-handling.test.ts:351-415`
  pass these as `repository` to the deploy tools, which treat a non-URL repository as a path.
- `process.chdir` appears in 6 test files: `tests/tools/simple-coverage.test.ts`,
  `tests/tools/test-local-deployment-build.test.ts`, `tests/tools/deploy-pages.test.ts`,
  `tests/tools/test-local-deployment-server.test.ts`, `tests/tools/kg-health-check.test.ts`,
  `tests/memory/kg-link-validator.test.ts`.

**Decision:** `tests/setup.ts` sets `DOCUMCP_STORAGE_DIR` to a temp folder unless already set;
the tests that write relative paths run in a temp working directory and restore the previous one.
Product code is not changed.

## R4 — Benchmarks and coverage

`tests/benchmarks/*.test.ts` match the default `testMatch`, so `npm test` runs them, and CI runs
them again in `npm run test:performance`. With them excluded, the coverage run still passes
(exit 0): statements 89.7%, branches 77.7%, functions 91.9%, lines 90.6% (with them: 89.2%,
77.7%, 91.0%, 90.1%). **Decision:** exclude `tests/benchmarks/` unless `RUN_BENCHMARKS=1`;
`test:performance` sets it (owner change in the planning PR).

## R5 — CI runs

The test job runs `npm test`, then `npm test -- --coverage`, and on failure a third run for
`test-results.json`. **Decision (owner, in the planning PR):** one run,
`npm test -- --coverage --json --outputFile=test-results.json`; the artifact upload and issue
filing read that file.
