import { readFileSync } from "fs";
import path from "path";
import {
  TOOL_PATH_ARGS,
  findDeniedPathArg,
} from "../../src/utils/tool-path-args.js";

const root = path.resolve("/srv/allowed");
const inside = path.join(root, "project");
const outside = path.resolve("/etc");

describe("findDeniedPathArg", () => {
  // The tools that had no path check, or checked a field their schema doesn't have
  // (setup_structure checked `basePath`; its field is `path`).
  const previouslyUnchecked: Array<[string, string]> = [
    ["setup_structure", "path"],
    ["generate_config", "outputPath"],
    ["setup_playwright_tests", "repositoryPath"],
    ["deploy_site", "projectPath"],
    ["deploy_pages", "repository"],
    ["verify_deployment", "repository"],
    ["update_existing_documentation", "docsPath"],
    ["validate_content", "contentPath"],
    ["detect_documentation_gaps", "repositoryPath"],
    ["test_local_deployment", "repositoryPath"],
    ["evaluate_readme_health", "readme_path"],
    ["readme_best_practices", "output_directory"],
    ["generate_readme_template", "outputPath"],
    ["validate_readme_checklist", "readmePath"],
    ["analyze_readme", "project_path"],
    ["optimize_readme", "output_path"],
  ];

  it.each(previouslyUnchecked)(
    "denies %s.%s outside the allowed roots",
    (tool, arg) => {
      expect(findDeniedPathArg(tool, { [arg]: outside }, [root])).toBe(outside);
    },
  );

  it.each(previouslyUnchecked)("allows %s.%s inside them", (tool, arg) => {
    expect(findDeniedPathArg(tool, { [arg]: inside }, [root])).toBeNull();
  });

  it("checks every path argument, not only the first", () => {
    expect(
      findDeniedPathArg(
        "detect_documentation_gaps",
        { repositoryPath: inside, documentationPath: outside },
        [root],
      ),
    ).toBe(outside);
  });

  it("denies a path that climbs out of a root", () => {
    const climbing = path.join(root, "..", "elsewhere");
    expect(
      findDeniedPathArg("generate_config", { outputPath: climbing }, [root]),
    ).toBe(climbing);
  });

  it("skips a repository URL, as the deploy tools treat it as one", () => {
    expect(
      findDeniedPathArg(
        "deploy_pages",
        { repository: "https://github.com/owner/repo" },
        [root],
      ),
    ).toBeNull();
  });

  it("still checks a URL-shaped value in a field that is always a path", () => {
    const value = "http-docs";
    expect(
      findDeniedPathArg("generate_config", { outputPath: value }, [outside]),
    ).toBe(value);
  });

  it("leaves absent, empty and non-string arguments to the tool", () => {
    expect(findDeniedPathArg("generate_config", {}, [root])).toBeNull();
    expect(
      findDeniedPathArg("generate_config", { outputPath: "" }, [root]),
    ).toBeNull();
    expect(
      findDeniedPathArg("generate_config", { outputPath: 42 }, [root]),
    ).toBeNull();
    expect(findDeniedPathArg("generate_config", undefined, [root])).toBeNull();
  });

  it("ignores tools without path arguments", () => {
    expect(
      findDeniedPathArg("recommend_ssg", { analysisId: outside }, [root]),
    ).toBeNull();
  });
});

describe("TOOL_PATH_ARGS", () => {
  // Tools whose schemas moved into registrations next to their tool code
  // (each tool file exports its schema and `pathArgs`); the remaining tools
  // still declare their schemas in `src/server.ts`'s `TOOLS` array.
  const registrationFiles: Record<string, string> = {
    analyze_readme: "src/tools/analyze-readme.ts",
    analyze_repository: "src/tools/analyze-repository.ts",
    check_documentation_links: "src/tools/check-documentation-links.ts",
    cleanup_agent_artifacts: "src/tools/cleanup-agent-artifacts.ts",
    deploy_site: "src/tools/deploy-pages.ts",
    detect_documentation_gaps: "src/tools/detect-gaps.ts",
    evaluate_readme_health: "src/tools/evaluate-readme-health.ts",
    generate_config: "src/tools/generate-config.ts",
    generate_contextual_content: "src/tools/generate-contextual-content.ts",
    generate_readme_template: "src/tools/generate-readme-template.ts",
    manage_sitemap: "src/tools/manage-sitemap.ts",
    optimize_readme: "src/tools/optimize-readme.ts",
    populate_diataxis_content: "src/tools/populate-content.ts",
    readme_best_practices: "src/tools/readme-best-practices.ts",
    setup_playwright_tests: "src/tools/setup-playwright-tests.ts",
    setup_structure: "src/tools/setup-structure.ts",
    sync_code_to_docs: "src/tools/sync-code-to-docs.ts",
    test_local_deployment: "src/tools/test-local-deployment.ts",
    track_documentation_freshness:
      "src/tools/track-documentation-freshness.ts",
    update_existing_documentation:
      "src/tools/update-existing-documentation.ts",
    validate_content: "src/tools/validate-content.ts",
    validate_diataxis_content: "src/tools/validate-content.ts",
    validate_documentation_freshness:
      "src/tools/validate-documentation-freshness.ts",
    validate_readme_checklist: "src/tools/validate-readme-checklist.ts",
    verify_deployment: "src/tools/verify-deployment.ts",
  };
  const serverSource = readFileSync(path.resolve("src/server.ts"), "utf8");

  it.each(Object.entries(TOOL_PATH_ARGS))(
    "%s and its path arguments exist in the tool list",
    (tool, args) => {
      const registrationFile = registrationFiles[tool];
      if (registrationFile) {
        // The registration lives next to its tool; its schema declares each
        // checked field and its `pathArgs` lists it.
        const source = readFileSync(path.resolve(registrationFile), "utf8");
        const start = source.indexOf(`name: "${tool}"`);
        expect(start).toBeGreaterThan(-1);
        for (const arg of args) {
          expect(source).toMatch(new RegExp(`\\b${arg}: z\\b`));
        }
        const pathArgsStart = source.indexOf("pathArgs", start);
        expect(pathArgsStart).toBeGreaterThan(-1);
        const pathArgsBlock = source.slice(pathArgsStart);
        for (const arg of args) {
          expect(pathArgsBlock).toMatch(new RegExp(`"${arg}"`));
        }
      } else {
        const start = serverSource.indexOf(`name: "${tool}"`);
        expect(start).toBeGreaterThan(-1);
        const next = serverSource.indexOf('name: "', start + 1);
        const block = serverSource.slice(start, next === -1 ? undefined : next);
        for (const arg of args) {
          expect(block).toMatch(new RegExp(`\\b${arg}: z\\b`));
        }
      }
    },
  );
});
