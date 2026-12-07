import { z } from "zod";
import { toolInputSchema } from "../../src/utils/tool-input-schema.js";

describe("toolInputSchema", () => {
  it("renders a draft-07 schema with defaults optional and additionalProperties: false", () => {
    const schema = z.object({
      a: z.string(),
      d: z.enum(["x", "y"]).default("x"),
      n: z.object({ b: z.number() }).optional(),
    });

    expect(toolInputSchema(schema)).toEqual({
      $schema: "http://json-schema.org/draft-07/schema#",
      type: "object",
      properties: {
        a: { type: "string" },
        d: {
          default: "x",
          type: "string",
          enum: ["x", "y"],
        },
        n: {
          type: "object",
          properties: {
            b: { type: "number" },
          },
          required: ["b"],
          additionalProperties: false,
        },
      },
      required: ["a"],
      additionalProperties: false,
    });
  });
});
