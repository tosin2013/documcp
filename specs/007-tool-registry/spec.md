# Feature Specification: Server structure — a tool registry instead of one 3,900-line file

**Feature Branch**: `007-tool-registry`
**Created**: 2026-12-08
**Status**: Draft
**Input**: roadmap item 007: `src/index.ts` (3,896 lines) holds every tool's schema, the prompts
and resources, and one 52-case `switch`; each tool change edits it in up to three places, schemas
are defined two or three times, validation is per tool, and importing `index.ts` starts the
server.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The server can be imported, and tools are registrations (Priority: P1) 🎯 MVP

A maintainer adds or changes a tool in one place: a registration (name, description, schema,
handler, path arguments) next to the tool's code. The server is a module that can be imported
and started explicitly; the binary entry point only reads its arguments and starts it. This slice
builds the registry and the server/entry split, and moves the first group of tools onto it
(research R5, group A); the other tools keep working through the old `switch` until slices 2
and 3 move them.

**Why this priority**: every later change, including 001's US2/US3 and 002, edits `index.ts`
today; the registry is the structure the rest of the item moves tools onto.

**Independent Test**: import the server module and check nothing starts; create a server, list
its tools and compare them with the contract; call a group A tool through the server.

**Acceptance Scenarios**:

1. **Given** the built or source server module, **When** it is imported, **Then** no transport
   connects, nothing is read from stdin and nothing is printed; the server starts only when its
   start function is called (the binary entry point calls it).
2. **Given** a server created from the module, **When** a client lists its tools, **Then** the
   result equals 004's snapshot (`specs/004-zod-4-migration/contracts/tool-schemas.json`),
   compared by tool name: slice 1 changes no published schema.
3. **Given** a group A tool (for example `analyze_repository`), **When** it is called with valid
   arguments, **Then** the result is the same as before the change; **When** it is called with
   arguments its schema rejects, **Then** the response is a `TOOL_EXECUTION_ERROR` whose message
   is the schema's parse error, and the tool's code does not run (for most group A tools that is
   exactly today's response; research R7 lists the three whose error code changes).
4. **Given** a group A tool, **When** its registration is inspected, **Then** its schema is the
   one object its tool file exports and validates with (no second copy in `index.ts`), and its
   path arguments are declared in the registration.

### User Story 2 - Every src/tools tool is registered, with one schema (Priority: P1)

The remaining tools implemented under `src/tools/` (research R5, group B) move to registrations.
Where today's published schema differs from the one the tool runs (research R2), the runtime one
wins and the published tool list changes to match it (contract). Tools that never validated
their input (research R3) are validated against their published schema. The unused duplicate
`Tool` objects in tool files are removed.

**Why this priority**: two published schemas are wrong today (`optimize_readme` publishes
`preserve_existing` defaulting to `true` but runs with `false`), and four tools take any input.

**Independent Test**: list the tools and compare with the contract; call each group B tool with
valid and invalid arguments.

**Acceptance Scenarios**:

1. **Given** the server, **When** a client lists its tools, **Then** `evaluate_readme_health`'s
   `readme_path` has `minLength: 1` and `optimize_readme`'s `preserve_existing` defaults to
   `false`, and every other tool is unchanged (contract).
2. **Given** a group B tool, **When** it is called with valid arguments, **Then** the result is
   the same as before the change.
3. **Given** `validate_content`, `validate_diataxis_content`, `populate_diataxis_content` or
   `update_existing_documentation`, **When** it is called with arguments its published schema
   rejects (for example a missing required field), **Then** the response is a
   `TOOL_EXECUTION_ERROR` and the tool's code does not run.

### User Story 3 - No switch, one table, one validation path (Priority: P2)

The last tools (the 18 memory tools and the inline handlers `deploy_pages`, `read_directory`,
`get_community_insights`; research R5, group C) move to registrations; the `switch`, the `TOOLS`
array, the per-tool path checks in `index.ts` and the memory tools' JSON-to-zod converter are
removed. The path-argument table (`src/utils/tool-path-args.ts`) is replaced by the
registrations' path arguments.

**Why this priority**: until the `switch` is gone, a tool can still be changed in two places.

**Independent Test**: count `case "` lines and the `TOOLS` array in `src/index.ts` and the server
module; list the tools; call memory and inline tools; call a tool with a path outside the allowed
roots.

**Acceptance Scenarios**:

1. **Given** the source, **When** the server and entry modules are read, **Then** they contain no
   per-tool `switch` and no tool definitions; `src/index.ts` is under 300 lines.
2. **Given** the server, **When** a client lists its tools, **Then** the result equals the
   contract, including the 18 memory tools.
3. **Given** any tool with a path argument (today's `TOOL_PATH_ARGS`), **When** it is called with
   a path outside the allowed roots, **Then** the response is today's `PERMISSION_DENIED`, before
   the tool runs.
4. **Given** a memory tool, **When** it is called with valid arguments, **Then** the result is the
   same as before the change.

### Edge Cases

- A tool name that isn't registered returns today's error (`Unknown tool: <name>`, inside
  `TOOL_EXECUTION_ERROR`).
- Tools whose handler is called directly by tests or other code with raw arguments keep parsing
  them (the same schema object; parsing parsed input again is idempotent), so direct callers are
  unaffected (research R4).
- The order of `tools/list` may change; clients and the contract compare by name.
- `cleanup_agent_artifacts` is published but its tests are ignored in `jest.config.js`; its
  registration follows the same rules as any other.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each tool MUST be defined by one registration (name, description, zod input
  schema, handler, path arguments), kept next to the tool's code or in a registration module for
  its group; the server builds `tools/list` and dispatch from the registrations.
- **FR-002**: Each tool MUST have one input schema object: the one it validates with at runtime
  (research R2). `tools/list` MUST equal `contracts/tool-schemas.json`, compared by tool name,
  after slices 2 and 3 (after slice 1 it equals 004's snapshot, since the two corrected tools
  move in slice 2).
- **FR-003**: The server MUST parse a call's arguments with the tool's schema once, before the
  handler runs, and pass the parsed arguments to the handler; a parse failure MUST produce a
  `TOOL_EXECUTION_ERROR` response (the server's existing error response) with the parse error's
  message, without running the handler. This applies to every tool, including those that today
  catch their own parse error and answer with their own code (owner decision 2026-12-08,
  research R7).
- **FR-004**: Importing the server module MUST NOT start the server, connect a transport, read
  `process.argv` or print; the binary entry point (`src/index.ts`, `dist/index.js`) reads
  `--root` and starts it, so `node dist/index.js` behaves as today.
- **FR-005**: The allowed-roots check MUST run once, before dispatch, from the registrations'
  path arguments, covering at least every argument in today's `TOOL_PATH_ARGS`; per-tool copies
  of the check in `index.ts` are removed (slice 3).
- **FR-006**: No behaviour changes beyond FR-002's two schema corrections and FR-003's validation
  (tools that didn't validate now do, and invalid input gets one error code): for valid
  arguments every tool returns what it returns today;
  prompts, resources and roots are unchanged.
- **FR-007**: The full suite and the coverage thresholds MUST still pass; tests that read
  `src/index.ts`'s text to find schemas (`tests/utils/tool-path-args.test.ts`) are updated to read
  the registrations.

### Key Entities

- **Tool registration**: `{ name, description, inputSchema (zod object), handler(args, extra),
  pathArgs }`; `pathArgs` lists the argument names (or nested paths) that hold file system paths.
- **Server module**: creates the MCP server with its handlers from the registrations, prompts and
  resources; exports a start function; no side effects on import.
- **Entry point**: `src/index.ts`; parses arguments and calls the start function.

## Allowed paths

The union of the slices' lists below, for a check or run of the whole item.

- `src/*`
- `tests/*`
- `specs/007-tool-registry/tasks.md`

## Allowed paths (US1)

- `src/*`
- `tests/*`
- `specs/007-tool-registry/tasks.md`

## Allowed paths (US2)

- `src/*`
- `tests/*`
- `specs/007-tool-registry/tasks.md`

## Allowed paths (US3)

- `src/*`
- `tests/*`
- `specs/007-tool-registry/tasks.md`

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `tools/list` from the built server equals 004's snapshot by tool name after slice 1,
  and `contracts/tool-schemas.json` after slices 2 and 3.
- **SC-002**: After slice 3, `src/index.ts` is under 300 lines and no file has a per-tool
  `switch`; each tool's schema appears once in the source.
- **SC-003**: Adding a tool means adding one registration; no edit to the server or entry module.
- **SC-004**: The full suite and coverage thresholds pass after each slice.

## Assumptions

- Owner decision (2026-12-08): where a tool's published schema and its runtime schema differ,
  the runtime one wins (research R2); the contract records the two resulting changes.
- Owner decision (2026-12-08): invalid arguments get one error code, `TOOL_EXECUTION_ERROR`,
  for every tool, replacing the codes some tools return today for their own parse failures
  (research R7).
- Owner decision (2026-12-08): three slices, one per user story, each built by one forge run and
  merged before the next starts.
- 004's snapshot (`specs/004-zod-4-migration/contracts/tool-schemas.json`) equals today's
  `tools/list` (research R1); 007's contract is that snapshot plus the two corrections.
- The memory tools stay as they are in behaviour; whether they stay at all is 005's question.
