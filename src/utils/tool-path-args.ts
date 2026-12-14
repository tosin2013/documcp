import { isPathAllowed } from "./permission-checker.js";

/**
 * Every tool argument that names a filesystem path, by tool name.
 *
 * The request handler checks these against the allowed roots before it
 * dispatches, so a tool can't skip the check by accident. When a tool gains a
 * path argument, add it here.
 */
export const TOOL_PATH_ARGS: Readonly<Record<string, readonly string[]>> = {
  analyze_readme: ["project_path"],
  analyze_repository: ["path"],
  check_documentation_links: ["documentation_path"],
  cleanup_agent_artifacts: ["path"],
  deploy_pages: ["repository", "projectPath"],
  deploy_site: ["repository", "projectPath"],
  detect_documentation_gaps: ["repositoryPath", "documentationPath"],
  evaluate_readme_health: ["readme_path", "repository_path"],
  generate_config: ["outputPath"],
  generate_contextual_content: ["filePath"],
  generate_readme_template: ["outputPath"],
  optimize_readme: ["readme_path", "output_path"],
  populate_diataxis_content: ["docsPath"],
  read_directory: ["path"],
  readme_best_practices: ["readme_path", "output_directory"],
  setup_playwright_tests: ["repositoryPath"],
  setup_structure: ["path"],
  sync_code_to_docs: ["projectPath", "docsPath"],
  test_local_deployment: ["repositoryPath"],
  track_documentation_freshness: ["docsPath", "projectPath"],
  update_existing_documentation: ["docsPath"],
  validate_content: ["contentPath"],
  validate_diataxis_content: ["contentPath"],
  validate_documentation_freshness: ["docsPath", "projectPath"],
  validate_readme_checklist: ["readmePath", "projectPath"],
  verify_deployment: ["repository"],
};

// The deploy tools read a `repository` that starts with "http" as a URL and
// work in "." instead (deploy-pages.ts, verify-deployment.ts), so such a value
// names no path to check.
const URL_ARGS = new Set(["repository"]);

/**
 * Returns the first path argument of `tool` that is outside `allowedRoots`, or
 * null when every path argument it was given is allowed. Arguments that are
 * absent, empty or not strings are left to the tool's own validation.
 */
export function findDeniedPathArg(
  tool: string,
  args: unknown,
  allowedRoots: string[],
): string | null {
  const names = TOOL_PATH_ARGS[tool];
  if (!names) {
    return null;
  }
  return findDeniedPathArgForNames(names, args, allowedRoots);
}

/**
 * Same check as {@link findDeniedPathArg}, but against an explicit list of
 * path-argument names instead of the `TOOL_PATH_ARGS` table. Used by the
 * registry, whose registrations declare their own `pathArgs`.
 */
export function findDeniedPathArgForNames(
  names: readonly string[],
  args: unknown,
  allowedRoots: string[],
): string | null {
  if (!names || names.length === 0 || typeof args !== "object" || args === null) {
    return null;
  }
  const values = args as Record<string, unknown>;
  for (const name of names) {
    const value = values[name];
    if (typeof value !== "string" || value === "") {
      continue;
    }
    if (URL_ARGS.has(name) && value.startsWith("http")) {
      continue;
    }
    if (!isPathAllowed(value, allowedRoots)) {
      return value;
    }
  }
  return null;
}
