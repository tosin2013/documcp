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
  // The published schemas live in src/index.ts. Each listed tool and argument must
  // exist there, so a renamed field can't silently drop out of the check again.
  const source = readFileSync(path.resolve("src/index.ts"), "utf8");

  it.each(Object.entries(TOOL_PATH_ARGS))(
    "%s and its path arguments exist in the tool list",
    (tool, args) => {
      const start = source.indexOf(`name: "${tool}"`);
      expect(start).toBeGreaterThan(-1);
      const next = source.indexOf('name: "', start + 1);
      const block = source.slice(start, next === -1 ? undefined : next);
      for (const arg of args) {
        expect(block).toMatch(new RegExp(`\\b${arg}: z\\b`));
      }
    },
  );
});
