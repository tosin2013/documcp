# Tasks: server structure — a tool registry

**Input**: `specs/007-tool-registry/` (spec, research, plan, contracts)
**Prerequisite (owner, in this planning PR, not a task here):** `contracts/tool-schemas.json`
records the expected `tools/list` (004's snapshot plus the two corrections in research R2).

Each phase is one slice, built by one Chalkeus forge run and merged before the next starts.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies)
- **[Story]**: the user story the task belongs to

---

## Phase 1: User Story 1 - The server can be imported, and tools are registrations (Priority: P1) 🎯 MVP

**Goal**: the registry and the server/entry split exist, and group A (research R5) runs through
them; every other tool still works through the old `switch`.

- [X] T001 [US1] Add `src/tools/registry.ts`: the `ToolRegistration` type (`name`,
  `description`, `inputSchema`, `handler(args, extra)`, `pathArgs`), a `defineTool()` helper and
  the exported list of registrations.
- [X] T002 [US1] Add `src/server.ts` with `createServer({ allowedRoots })` and
  `startServer(options)`: move the `Server` creation and the list/call/prompt/resource/roots
  handlers out of `src/index.ts`, with no module-level side effects; `src/index.ts` reads
  `--root` and calls `startServer`. Code that imports `TOOLS` from `src/index.ts` keeps
  working: `src/tools/generate-llm-context.ts` loads it with a dynamic import of
  `../index.js` (point it at `../server.js`, and re-export `TOOLS` from `src/index.ts`).
- [X] T003 [US1] In `tools/call`, for a registered tool: run the allowed-roots check from its
  `pathArgs`, parse the arguments once with its schema (a parse error returns today's
  `TOOL_EXECUTION_ERROR`), then call its handler; an unregistered name falls through to the old
  `switch`. `tools/list` lists registrations first, then the remaining `TOOLS` entries, rendered
  as today.
- [X] T004 [US1] Register group A: analyze_repository, recommend_ssg, generate_config,
  setup_structure, setup_playwright_tests, deploy_site, verify_deployment,
  detect_documentation_gaps, test_local_deployment, readme_best_practices,
  check_documentation_links, validate_readme_checklist, analyze_readme, manage_preferences. Each
  tool file exports its schema (with the published field descriptions) and its registration (the
  `switch` case's body, unchanged, as the handler; `pathArgs` equal to its `TOOL_PATH_ARGS`
  entry); remove its `TOOLS` entry, its `case` and its per-tool `isPathAllowed` check.
- [X] T005 [US1] Tests (run the server in a child process with `node --import tsx`, research
  R8): importing `src/server.ts` starts nothing; an invalid call returns `TOOL_EXECUTION_ERROR`
  (research R7); `tools/list` from
  `createServer` equals 004's snapshot (`specs/004-zod-4-migration/contracts/tool-schemas.json`)
  by name; update
  `tests/utils/tool-path-args.test.ts` to find group A schemas in the registrations.
  Start the child process **once** per test file (in `beforeAll`, reused by every test) and
  give it a timeout of at least 240 s (`spawnSync`'s `timeout`, and the `beforeAll` timeout
  above it): the grader runs the whole suite on 2 CPUs, where importing the server takes far
  longer than on a laptop, and a killed child reports `status` `null`, not a failed assertion.
- [X] T006 [US1] Verify (plan "Verification"): typecheck, build, full suite with coverage,
  `list-tools.mjs` output equals 004's snapshot by name.

**Checkpoint**: group A runs through the registry; `node dist/index.js` behaves as before.

---

## Phase 2: User Story 2 - Every src/tools tool is registered, with one schema (Priority: P1)

**Goal**: group B (research R5) runs through the registry with one schema each; the two schema
corrections are published.

- [X] T007 [US2] Register group B: evaluate_readme_health, optimize_readme,
  generate_readme_template, analyze_deployments, sync_code_to_docs, record_drift_outcome,
  generate_contextual_content, track_documentation_freshness, validate_documentation_freshness,
  manage_sitemap, generate_llm_context, cleanup_agent_artifacts, change_watcher, as in T004. For
  `evaluate_readme_health` and `optimize_readme` the runtime schema is the one schema (research
  R2).
- [X] T008 [US2] Register populate_diataxis_content, update_existing_documentation,
  validate_diataxis_content and validate_content with their published schema as the one schema
  (validated before dispatch, research R3); remove the unused `Tool` objects in
  `src/tools/update-existing-documentation.ts` and `src/tools/validate-content.ts`.
- [X] T009 [US2] Tests: `tools/list` equals the contract (including `readme_path`'s
  `minLength: 1` and `preserve_existing`'s default `false`); a call to each T008 tool with a
  missing required argument returns `TOOL_EXECUTION_ERROR`; update
  `tests/utils/tool-path-args.test.ts` for group B.
- [X] T010 [US2] Verify as in T006, comparing with `contracts/tool-schemas.json` (007's contract).

**Checkpoint**: only group C remains in the `switch`.

---

## Phase 3: User Story 3 - No switch, one table, one validation path (Priority: P2)

**Goal**: every tool is a registration; the `switch`, `TOOLS`, the memory reducer, the per-tool
path checks and `TOOL_PATH_ARGS` are gone.

- [ ] T011 [US3] Register the 18 memory tools in a group module with zod schemas that render
  exactly today's published entries (the contract), and their `switch` cases' bodies as
  handlers; remove the JSON-to-zod reducer in `TOOLS`. Keep `memoryTools`' exported shape only if
  something outside `index.ts` still imports it.
- [ ] T012 [US3] Register deploy_pages, read_directory and get_community_insights the same way.
- [ ] T013 [US3] Remove the `switch`, the `TOOLS` array (and its export) and the remaining
  per-tool path checks; the central check reads `pathArgs` from the registrations, and
  `src/utils/tool-path-args.ts`'s table is removed or derived from them (its `findDeniedPathArg`
  behaviour unchanged). `src/index.ts` ends under 300 lines.
- [ ] T014 [US3] Tests: `tools/list` equals the contract; a path outside the allowed roots is
  refused with `PERMISSION_DENIED` for every tool with `pathArgs`; memory tools answer as before;
  update `tests/utils/tool-path-args.test.ts` to read the registrations only.
- [ ] T015 [US3] Verify as in T010; also `node dist/index.js --root <dir>` starts and answers
  `tools/list`.

---

## Dependencies & execution order

- US1 → US2 → US3, one slice at a time; each starts after the previous slice's PR is merged.
- Within a slice, tools can be moved in any order; the verification task runs last.
