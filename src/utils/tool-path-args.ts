import { registrations } from "../tools/registry.js";
import { findDeniedPathArgForNames } from "./path-arg-check.js";

export { findDeniedPathArgForNames };

/**
 * Every tool argument that names a filesystem path, by tool name, derived from
 * the tool registrations: each registration declares its own `pathArgs`, and
 * the server checks them against the allowed roots before it dispatches.
 */
export const TOOL_PATH_ARGS: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(
    registrations
      .filter((registration) => registration.pathArgs.length > 0)
      .map((registration) => [registration.name, registration.pathArgs]),
  );

/**
 * Returns the first path argument of `tool` that is outside `allowedRoots`, or
 * null when every path argument it was given is allowed. Kept for callers that
 * still look a tool up by name; the server uses the registration directly.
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
