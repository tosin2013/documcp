// Probe the server over an in-memory transport and print a JSON report on
// stdout. Run under `node --import tsx` from the repository root.
import { createServer } from "../../src/server.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

async function main(): Promise<void> {
  const server = createServer({ allowedRoots: [process.cwd()] });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "probe", version: "0" });
  await client.connect(clientTransport);

  const listResult = await client.listTools();

  const invalidResult = await client.callTool({
    name: "analyze_repository",
    arguments: {},
  });
  const invalidText = invalidResult.content
    .map((c) => (c as { text?: string }).text ?? "")
    .join("\n");
  const invalidParsed = JSON.parse(invalidText) as {
    error?: { code?: string; message?: string };
  };

  const unknownResult = await client.callTool({
    name: "does_not_exist",
    arguments: {},
  });
  const unknownText = unknownResult.content
    .map((c) => (c as { text?: string }).text ?? "")
    .join("\n");
  const unknownParsed = JSON.parse(unknownText) as {
    error?: { message?: string };
  };

  process.stdout.write(
    JSON.stringify({
      tools: listResult.tools.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
      })),
      invalid: {
        code: invalidParsed.error?.code,
        message: invalidParsed.error?.message,
      },
      unknown: { message: unknownParsed.error?.message },
    }),
  );
}

main().catch((error) => {
  process.stderr.write(String(error));
  process.exit(1);
});
