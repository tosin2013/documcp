import { z } from "zod";

/**
 * Convert a tool's zod schema to its published JSON Schema (draft-07).
 *
 * This is the single zod → JSON Schema conversion used by every tool, so the
 * `tools/list` input schemas can't drift apart between `src/index.ts` and
 * `src/tools/change-watcher.ts`. It reproduces the output the project
 * previously produced with `zod-to-json-schema` (see specs/004-zod-4-migration):
 * fields with a default are not required (`io: "input"`), the `$schema` is the
 * draft-07 URL (`target: "draft-7"`), and every object gets
 * `additionalProperties: false` (the `override`).
 */
export function toolInputSchema(schema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(schema, {
    io: "input", // fields with a default are optional, as before
    target: "draft-7", // "$schema": "http://json-schema.org/draft-07/schema#", as before
    override: (ctx) => {
      const s = ctx.jsonSchema as Record<string, unknown>;
      if (s.type === "object" && s.additionalProperties === undefined) {
        s.additionalProperties = false; // zod-to-json-schema's default for every object
      }
    },
  }) as Record<string, unknown>;
}
