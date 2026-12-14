import { z } from "zod";

/**
 * A tool registration: the single place a tool's name, description, input
 * schema, handler and path arguments are declared. The server builds
 * `tools/list` and dispatch from these registrations.
 */
export interface ToolRegistration<TInput = unknown> {
  name: string;
  description: string;
  inputSchema: z.ZodType;
  handler: (args: TInput, extra?: unknown) => unknown | Promise<unknown>;
  pathArgs: readonly string[];
}

/**
 * Identity helper that keeps a handler's argument type tied to its schema:
 * `defineTool({ inputSchema, handler })` types `handler`'s `args` parameter as
 * `z.infer<typeof inputSchema>`.
 */
export function defineTool<S extends z.ZodType>(
  def: {
    name: string;
    description: string;
    inputSchema: S;
    handler: (args: z.infer<S>, extra?: unknown) => unknown | Promise<unknown>;
    pathArgs?: readonly string[];
  },
): ToolRegistration<z.infer<S>> {
  return def as unknown as ToolRegistration<z.infer<S>>;
}

import { analyzeRepositoryRegistration } from "./analyze-repository.js";
import { recommendSSGRegistration } from "./recommend-ssg.js";
import { generateConfigRegistration } from "./generate-config.js";
import { setupStructureRegistration } from "./setup-structure.js";
import { setupPlaywrightTestsRegistration } from "./setup-playwright-tests.js";
import { deploySiteRegistration } from "./deploy-pages.js";
import { verifyDeploymentRegistration } from "./verify-deployment.js";
import { detectDocumentationGapsRegistration } from "./detect-gaps.js";
import { testLocalDeploymentRegistration } from "./test-local-deployment.js";
import { readmeBestPracticesRegistration } from "./readme-best-practices.js";
import { checkDocumentationLinksRegistration } from "./check-documentation-links.js";
import { validateReadmeChecklistRegistration } from "./validate-readme-checklist.js";
import { analyzeReadmeRegistration } from "./analyze-readme.js";
import { managePreferencesRegistration } from "./manage-preferences.js";

/** Every registered tool, in today's `tools/list` order. */
export const registrations: ToolRegistration<any>[] = [
  analyzeRepositoryRegistration,
  recommendSSGRegistration,
  generateConfigRegistration,
  setupStructureRegistration,
  setupPlaywrightTestsRegistration,
  deploySiteRegistration,
  verifyDeploymentRegistration,
  detectDocumentationGapsRegistration,
  testLocalDeploymentRegistration,
  readmeBestPracticesRegistration,
  checkDocumentationLinksRegistration,
  validateReadmeChecklistRegistration,
  analyzeReadmeRegistration,
  managePreferencesRegistration,
];
