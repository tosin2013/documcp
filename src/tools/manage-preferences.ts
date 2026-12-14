/**
 * Manage User Preferences Tool
 * Phase 2.2: User Preference Management
 *
 * MCP tool for viewing and updating user preferences
 */

import { z } from "zod";
import {
  MCPToolResponse,
  formatMCPResponse,
  wrapToolResult,
} from "../types/api.js";
import { getUserPreferenceManager } from "../memory/user-preferences.js";
import type { ToolRegistration } from "./registry.js";

const inputSchema = z.object({
  action: z
    .enum(["get", "update", "reset", "export", "import", "recommendations"])
    .describe("Action to perform on preferences"),
  userId: z
    .string()
    .optional()
    .default("default")
    .describe("User ID for multi-user setups"),
  preferences: z
    .object({
      preferredSSGs: z
        .array(z.string())
        .optional()
        .describe("List of preferred static site generators"),
      documentationStyle: z
        .enum(["minimal", "comprehensive", "tutorial-heavy"])
        .optional()
        .describe("Preferred documentation style"),
      expertiseLevel: z
        .enum(["beginner", "intermediate", "advanced"])
        .optional()
        .describe("User's technical expertise level"),
      preferredTechnologies: z
        .array(z.string())
        .optional()
        .describe("Preferred technologies and frameworks"),
      preferredDiataxisCategories: z
        .array(z.enum(["tutorials", "how-to", "reference", "explanation"]))
        .optional()
        .describe("Preferred Diataxis documentation categories"),
      autoApplyPreferences: z
        .boolean()
        .optional()
        .describe("Automatically apply preferences to recommendations"),
    })
    .optional()
    .describe("Preference updates (for update action)"),
  json: z.string().optional().describe("JSON string for import action"),
});

export const managePreferencesInputSchema = inputSchema;
export type ManagePreferencesInput = z.infer<typeof managePreferencesInputSchema>;

export async function managePreferences(
  args: unknown,
): Promise<{ content: any[] }> {
  const startTime = Date.now();

  try {
    const { action, userId, preferences, json } = inputSchema.parse(args);

    const manager = await getUserPreferenceManager(userId);

    let result: any;
    let actionDescription: string;

    switch (action) {
      case "get":
        result = await manager.getPreferences();
        actionDescription = "Retrieved user preferences";
        break;

      case "update":
        if (!preferences) {
          throw new Error("Preferences object required for update action");
        }
        result = await manager.updatePreferences(preferences);
        actionDescription = "Updated user preferences";
        break;

      case "reset":
        result = await manager.resetPreferences();
        actionDescription = "Reset preferences to defaults";
        break;

      case "export": {
        const exportedJson = await manager.exportPreferences();
        result = { exported: exportedJson };
        actionDescription = "Exported preferences as JSON";
        break;
      }

      case "import": {
        if (!json) {
          throw new Error("JSON string required for import action");
        }
        result = await manager.importPreferences(json);
        actionDescription = "Imported preferences from JSON";
        break;
      }

      case "recommendations": {
        const recommendations = await manager.getSSGRecommendations();
        result = {
          recommendations,
          summary: `Found ${recommendations.length} SSG recommendation(s) based on usage history`,
        };
        actionDescription = "Retrieved SSG recommendations";
        break;
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    const response: MCPToolResponse<any> = {
      success: true,
      data: result,
      metadata: {
        toolVersion: "1.0.0",
        executionTime: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      },
      recommendations: [
        {
          type: "info",
          title: actionDescription,
          description: `User preferences ${action} completed successfully for user: ${userId}`,
        },
      ],
    };

    // Add context-specific next steps
    if (action === "get" || action === "recommendations") {
      response.nextSteps = [
        {
          action: "Update Preferences",
          toolRequired: "manage_preferences",
          description: "Modify your preferences using the update action",
          priority: "medium",
        },
      ];
    } else if (action === "update" || action === "import") {
      response.nextSteps = [
        {
          action: "Test Recommendations",
          toolRequired: "recommend_ssg",
          description: "See how your preferences affect SSG recommendations",
          priority: "high",
        },
      ];
    }

    return formatMCPResponse(response);
  } catch (error) {
    const errorResponse: MCPToolResponse = {
      success: false,
      error: {
        code: "PREFERENCE_MANAGEMENT_FAILED",
        message: `Failed to manage preferences: ${error}`,
        resolution:
          "Check that action and parameters are valid, and user ID exists",
      },
      metadata: {
        toolVersion: "1.0.0",
        executionTime: Date.now() - startTime,
        timestamp: new Date().toISOString(),
      },
    };
    return formatMCPResponse(errorResponse);
  }
}

export const managePreferencesRegistration: ToolRegistration<ManagePreferencesInput> =
  {
    name: "manage_preferences",
    description:
      "Manage user preferences for documentation generation and SSG recommendations",
    inputSchema: managePreferencesInputSchema,
    handler: async (args) => {
      const result = await managePreferences(args);
      return wrapToolResult(result, "manage_preferences");
    },
    pathArgs: [],
  };
