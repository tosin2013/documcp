import { readFileSync } from "fs";
import path from "path";
import { spawnSync } from "child_process";

const repoRoot = path.resolve(__dirname, "..");

interface ProbeTool {
  name: string;
  description: string;
  inputSchema: unknown;
}

interface ProbeReport {
  tools: ProbeTool[];
  invalid: { code?: string; message?: string };
  invalidUnvalidated: Record<string, { code?: string; message?: string }>;
  unknown: { message?: string };
}

interface TsxResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runTsx(script: string): TsxResult {
  const result = spawnSync(process.execPath, ["--import", "tsx", script], {
    cwd: repoRoot,
    encoding: "utf8",
    timeout: 240000,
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

  beforeAll(() => {
    importOnly = runTsx(path.join(repoRoot, "tests/helpers/server-import-only.ts"));

    const probe = runTsx(path.join(repoRoot, "tests/helpers/server-probe.ts"));
    if (probe.status !== 0) {
      throw new Error(
        `server probe failed (status ${probe.status}): ${probe.stderr}`,
      );
    }
    report = JSON.parse(probe.stdout) as ProbeReport;
  }, 300000);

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
});
