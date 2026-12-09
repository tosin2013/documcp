# Research: server structure — a tool registry (007)

Measured on documcp main `fc44876` (2026-12-08), after 004 and 006.

## R1 — What `index.ts` holds, and the safety net

- `src/index.ts`: 3,896 lines. `TOOLS` (lines 401–1312) defines 33 tools inline plus
  `change_watcher` (from `changeWatcherTool`) and spreads the 18 `memoryTools`
  (`src/memory/index.ts:90`): 52 tools. `PROMPTS` (1318) and `RESOURCES` (1633) follow; the
  `CallToolRequestSchema` handler (2536–3880) is one `switch` with 52 cases; `main()` (3882) is
  called at module load, so importing the file starts the server on stdio.
- `server` is created at module level (142); `--root` arguments are read from `process.argv` at
  module level (100–120).
- 004's contract `specs/004-zod-4-migration/contracts/tool-schemas.json` (52 tools, rendered by
  `contracts/tools/list-tools.mjs` from the built server) is **identical** to today's
  `tools/list`: built and compared on `fc44876`.
- Largest cases: `memory_enhanced_recommendation` 87 lines, `change_watcher` 77,
  `memory_intelligent_analysis` 74, `validate_diataxis_content` 67, `read_directory` 66; most
  src/tools cases are 5–45 lines (call the tool function, sometimes remember a result in memory,
  wrap the result).

## R2 — Published schema versus the schema each tool runs

Each published schema in `TOOLS` and the schema the tool's own file parses with (`inputSchema.parse(args)`
in the tool function) were rendered to JSON Schema with `toolInputSchema` and compared, ignoring
descriptions:

| Tools | Count | Finding |
|---|---|---|
| analyze_repository, recommend_ssg, generate_config, setup_structure, setup_playwright_tests, deploy_site, verify_deployment, detect_documentation_gaps, test_local_deployment, readme_best_practices, check_documentation_links, generate_readme_template, validate_readme_checklist, analyze_readme, manage_preferences, analyze_deployments, sync_code_to_docs, generate_contextual_content, track_documentation_freshness, validate_documentation_freshness, cleanup_agent_artifacts | 21 | same JSON Schema; some runtime schemas carry custom error messages (for example `min(1, "Project path is required")`) |
| record_drift_outcome, manage_sitemap, generate_llm_context | 3 | already one schema: `TOOLS` uses the tool file's exported schema |
| evaluate_readme_health | 1 | runtime `readme_path` has `minLength: 1`; published has none |
| optimize_readme | 1 | runtime `preserve_existing` defaults to `false`; published says `true` |

**Decision (owner, 2026-12-08): the runtime schema wins.** Behaviour stays as it is; the
published list gains `minLength: 1` on `evaluate_readme_health.readme_path` and changes
`optimize_readme.preserve_existing`'s default to `false`. The single schema keeps the published
field descriptions (descriptions don't affect validation). `contracts/tool-schemas.json` is 004's
snapshot with exactly these two changes.

## R3 — Tools that don't validate their input today

- `populate_diataxis_content`, `update_existing_documentation`, `validate_diataxis_content`,
  `validate_content`: their tool functions read arguments without parsing them. Two of the files
  also define an unused MCP `Tool` object with a JSON `inputSchema`
  (`src/tools/update-existing-documentation.ts:1256`, `src/tools/validate-content.ts:1572`).
- The 18 memory tools and the inline cases `deploy_pages`, `read_directory`,
  `get_community_insights` (and `change_watcher`'s published schema) are handled in the `switch`;
  no memory case calls `.parse` (5 `as any` casts among them).
- The memory tools' schemas are JSON objects in `src/memory/index.ts`, converted to zod at load
  time by a reducer in `TOOLS` (`...memoryTools.map(...)`), which keeps types and enums only.

**Decision:** these tools are validated against their published schema (FR-003). For the memory
tools, slice 3 writes zod schemas that render exactly today's published entries (the contract
checks it) and removes the reducer. Valid calls behave as today; calls the published schema
rejects now get `TOOL_EXECUTION_ERROR` instead of reaching the tool.

## R4 — Direct callers of tool functions

Tests and other modules call tool functions directly with raw arguments (for example
`analyzeRepository(args)` in `tests/tools/`), relying on the function's own `parse` for defaults.
**Decision:** tool functions keep parsing with the same exported schema object; the registry also
parses once before dispatch and passes the parsed value. Zod parsing of already-parsed input is
idempotent, so "one schema, parsed before dispatch" holds without breaking direct callers.

## R5 — Slices (owner decision, 2026-12-08: three slices)

- **Group A (slice 1, US1):** the registry, the server/entry split and registry-first dispatch
  with the old `switch` as fallback; tools: analyze_repository, recommend_ssg, generate_config,
  setup_structure, setup_playwright_tests, deploy_site, verify_deployment,
  detect_documentation_gaps, test_local_deployment, readme_best_practices,
  check_documentation_links, validate_readme_checklist, analyze_readme, manage_preferences (14,
  all with identical schemas).
- **Group B (slice 2, US2):** evaluate_readme_health, optimize_readme, generate_readme_template,
  analyze_deployments, sync_code_to_docs, record_drift_outcome, generate_contextual_content,
  track_documentation_freshness, validate_documentation_freshness, manage_sitemap,
  generate_llm_context, cleanup_agent_artifacts, change_watcher, populate_diataxis_content,
  update_existing_documentation, validate_diataxis_content, validate_content (17).
- **Group C (slice 3, US3):** the 18 memory tools, deploy_pages, read_directory,
  get_community_insights (21); then remove the `switch`, `TOOLS`, the reducer and the per-tool
  path checks.

Sizing: 006's worker finished one slice-sized change in 10 minutes with 4 GiB; a slice here
moves 14–21 cases of 5–87 lines each plus their schemas. The documcp profile uses a 4 GiB worker
and a 40-minute deadline.

## R6 — Path checks

- `src/utils/tool-path-args.ts` (`TOOL_PATH_ARGS`, 26 tools, #232) is checked once before the
  `switch` (`findDeniedPathArg`). 17 per-tool `isPathAllowed(` checks remain inside cases
  (`src/index.ts` 2564–3252); they duplicate the central check.
- `tests/utils/tool-path-args.test.ts` reads `src/index.ts`'s text to find each listed tool's
  schema (lines 98–107); it must read the registrations instead once schemas move.

**Decision:** each registration declares `pathArgs`; the central check reads them. Slice 3
replaces `TOOL_PATH_ARGS` with the registrations and removes the per-tool checks; until then a
registration's `pathArgs` must match the table's entry for that tool.

## R7 — How tools answer invalid arguments today

Each group A tool was called with `{}` through the built server (`dist/index.js`) on `1c85eac`:

| Tools | Today's answer |
|---|---|
| analyze_repository, recommend_ssg, generate_config, setup_structure, setup_playwright_tests, deploy_site, verify_deployment, detect_documentation_gaps, test_local_deployment, validate_readme_checklist | `TOOL_EXECUTION_ERROR`, message = the zod parse error (the tool's `parse` throws; the server's catch formats it) |
| analyze_readme, readme_best_practices | `ANALYSIS_FAILED`, message "Failed to analyze README", the parse error in `details` (the tool catches it) |
| manage_preferences | `PREFERENCE_MANAGEMENT_FAILED` (the tool catches it) |
| check_documentation_links | `NO_DOCUMENTATION_FILES` (`{}` is valid: every field has a default) |

**Decision (owner, 2026-12-08):** with validation before dispatch, every tool answers arguments
its schema rejects with `TOOL_EXECUTION_ERROR` and the parse error as the message; the three
tool-specific codes above change. Slices 2 and 3 apply the same rule to their tools. Calls with
valid arguments are unaffected.

## R8 — Testing the server under this repository's jest setup

Measured while checking the plan on `1c85eac`:

- jest runs ts-jest in CommonJS mode. `import.meta` in any module a test loads fails to compile
  (TS1343; `src/utils/ast-tree-sitter.ts` documents this), and ESM-only packages fail to load
  (`globby`, used by `src/utils/code-scanner.ts`, `src/utils/artifact-detector.ts` and
  `src/tools/cleanup-agent-artifacts.ts`; the reason `jest.config.js` ignores two test files).
  A module that imports every tool, like the server, can't be imported by a jest test as is.
- Coverage counts only the files the tests load. A test that imports the server loads many
  files no test exercised before (for example `src/tools/populate-content.ts`) and drops global
  coverage below the thresholds (measured: lines 90% → 76%).
- `tsx` is a declared dependency: `node --import tsx <script>` loads the server's sources in a
  child process in about half a second, offline. A test that runs the server that way (and
  reads a JSON report from it) checks it without loading it into jest, so neither problem
  applies.

**Consequences for the slices:** the server module and what it imports must not use
`import.meta` if a jest test is to import them (the package version can be read without it);
tests that need the whole server run it in a child process. `jest.config.js` stays unchanged
(not in the allowed paths).

