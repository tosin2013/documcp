import { promises as fs, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { z } from "zod";
import { formatMCPResponse, wrapToolResult } from "../../types/api.js";
import { deployPages } from "../deploy-pages.js";
import { aggregateCommunityInsights } from "../../memory/community-insights.js";
import type { ToolRegistration } from "../registry.js";

// Get version from package.json
const packageJson = JSON.parse(
  readFileSync(
    join(
      dirname(fileURLToPath(import.meta.url)),
      "..",
      "..",
      "..",
      "package.json",
    ),
    "utf-8",
  ),
);

/**
 * The three tools that used to be handled inline by the server's `switch`:
 * `deploy_pages` (the deprecated alias of `deploy_site`), `read_directory` and
 * `get_community_insights`.
 */

export const deployPagesRegistration: ToolRegistration<any> = {
  name: "deploy_pages",
  description:
    "[DEPRECATED — use deploy_site instead] Set up GitHub Pages deployment workflow. This alias will be removed in v1.1.0.",
  inputSchema: z.object({
    repository: z.string().describe("Repository path or URL"),
    ssg: z.enum(["jekyll", "hugo", "docusaurus", "mkdocs", "eleventy"]),
    branch: z.string().optional().default("gh-pages"),
    customDomain: z.string().optional(),
    projectPath: z
      .string()
      .optional()
      .describe("Local path to the project for tracking"),
    projectName: z.string().optional().describe("Project name for tracking"),
    analysisId: z
      .string()
      .optional()
      .describe("ID from repository analysis for linking"),
    userId: z
      .string()
      .optional()
      .default("default")
      .describe("User ID for preference tracking"),
  }),
  handler: async (args, extra) => {
    console.warn(
      "[DocuMCP] deploy_pages is deprecated — use deploy_site (target=github-pages). " +
        "deploy_pages will be removed in v1.1.0.",
    );
    const result = await deployPages(
      { ...(args as object), target: "github-pages" },
      extra,
    );
    return wrapToolResult(result, "deploy_pages");
  },
  pathArgs: ["repository", "projectPath"],
};

export const readDirectoryRegistration: ToolRegistration<any> = {
  name: "read_directory",
  description:
    "List files and directories within allowed roots. Use this to discover files without requiring full absolute paths from the user.",
  inputSchema: z.object({
    path: z
      .string()
      .describe("Path to directory (relative to root or absolute within root)"),
  }),
  handler: async (args) => {
    const { path: dirPath } = args as { path: string };

    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      const files = [];
      const directories = [];

      for (const entry of entries) {
        if (entry.isDirectory()) {
          directories.push(entry.name);
        } else if (entry.isFile()) {
          files.push(entry.name);
        }
      }

      return formatMCPResponse({
        success: true,
        data: {
          path: dirPath,
          files,
          directories,
          totalFiles: files.length,
          totalDirectories: directories.length,
        },
        metadata: {
          toolVersion: packageJson.version,
          executionTime: 0,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error: any) {
      return formatMCPResponse({
        success: false,
        error: {
          code: "READ_DIRECTORY_FAILED",
          message: `Failed to read directory: ${error.message}`,
          resolution: "Ensure the directory exists and is accessible.",
        },
        metadata: {
          toolVersion: packageJson.version,
          executionTime: 0,
          timestamp: new Date().toISOString(),
        },
      });
    }
  },
  pathArgs: ["path"],
};

export const getCommunityInsightsRegistration: ToolRegistration<any> = {
  name: "get_community_insights",
  description:
    "Aggregate cross-project signals from the Knowledge Graph and surface community-level insights: deployment success rates per SSG, common technology stacks, frequent drift sources, and project health distribution. All data is anonymized — no raw project paths are exposed.",
  inputSchema: z.object({}),
  handler: async () => {
    const insights = await aggregateCommunityInsights();
    return wrapToolResult(insights, "get_community_insights");
  },
  pathArgs: [],
};
