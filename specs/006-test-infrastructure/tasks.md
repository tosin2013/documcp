# Tasks: test infrastructure

**Input**: `specs/006-test-infrastructure/` (spec, research, plan)
**Prerequisite (owner, in this planning PR, not a task here):** `package.json`'s
`test:performance` sets `RUN_BENCHMARKS=1`, and CI's test job runs the suite once. Don't edit
`package.json` or `.github/`.

One slice: the item is built whole by one Chalkeus forge run.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies)
- **[Story]**: the user story the task belongs to

---

## Phase 1: User Story 1 - A bounded, quiet run in CI (Priority: P1) 🎯 MVP

- [ ] T001 [US1] In `jest.config.js`, when `process.env.CI` is set (and not `"false"`), set
  `maxWorkers: 2` and `silent: true`; otherwise leave both unset.

## Phase 2: User Story 2 - No files left in the working tree (Priority: P1)

- [ ] T002 [US2] In `tests/setup.ts`, when `process.env.DOCUMCP_STORAGE_DIR` is unset, set it to
  a new folder under `os.tmpdir()` (one per test file is fine).
- [ ] T003 [P] [US2] In `tests/tools/tool-error-handling.test.ts`, run the deploy tests that pass
  `"user/test-repo"` and `"invalid/repo/format"` in a temp working directory, restoring the
  previous one afterwards, so those folders aren't created in the project root.
- [ ] T004 [P] [US2] In `tests/memory/export-import.test.ts`, run the "should create backup
  before import" test (the only one that leaves `backup_<timestamp>.json` in the project root;
  `src/memory/export-import.ts:1429` writes it relative to the working directory) in a temp
  working directory, restoring the previous one afterwards.
- [ ] T005 [P] [US2] In the 6 test files that call `process.chdir` (research R3), make sure each
  restores the previous working directory even when a test fails (`afterEach`/`afterAll`).
- [ ] T006 [P] [US2] In `tests/tools/validate-content.test.ts` (line 11) and
  `tests/tools/deploy-site.test.ts` (line 25), build the test temp folder under `os.tmpdir()`
  instead of `path.join(__dirname, "../../.tmp/...")`, so no `.tmp/` folder is created in the
  project root.

## Phase 3: User Story 3 - Benchmarks run only when asked for (Priority: P2)

- [ ] T007 [US3] In `jest.config.js`, add `<rootDir>/tests/benchmarks/` to
  `testPathIgnorePatterns` unless `process.env.RUN_BENCHMARKS` is set.

## Phase 4: Verification

- [ ] T008 Run `CI=true npx jest` from a clean checkout: it passes with under 50 KB of output, and
  afterwards `git status --porcelain --ignored` lists nothing outside `node_modules/` and
  `coverage/`; `npm test -- --coverage` passes its thresholds.

**Checkpoint**: `RUN_BENCHMARKS=1 npx jest --listTests --testPathPattern=benchmarks` lists the
benchmark files; `npx jest --listTests` lists none of them.
