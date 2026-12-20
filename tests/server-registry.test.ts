import { readFileSync } from "fs";
import { mkdtemp, rm } from "fs/promises";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";

const repoRoot = path.resolve(__dirname, "..");

interface ProbeTool {
  name: string;
  description: string;
  inputSchema: unknown;
}

interface ToolCallReport {
  isError: boolean;
  text: string;
  parsed?: any;
}

interface ProbeReport {
  tools: ProbeTool[];
  invalid: { code?: string; message?: string };
  invalidUnvalidated: Record<string, { code?: string; message?: string }>;
  unknown: { message?: string };
  denied: Record<string, { code?: string; message?: string }>;
  memory: Record<string, ToolCallReport>;
  invalidMemory: { code?: string; message?: string };
  readDirectory: { path?: string; totalFiles?: number; errorCode?: string };
  communityInsights: {
    generatedAt?: string;
    projectCount?: number;
    errorCode?: string;
  };
}

interface TsxResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runTsx(script: string, env?: NodeJS.ProcessEnv): TsxResult {
  const result = spawnSync(process.execPath, ["--import", "tsx", script], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 240000,
    env: env ? { ...process.env, ...env } : process.env,
  });
  return {
    status: result.status,
    stdout: String(result.stdout ?? ""),
    stderr: String(result.stderr ?? ""),
  };
}

describe("server module (registry)", () => {
  let importOnly: TsxResult;
  let report: ProbeReport;
  let storageDir: string;

  beforeAll(async () => {
    storageDir = await mkdtemp(path.join(os.tmpdir(), "documcp-probe-"));

    importOnly = runTsx(
      path.join(repoRoot, "tests/helpers/server-import-only.ts"),
    );

    const probe = runTsx(path.join(repoRoot, "tests/helpers/server-probe.ts"), {
      DOCUMCP_STORAGE_DIR: storageDir,
    });
    if (probe.status !== 0) {
      throw new Error(
        `server probe failed (status ${probe.status}): ${probe.stderr}`,
      );
    }
    report = JSON.parse(probe.stdout) as ProbeReport;
  }, 300000);

  afterAll(async () => {
    await rm(storageDir, { recursive: true, force: true });
  });

  it("importing src/server.ts starts nothing", () => {
    expect(importOnly.status).toBe(0);
    expect(importOnly.stdout).toBe("");
    expect(importOnly.stderr).toBe("");
  });

  it("lists tools equal to the contract, compared by name", () => {
    const snapshot = JSON.parse(
      readFileSync(
        path.join(
          repoRoot,
          "specs/007-tool-registry/contracts/tool-schemas.json",
        ),
        "utf8",
      ),
    ) as ProbeTool[];

    const byName = new Map(report.tools.map((t) => [t.name, t]));
    expect(byName.size).toBe(snapshot.length);

    const sort = (v: unknown): unknown =>
      Array.isArray(v)
        ? v.map(sort)
        : v && typeof v === "object"
          ? Object.fromEntries(
              Object.keys(v as Record<string, unknown>)
                .sort()
                .map((k) => [k, sort((v as Record<string, unknown>)[k])]),
            )
          : v;

    for (const expected of snapshot) {
      const actual = byName.get(expected.name);
      expect(actual).toBeDefined();
      expect(JSON.stringify(sort(actual))).toBe(JSON.stringify(sort(expected)));
    }
  });

  it("returns TOOL_EXECUTION_ERROR for an invalid group A call", () => {
    expect(report.invalid.code).toBe("TOOL_EXECUTION_ERROR");
    expect(report.invalid.message).toBeDefined();
  });

  it.each([
    "populate_diataxis_content",
    "update_existing_documentation",
    "validate_diataxis_content",
    "validate_content",
  ])("validates %s before dispatch", (name) => {
    expect(report.invalidUnvalidated[name].code).toBe("TOOL_EXECUTION_ERROR");
    expect(report.invalidUnvalidated[name].message).toBeDefined();
  });

  it("returns the unknown-tool error for an unregistered name", () => {
    expect(report.unknown.message).toContain("Unknown tool");
  });

  it("refuses a path outside the allowed roots for every tool with pathArgs", () => {
    const denied = Object.entries(report.denied);
    expect(denied.length).toBeGreaterThan(0);
    for (const [tool, error] of denied) {
      expect(`${tool}: ${error.code}`).toBe(`${tool}: PERMISSION_DENIED`);
    }
  });

  it("validates memory tool arguments before dispatch", () => {
    expect(report.invalidMemory.code).toBe("TOOL_EXECUTION_ERROR");
    expect(report.invalidMemory.message).toBeDefined();
  });

  it("answers memory tools as before", () => {
    const memory = report.memory;
    expect(memory.memory_knowledge_graph.parsed.status).toBe("development");
    expect(memory.memory_contextual_search.parsed.message).toContain(
      "Contextual search",
    );
    expect(memory.memory_agent_network.parsed.message).toContain(
      "Agent network",
    );
    for (const name of [
      "memory_pruning",
      "memory_temporal_analysis",
      "memory_visualization",
      "memory_migration",
    ]) {
      expect(memory[name].parsed.status).toBe("development");
    }
    // Published defaults are not applied to the handler's arguments, as before.
    expect(memory.memory_visualization.parsed).not.toHaveProperty(
      "visualizationType",
    );
    expect(memory.memory_migration.parsed).not.toHaveProperty("action");
  });

  it("reads a directory inside the allowed roots", () => {
    expect(report.readDirectory.errorCode).toBeUndefined();
    expect(report.readDirectory.path).toBe(".");
    expect(typeof report.readDirectory.totalFiles).toBe("number");
  });

  it("aggregates community insights", () => {
    expect(report.communityInsights.errorCode).toBeUndefined();
    expect(typeof report.communityInsights.generatedAt).toBe("string");
    expect(typeof report.communityInsights.projectCount).toBe("number");
  });
});
