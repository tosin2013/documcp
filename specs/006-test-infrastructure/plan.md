# Implementation plan: test infrastructure (006)

**Spec**: [spec.md](spec.md) · **Research**: [research.md](research.md) · **Tasks**: [tasks.md](tasks.md)

## Summary

Make `npm test` behave the same on a laptop, in CI and in a small offline container: two workers
and no console output under `CI=true`, no files left in the working tree, and the benchmarks only
in `npm run test:performance`. The owner's part (`package.json`'s `test:performance` and CI's
single test run) lands in this planning PR; the run changes only `jest.config.js` and `tests/`.

## Technical context

TypeScript (ES modules), Node 24, Jest 29 with ts-jest (`jest.config.js`, setup file
`tests/setup.ts`). 94 suites, about 1,800 tests; a green run takes about 25 s with 2 workers.

## Constitution check

- **III (tests with every change)**: the change is to the test setup; the suite and coverage
  thresholds must still pass.
- **VI (dependencies and toolchain in planning)**: no dependency changes; the `package.json`
  script change is in this planning PR.
- **VII (deterministic, offline tests)**: removing the benchmarks' timing assertion from the
  default run and the working-tree writes serves it directly.
- **VIII (planning files and CI are the owner's)**: `.github/` changes are in this planning PR;
  allowed paths are `jest.config.js`, `tests/` and this item's `tasks.md`.

## Design

- `jest.config.js`: read `process.env.CI` and `process.env.RUN_BENCHMARKS`; with `CI`, add
  `maxWorkers: 2` and `silent: true`; without `RUN_BENCHMARKS`, add `<rootDir>/tests/benchmarks/`
  to `testPathIgnorePatterns`.
- `tests/setup.ts`: if `DOCUMCP_STORAGE_DIR` is unset, set it to a folder under `os.tmpdir()`.
- Tests that write relative paths (research R3) run in a temp working directory and restore the
  previous one in `afterEach`/`afterAll`.

## Verification

`CI=true npx jest` in the toolchain container: green, output under 50 KB; then
`git status --porcelain --ignored` lists nothing outside `node_modules/` and `coverage/`;
`npm test -- --coverage` passes its thresholds; `RUN_BENCHMARKS=1 npx jest --listTests
--testPathPattern=benchmarks` lists the benchmark files.
