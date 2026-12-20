import { isPathAllowed } from "./permission-checker.js";

// The deploy tools read a `repository` that starts with "http" as a URL and
// work in "." instead (deploy-pages.ts, verify-deployment.ts), so such a value
// names no path to check.
const URL_ARGS = new Set(["repository"]);

/**
 * Returns the first of `names` in `args` that is a path outside `allowedRoots`,
 * or null when every path argument it was given is allowed. Arguments that are
 * absent, empty or not strings are left to the tool's own validation.
 */
export function findDeniedPathArgForNames(
  names: readonly string[],
  args: unknown,
  allowedRoots: string[],
): string | null {
  if (
    !names ||
    names.length === 0 ||
    typeof args !== "object" ||
    args === null
  ) {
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
