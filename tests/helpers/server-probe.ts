// Probe the server over an in-memory transport and print a JSON report on
// stdout. Run under `node --import tsx` from the repository root.
import { createServer } from "../../src/server.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

function parseToolError(result: { content: unknown[] }): {
  code?: string;
  message?: string;
} {
  const text = result.content
    .map((c) => (c as { text?: string }).text ?? "")
    .join("\n");
  const parsed = JSON.parse(text) as {
    error?: { code?: string; message?: string };
  };
  return { code: parsed.error?.code, message: parsed.error?.message };
}

async function main(): Promise<void> {
  const server = createServer({ allowedRoots: [process.cwd()] });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "probe", version: "0" });
  await client.connect(clientTransport);

  const listResult = await client.listTools();

  const invalidResult = await client.callTool({
    name: "analyze_repository",
    arguments: {},
  });

  // The tools that did not validate their input before slice US2: a call with
  // a missing required argument must now be rejected before the tool runs.
  const unvalidatedTools = [
    "populate_diataxis_content",
    "update_existing_documentation",
    "validate_diataxis_content",
    "validate_content",
  ];
  const invalidUnvalidated: Record<string, { code?: string; message?: string }> =
    {};
  for (const name of unvalidatedTools) {
    const result = await client.callTool({ name, arguments: {} });
    invalidUnvalidated[name] = parseToolError(result);
  }

  const unknownResult = await client.callTool({
    name: "does_not_exist",
    arguments: {},
  });
  const unknownParsed = parseToolError(unknownResult);

  process.stdout.write(
    JSON.stringify({
      tools: listResult.tools.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
      })),
      invalid: parseToolError(invalidResult),
      invalidUnvalidated,
      unknown: { message: unknownParsed.message },
    }),
  );
}

main().catch((error) => {
  process.stderr.write(String(error));
  process.exit(1);
});
