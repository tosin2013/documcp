// Probe the server over an in-memory transport and print a JSON report on
// stdout. Run under `node --import tsx` from the repository root.
import { createServer } from "../../src/server.js";
import { registrations } from "../../src/tools/registry.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";

interface ToolCallResult {
  isError: boolean;
  text: string;
  parsed?: any;
  firstParsed?: any;
}

async function callTool(
  client: Client,
  name: string,
  args: Record<string, unknown>,
): Promise<ToolCallResult> {
  const result = (await client.callTool({
    name,
    arguments: args,
  })) as any;
  const texts = (result.content ?? []).map(
    (c: { text?: string }) => c.text ?? "",
  );
  const text = texts.join("\n");
  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  let firstParsed: any;
  try {
    firstParsed = JSON.parse(texts[0]);
  } catch {
    firstParsed = undefined;
  }
  return { isError: result.isError === true, text, parsed, firstParsed };
}

function parseToolError(result: ToolCallResult): {
  code?: string;
  message?: string;
} {
  return {
    code: result.parsed?.error?.code,
    message: result.parsed?.error?.message,
  };
}

async function main(): Promise<void> {
  const server = createServer({ allowedRoots: [process.cwd()] });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: "probe", version: "0" });
  await client.connect(clientTransport);

  const listResult = await client.listTools();

  const invalidResult = await callTool(client, "analyze_repository", {});

  // The tools that did not validate their input before slice US2: a call with
  // a missing required argument must now be rejected before the tool runs.
  const unvalidatedTools = [
    "populate_diataxis_content",
    "update_existing_documentation",
    "validate_diataxis_content",
    "validate_content",
  ];
  const invalidUnvalidated: Record<
    string,
    { code?: string; message?: string }
  > = {};
  for (const name of unvalidatedTools) {
    invalidUnvalidated[name] = parseToolError(await callTool(client, name, {}));
  }

  const unknownResult = await callTool(client, "does_not_exist", {});

  // Every tool that declares path arguments refuses a path outside the roots,
  // before its handler runs.
  const denied: Record<string, { code?: string; message?: string }> = {};
  for (const registration of registrations) {
    if (registration.pathArgs.length === 0) continue;
    denied[registration.name] = parseToolError(
      await callTool(client, registration.name, {
        [registration.pathArgs[0]]: "/etc",
      }),
    );
  }

  // Memory tools: valid calls still answer with their old content.
  const memory: Record<string, ToolCallResult> = {};
  const memoryCalls: Array<[string, Record<string, unknown>]> = [
    ["memory_recall", { query: "nothing" }],
    ["memory_knowledge_graph", { query: {} }],
    ["memory_contextual_search", { query: "test", context: {} }],
    ["memory_agent_network", { action: "network_status" }],
    ["memory_pruning", {}],
    ["memory_temporal_analysis", {}],
    ["memory_visualization", {}],
    ["memory_migration", {}],
  ];
  for (const [name, args] of memoryCalls) {
    memory[name] = await callTool(client, name, args);
  }

  const invalidMemory = parseToolError(
    await callTool(client, "memory_recall", {}),
  );

  const readDirectory = await callTool(client, "read_directory", { path: "." });
  const communityInsights = await callTool(
    client,
    "get_community_insights",
    {},
  );

  process.stdout.write(
    JSON.stringify({
      tools: listResult.tools.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: t.inputSchema,
      })),
      invalid: parseToolError(invalidResult),
      invalidUnvalidated,
      unknown: { message: parseToolError(unknownResult).message },
      denied,
      memory,
      invalidMemory,
      readDirectory: {
        path: readDirectory.firstParsed?.path,
        totalFiles: readDirectory.firstParsed?.totalFiles,
        errorCode: readDirectory.parsed?.error?.code,
      },
      communityInsights: {
        generatedAt: communityInsights.firstParsed?.generatedAt,
        projectCount: communityInsights.firstParsed?.projectCount,
        errorCode: communityInsights.parsed?.error?.code,
      },
    }),
  );
}

main().catch((error) => {
  process.stderr.write(String(error));
  process.exit(1);
});
