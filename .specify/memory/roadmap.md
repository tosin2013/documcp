<!--
SYNC IMPACT REPORT
==================
Version change: 1.5.0 → 1.5.1
Bump rationale: PATCH — a clarification in 007's notes: invalid arguments get one error code.
Changes this revision (owner go-ahead 2026-12-09):
  - 007 notes: with validation before dispatch, every tool answers invalid arguments with
    TOOL_EXECUTION_ERROR; three tools' own error codes for that case change (research R7).
Specs affected: 007
Open questions added/resolved: none

Prior: Version change: 1.4.0 → 1.5.0
Bump rationale: MINOR — 007 specced (status), with a material outcome change: tools/list changes
for two tools whose published schema disagrees with the one they run (owner decision: the
runtime schema wins). 006's status change to verified (forge run 20261208T145100Z, fc44876)
didn't bump the version either; this revision records it.
Changes this revision (owner go-ahead 2026-12-08):
  - 007: planned → specced; spec dir specs/007-tool-registry/; outcome says which two tools'
    published schemas change; notes record the two owner decisions and the three slices.
Specs affected: 006 (recorded), 007
Open questions added/resolved: none

Prior: Version change: 1.3.0 → 1.4.0
Bump rationale: MINOR — 006 specced (status) and its scope narrowed: the jest preset change
moves to Scope (out).
Changes this revision (owner go-ahead 2026-12-07):
  - 006: planned → specced; spec dir specs/006-test-infrastructure/; the preset change moves to
    Scope (out) with the reason; notes record the owner's part in the planning PR.
Specs affected: 006
Open questions added/resolved: none

Prior: Version change: 1.2.1 → 1.3.0
Bump rationale: MINOR — two new planned items, 006 (test infrastructure) and 007 (server
structure), from the 2026-12-06 pre-planning review. The footer is corrected too: it still said
1.2.0 after the 1.2.1 change, and 004's status change to verified (forge run 20261207T160913Z)
did not bump the version.
Changes this revision (owner go-ahead 2026-12-07):
  - Added 006 — Test infrastructure: run the suite the same way everywhere
  - Added 007 — Server structure: a tool registry (depends on 004)
Specs affected: 006, 007
Open questions added/resolved: none

Prior: Version change: 1.2.0 → 1.2.1
Bump rationale: PATCH — 004 specced as a dependency item; its dependency on 001 dropped (it needs
only Node 24, which 001's US1 merged).

Prior: Version change: 1.1.1 → 1.2.0
Bump rationale: MINOR — new deferred item 005 (unused memory subsystems).

Prior: Version change: 1.1.0 → 1.1.1
Bump rationale: PATCH — Q3 moved into 001's notes (001 answers it).

Prior: Version change: 1.0.0 → 1.1.0
Bump rationale: MINOR — new planned spec 004 (zod 4 migration) and a new dependency for 003.

Changes this revision (1.1.0):
  - Added spec 004 — zod 4 migration (production audit: zod high advisory GHSA-mrhx-c7xc-m3w5)
  - 003 now depends on 004
  - Planning PR also ran `npm audit fix` and moved simple-git to 4 (critical advisories)

Changes in 1.0.0:
  - Added spec 001 — v2.0 foundation (Node 24, skills layer, CLI verdict)
  - Added spec 002 — Rename (needs-info: the new name)
  - Added spec 003 — v2.0 release
  - Decisions recorded: C-01 to C-06

Specs affected: 001, 002, 003
Open questions added/resolved: Q1, Q2, Q3 added

Notes: built from the owner's v2.0 product requirements (2026-11-23), which are kept outside
this public repository; their goals, decisions and gates are carried here.
-->

# DocuMCP — Spec Roadmap

Living, non-binding map of the specs planned for DocuMCP. It is **not a commitment to order or
scope**; it captures the decisions, outcomes and constraints behind each planned spec so they
are not lost before the spec that needs them is written. Foundations: the project
[constitution](constitution.md).

Status legend (lifecycle): **undecided** · **needs-info** · **planned** · **specced** ·
**in-progress** · **implemented** · **verified** · **deferred** · **abandoned**.

---

## Vision & End States

- DocuMCP 2.0 ships under a new, ownable, transport-neutral name, with the old npm package
  deprecated and pointing to it, and no user broken silently.
- The repository is back to a maintainable baseline: CI green on `main` on a supported Node
  LTS, dependency updates and issues triaged.
- An embedded `skills/` layer lets an agent with no prior context run a correct documentation
  analysis through DocuMCP's tools.

## Constraints & Decisions

- **C-01 — One concise spec per item:** each item gets one spec; work beyond its scope gets its
  own item. The v2.0 work is three items because the rename can't be specified before the name
  is chosen.
- **C-02 — Node 24 LTS:** v2.0 targets Node 24 (Node 25 is end of life since 2026-06).
- **C-03 — Context7 dual pattern:** the repository keeps the MCP server and gains an embedded
  `skills/` folder in the Agent Skills format. Skills orchestrate the tools; they never
  re-implement analysis logic (constitution V).
- **C-04 — The new name is the owner's choice:** it must be transport-neutral (not tied to
  "MCP"). Candidate evaluation (npm, GitHub, domain availability, trademark check) prepares that
  decision; it doesn't make it. No candidate is decided.
- **C-05 — No new analysis features in v2.0:** the tool surface carries over unchanged except
  where the rename forces identifier changes (constitution IV).
- **C-06 — Built with Chalkeus:** items are built by Chalkeus forge runs (one slice per run
  where an item has user-story slices), and the owner reviews and merges every pull request.

## Planned Specs

### 001 — v2.0 foundation: Node 24, skills layer, CLI verdict  [status: specced]

- **Description:** Move DocuMCP to Node 24 LTS with CI green, add the flagship documentation-analysis
  skill under `skills/`, and record a verdict with evidence on the standalone CLI (issue #126).
- **Outcome:** CI and `npm test` pass on Node 24; `skills/` holds a flagship skill that a cold
  agent can follow to a correct analysis using only DocuMCP's tools, with a gap log of every
  improvisation; a verdict memo on #126 states build or don't build, with evidence.
- **Scope (in):** `.nvmrc`, `engines`, `@types/node` and CI's Node version; fixes needed for a
  green, offline, leak-free test run on Node 24; the `skills/` folder and its flagship skill; the
  #126 verdict memo, which reviews ADR-0017.
- **Scope (out):** the rename (002); publishing (003); building the CLI (a later item, only if
  the verdict says build and the owner approves); triage of Dependabot pull requests and issues
  (owner work, see Cross-Cutting Notes).
- **Depends on:** none
- **Governed by:** C-02, C-03, C-05, ADR-0017
- **Spec dir:** specs/001-v2-foundation/
- **Notes:** sliced by user story: US1 Node 24 baseline, US2 skills layer, US3 CLI verdict. US2
  and US3 build on US1's green baseline. US3's memo says whether to keep, amend or supersede
  ADR-0017 (standalone CLI, accepted); a build, if any, is a later item the owner approves.

### 002 — Rename to the new product name  [status: needs-info]

- **Description:** Rename the npm package, GitHub repository, binary, MCP server identifier,
  docs site, README and in-code identifiers to the owner's chosen name.
- **Outcome:** _to be defined_ once the name and the compatibility strategy are chosen.
- **Scope (in):** _to be defined_
- **Depends on:** 001
- **Governed by:** C-04
- **Notes:** blocked on Q1 and Q2. Recommendation for Q2: a clean break with a loud deprecation,
  given the small installed base.

### 003 — v2.0 release  [status: planned]

- **Description:** Release 2.0.0 under the new name, with a CHANGELOG entry and a migration note
  for existing npm users.
- **Outcome:** 2.0.0 is live on npm under the new name; the old package is deprecated with a
  pointer and still installs; the old docs domain redirects (301) to the new one.
- **Scope (in):** version, CHANGELOG, migration note in the README.
- **Scope (out):** publishing to npm and the domain cutover, which the owner does by hand.
- **Depends on:** 001, 002, 004

### 004 — zod 4 migration  [status: verified]

- **Description:** Move from zod 3 to zod 4, which fixes a high-severity advisory
  (GHSA-mrhx-c7xc-m3w5) that `npm audit --production` reports, and replace `zod-to-json-schema`
  (no zod 4 support) with zod 4's own JSON Schema output.
- **Outcome:** zod 4 is the only zod; the production audit has no high or critical finding; every
  MCP tool's published input schema is unchanged, or each difference is listed and accepted by
  the owner.
- **Scope (in):** the zod dependency change (in its planning PR, constitution VI), code changes
  for zod 4's API, and a before/after comparison of all tool input schemas.
- **Scope (out):** new tools or new parameters.
- **Depends on:** none
- **Governed by:** C-05
- **Spec dir:** specs/004-zod-4-migration/
- **Notes:** CI's Security Audit job fails on this advisory until 004 lands; the audit step is
  not loosened meanwhile. Tried 2026-11-23: zod 4 gives 3 type errors (`ZodTypeDef` in
  `src/index.ts` and `change-watcher.ts`, `ZodError.errors` in `cleanup-agent-artifacts.ts`).
  2026-11-27: specced as a dependency item (approved bump: commit `d63d0e1` on `deps/zod-4`);
  research found one helper keeps all 52 tool schemas identical. No longer depends on 001: it
  needs only Node 24, which 001's US1 merged, and readiness requires dependencies `verified`.

### 005 — Unused memory subsystems: remove or implement  [status: deferred]

- **Description:** Decide the fate of the memory subsystems behind three stub MCP tools
  (`memory_pruning`, `memory_temporal_analysis`, `memory_agent_network`): the classes
  `MemoryPruningSystem`, `TemporalMemoryAnalysis` and `MultiAgentMemorySharing` (about 3,200
  lines with `visualization.ts` and `export-import.ts`) exist and are tested, but the server
  never uses them; its tools answer "feature is being developed".
- **Outcome:** _to be defined_: either the unused code is removed (the three tools stay as they
  are, or are retired with the owner's approval, constitution IV), or the tools are implemented
  on top of it (a new feature, after 2.0, C-05).
- **Scope (in):** _to be defined_
- **Depends on:** 001
- **Notes:** Added 2026-11-25 (owner), from 001 US1's leak research: their constructor timers
  kept Jest workers alive (fixed in 001 by not starting timers in constructors). Deferred: the
  owner doesn't see their value yet.

### 006 — Test infrastructure: run the suite the same way everywhere  [status: verified]

- **Description:** The suite itself is quick (about 50 s single-process, about 20 s with two
  workers), but how it runs makes it slow, noisy and environment-dependent: jest has no worker
  limit, the suite prints about 305 KB per run, tests write into the working tree, and CI runs
  the suite three times.
- **Outcome:** `npm test` gives the same result on a laptop, in CI and in a 3.5 CPU / 4 GiB
  container with no network or git: a pinned worker count, under 50 KB of output on a green run,
  no files left in the working tree, and CI running the suite once (plus coverage in that run).
- **Scope (in):** `maxWorkers` and `workerIdleMemoryLimit` in the jest config; console output
  silenced in CI (or a console-mocking setup file); tests that write files use temp folders
  (`.documcp/memory`, `backup_*.json`, `user/`, `invalid/`, `process.chdir` in 6 files); one CI
  test run instead of three, with the benchmarks split out of the default `testMatch` and their
  timing assertion made non-flaky; ~~the jest preset made honest (drop the unused ESM settings, add
  `isolatedModules`)~~ (moved to Scope (out), 2026-12-07).
- **Scope (out):** moving to another test runner (Vitest doesn't touch these causes); new tests
  for features; coverage targets; the jest preset change (with `isolatedModules`, ts-jest stops
  type-checking test files, and that check is what caught the 004 hidden test's errors; the
  owner decides it separately).
- **Depends on:** none
- **Spec dir:** specs/006-test-infrastructure/
- **Notes:** from the 2026-12-06 pre-planning review (Chalkeus case study:
  https://github.com/tosin2013/chalkeus/blob/main/docs/case-study-documcp-review.md, findings
  4–9). The git-dependent test was fixed separately (#233). Chalkeus forge pins the workers in
  its own test command meanwhile (`--maxWorkers=2 --silent`). About a day. 2026-12-07: specced;
  the owner's part (`test:performance` sets `RUN_BENCHMARKS=1`; CI runs the suite once) lands in
  the planning PR, since `package.json` and `.github/` are the owner's (constitution VI, VIII).

### 007 — Server structure: a tool registry instead of one 3,900-line file  [status: verified]

- **Description:** `src/index.ts` holds every tool's schema, the prompts and resources, and one
  ~52-case `switch`; each tool change edits it in up to three places, so parallel branches
  conflict there. Schemas are defined two or three times, validation is per tool (39 `as any`
  casts), and importing `index.ts` starts the server.
- **Outcome:** each tool is one registration (name, schema, handler, path arguments) and
  `index.ts` loops over them; one schema per tool, parsed once before dispatch; the server can be
  imported without starting it; `tools/list` output is unchanged (004's schema snapshot checks
  it) except two published schemas corrected to what the tools already run:
  `evaluate_readme_health.readme_path` gains `minLength: 1` and `optimize_readme`'s
  `preserve_existing` defaults to `false` (007's contract).
- **Scope (in):** a tool registry; moving each tool's schema next to its handler and removing
  the duplicate and unused `Tool` objects; central validation; folding the path-argument table
  (`src/utils/tool-path-args.ts`, #232) and the remaining per-tool path checks into the registry;
  splitting the server, the registry and the binary entry point.
- **Scope (out):** behaviour changes; new tools or parameters (C-05); the memory tools' fate
  (005).
- **Depends on:** 004
- **Notes:** from the same review (findings 10–13). Do it after 004 (its schema snapshot is the
  safety net, and #232's table is the first step) and before 001's US2/US3 and 002, which touch
  identifiers across `index.ts`. Mostly mechanical, but large.
  Specced 2026-12-08. Owner decisions: where a published schema and the tool's runtime schema
  differ (2 of 52 tools), the runtime one wins; three slices, one per user story (14, 17 and 21
  tools), each one forge run merged before the next. Tools that never validated their input
  (4 src/tools tools, the 18 memory tools, 3 inline handlers) are validated against their
  published schema. Owner decision (2026-12-09): invalid arguments get one error code,
  `TOOL_EXECUTION_ERROR`, for every tool; tools that answered with their own code
  (`analyze_readme`, `readme_best_practices`, `manage_preferences` in slice 1) change.
- **Spec dir:** specs/007-tool-registry/

## Open Questions

- Q1 — The new product name (owner decision, C-04). Unblocks 002.
- Q2 — Compatibility strategy for the rename: clean break or forwarding shims for one major
  version (owner decision, with the name). Unblocks 002.
- ~~Q3 — Keep or supersede ADR-0017?~~ Moved into 001's Notes (2026-11-23): 001's verdict
  memo answers it, so it isn't an open question blocking 001.

## Cross-Cutting Notes

- **Owner work outside the items:** triage the open Dependabot pull requests (merge, batch or
  close with a reason) and the open issues (#105, #121–#126, #128, #129, #163), each with a
  one-line disposition. Dependency changes still follow constitution VI.
- The docs site (Docusaurus) moves domains with 002 and 003; the old domain keeps 301 redirects.

---

**Version**: 1.5.1 | **Ratified**: 2026-11-23 | **Last Amended**: 2026-12-09
