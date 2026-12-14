# Implementation plan: server structure — a tool registry (007)

**Spec**: [spec.md](spec.md) · **Research**: [research.md](research.md) · **Tasks**: [tasks.md](tasks.md)
· **Contract**: [contracts/tool-schemas.json](contracts/tool-schemas.json)

## Summary

Replace `src/index.ts`'s `TOOLS` array and 52-case `switch` with tool registrations, split the
server from the binary entry point, validate every call once before dispatch, and fold the
path-argument table into the registrations. Three slices (research R5), each one forge run,
merged before the next starts. `tools/list` stays equal to the contract (004's snapshot plus the
two runtime-schema corrections from research R2) once slice 2 has moved those two tools; after
slice 1 it still equals 004's snapshot.

## Technical context

TypeScript (ES modules), Node 24, `@modelcontextprotocol/sdk` (`Server`, stdio transport), zod 4
(after 004), `toolInputSchema` (`src/utils/tool-input-schema.ts`) renders zod to the published
JSON Schema. Jest 29 with ts-jest; about 1,800 tests.

## Constitution check

- **III (tests with every change)**: each slice adds or updates tests for its registrations; the
  suite and coverage thresholds pass after each slice.
- **V / C-05 (no new tools or parameters)**: no tool or parameter is added or removed; the two
  schema corrections publish what the tools already do (owner decision, research R2).
- **VI (dependencies in planning)**: no dependency changes.
- **VIII (planning files are the owner's)**: allowed paths are `src/`, `tests/` and this item's
  `tasks.md`; the contract is written in this planning PR.

## Design

- `src/tools/registry.ts`: `ToolRegistration` type (`name`, `description`, `inputSchema` (zod
  object), `handler(args, extra)`, `pathArgs`), a `defineTool()` helper that keeps the handler's
  argument type tied to the schema, and the list of all registrations in today's tool order.
- Registrations live next to their tool (each `src/tools/<tool>.ts` exports its schema and its
  registration) or, for the memory tools and inline handlers, in a group module (for example
  `src/tools/registrations/memory.ts`). A registration's handler holds what the `switch` case did
  (remembering results in memory, wrapping the result), moved unchanged.
- `src/server.ts`: `createServer({ allowedRoots })` builds the `Server` and its handlers
  (`tools/list` from the registrations via `toolInputSchema`, `tools/call`, prompts, resources,
  roots); `startServer(options)` connects the stdio transport and prints today's startup lines.
  No module-level side effects.
- `tools/call`: look up the registration; run the allowed-roots check from its `pathArgs`; parse
  the arguments with its schema (a parse error becomes `TOOL_EXECUTION_ERROR`, research R7); call
  the handler. In slices 1 and 2, a name without a registration falls through to the old `switch`.
- `src/index.ts`: reads `--root` arguments and calls `startServer`; under 300 lines after slice 3.
- Prompts and resources may stay in their current form (moved out of `index.ts` with the server
  or into their own modules); their output doesn't change.

- Tests that need the whole server run it in a child process (`node --import tsx`), and the
  server's import graph avoids `import.meta` (research R8): jest here is CommonJS, can't load
  ESM-only packages, and counts coverage only for files tests load. Start that child once per
  test file and allow it at least 240 s: under the full suite on 2 CPUs a shorter timeout kills
  it, and the test sees exit status `null`.

## Verification

After each slice: `npm run typecheck`, `npm run build`, the full suite with coverage, and
`node specs/004-zod-4-migration/contracts/tools/list-tools.mjs "$PWD" <tmpdir>` compared by name
with 004's snapshot (slice 1) or `contracts/tool-schemas.json` (slices 2 and 3); `node dist/index.js --root <dir>` still starts and answers
`tools/list`.
