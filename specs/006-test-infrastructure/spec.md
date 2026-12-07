# Feature Specification: Test infrastructure — run the suite the same way everywhere

**Feature Branch**: `006-test-infrastructure`
**Created**: 2026-12-07
**Status**: Draft
**Input**: roadmap item 006: the suite is quick, but how it runs makes it slow, noisy and
environment-dependent. Jest has no worker limit, a run prints about 305 KB, tests leave files in
the working tree, and the benchmarks run with every `npm test`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A bounded, quiet run in CI (Priority: P1) 🎯 MVP

In CI and in small containers, `npm test` uses a fixed number of workers and prints only results
and failures, so a run fits a 3.5 CPU / 4 GiB container and its log stays readable.

**Why this priority**: jest sizes its worker pool from the cores it sees, not a container's CPU
limit (about 15 workers in a 3.5 CPU container on a 14-core host), and the console output of a
green run is about 305 KB, more than half of it from 4 test files (research R1, R2).

**Independent Test**: with `CI=true`, load the jest configuration and check its worker limit and
output setting; run the suite and measure its output.

**Acceptance Scenarios**:

1. **Given** `CI=true` in the environment, **When** the jest configuration is loaded, **Then**
   `maxWorkers` is 2 and `silent` is true.
2. **Given** no `CI` variable, **When** the jest configuration is loaded, **Then** `silent` is
   not true, so a developer still sees console output locally.
3. **Given** `CI=true`, **When** `npm test` runs and passes, **Then** its combined output is under
   50 KB.

### User Story 2 - No files left in the working tree (Priority: P1)

A test run leaves the repository as it found it, so an agent's or a developer's diff shows only
their own changes.

**Why this priority**: a run today leaves `.documcp/`, `backup_<timestamp>.json`, `user/` and
`invalid/` in the project root (research R3); `.gitignore` hides them, and CI deletes `.documcp`
before each run.

**Independent Test**: list the project root, run the test files that write there, and list it
again.

**Acceptance Scenarios**:

1. **Given** a clean checkout, **When** the full suite runs, **Then** no file or folder is
   created in the project root or under `src/` or `tests/` (outside `node_modules/` and
   `coverage/`).
2. **Given** a test that needs memory storage, **When** it runs, **Then** the storage lives under
   the operating system's temp folder (through `DOCUMCP_STORAGE_DIR` or the storage's own
   test-time default), not under `.documcp/` in the project.

### User Story 3 - Benchmarks run only when asked for (Priority: P2)

`npm test` runs the unit and integration tests; the benchmarks under `tests/benchmarks/` run only
through `npm run test:performance`.

**Why this priority**: the benchmarks run in every `npm test`, then again in CI's performance
step, and one of them asserts wall-clock timing (`tests/benchmarks/performance.test.ts:110`),
which is flaky on a loaded machine (constitution VII).

**Independent Test**: list the tests jest would run with and without `RUN_BENCHMARKS=1`.

**Acceptance Scenarios**:

1. **Given** no `RUN_BENCHMARKS` variable, **When** jest lists its tests, **Then** none is under
   `tests/benchmarks/`.
2. **Given** `RUN_BENCHMARKS=1`, **When** jest lists its tests with `--testPathPattern=benchmarks`,
   **Then** the benchmark files are listed.

### Edge Cases

- Coverage thresholds still pass without the benchmarks in the default run (research R4:
  measured, lines 90.6%, exit 0).
- A test that changes the working directory (`process.chdir`, 6 files) must restore it, so a
  later test in the same worker doesn't write into an unexpected place.
- The tests that deliberately pass a relative path (`"user/test-repo"`, `"invalid/repo/format"`
  in `tests/tools/tool-error-handling.test.ts`) must not create it in the project root.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: With `CI=true`, the jest configuration MUST set `maxWorkers: 2` and
  `silent: true`; without `CI`, it MUST NOT set `silent: true`.
- **FR-002**: The test setup MUST point memory storage at a per-run temp folder (for example by
  setting `DOCUMCP_STORAGE_DIR` in `tests/setup.ts`) unless a test sets its own.
- **FR-003**: Tests MUST NOT create files or folders in the project root, `src/` or `tests/`;
  tests that need a working directory use a temp folder and restore the previous one.
- **FR-004**: `tests/benchmarks/` MUST be excluded from the default jest run and included when
  `RUN_BENCHMARKS=1`.
- **FR-005**: No product code changes: only `jest.config.js` and files under `tests/`.
- **FR-006**: The full suite and the coverage thresholds MUST still pass.

### Key Entities

- **Jest configuration**: `jest.config.js`; its exported object is read with the environment of
  the run (`CI`, `RUN_BENCHMARKS`).

## Owner changes in this planning PR

Constitution VI and VIII keep `package.json` and `.github/` with the owner, so this PR makes those
changes itself; the run starts from them and may not change these files.

- `package.json`: `test:performance` sets `RUN_BENCHMARKS=1` so the benchmarks still run there.
- `.github/workflows/ci.yml`: the test job runs the suite **once**, with coverage and a JSON
  result file (`npm test -- --coverage --json --outputFile=test-results.json`), instead of
  `npm test` followed by `npm test -- --coverage` (and a third run on failure for the JSON file).

## Allowed paths

- `jest.config.js`
- `tests/*`
- `specs/006-test-infrastructure/tasks.md`

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a 3.5 CPU / 4 GiB container with `CI=true`, `npm test` passes with 2 workers and
  under 50 KB of output.
- **SC-002**: After a full run, `git status --porcelain --ignored` lists nothing outside
  `node_modules/` and `coverage/`.
- **SC-003**: CI's test job runs the suite once (plus the separate performance step).

## Assumptions

- `silent` only hides `console.*` output from tests; failures and their messages still print
  (research R2: a green `--silent` run prints about 4.6 KB).
- The storage classes already use a temp folder under jest (`src/memory/storage.ts:56`); the
  `.documcp/` writes come from code that reads `DOCUMCP_STORAGE_DIR` and defaults to the
  working directory (`src/memory/kg-integration.ts:31`, `src/index.ts:3888`).
- The jest preset change from the roadmap's scope (drop the unused ESM settings, add
  `isolatedModules`) is left out: with `isolatedModules`, ts-jest stops type-checking test files,
  and that type check is what caught the 004 hidden test's errors. The owner decides it
  separately (see roadmap 006 notes).
