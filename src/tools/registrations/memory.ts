import { z } from "zod";
import {
  initializeMemory,
  getProjectInsights,
  getSimilarProjects,
  getMemoryStatistics,
  exportMemories,
  cleanupOldMemories,
} from "../../memory/index.js";
import type { ToolRegistration } from "../registry.js";

/**
 * The 18 memory tools, as registrations: their published schemas (the ones
 * `src/memory/index.ts` used to describe as JSON and the server converted with a
 * reducer) and the handlers that used to be the server's `switch` cases.
 *
 * Schemas parse like today's tools do: nested objects keep every field (their
 * values are passed to the memory manager as they are) while still publishing
 * `additionalProperties: false` with no nested properties, as before. Defaults
 * are published with `.meta({ default })` rather than `.default()` so a call
 * that omits a field behaves exactly as it did before.
 */

export const memoryRecallRegistration: ToolRegistration<any> = {
  name: "memory_recall",
  description: "Recall memories about a project or topic",
  inputSchema: z.object({
    query: z.string().describe("Search query or project ID"),
    type: z
      .enum([
        "analysis",
        "recommendation",
        "deployment",
        "configuration",
        "interaction",
        "all",
      ])
      .describe("Type of memory to recall")
      .optional(),
    limit: z
      .number()
      .describe("Maximum number of memories to return")
      .optional()
      .meta({ default: 10 }),
  }),
  handler: async (args) => {
    await initializeMemory(); // Ensure memory is initialized
    const manager = (await import("../../memory/index.js")).getMemoryManager();
    if (!manager) throw new Error("Memory system not initialized");

    let results;
    if (args?.type === "all") {
      results = await manager.search(args?.query || "", {
        sortBy: "timestamp",
      });
    } else {
      results = await manager.search(args?.type || "analysis", {
        sortBy: "timestamp",
      });
    }

    if (args?.limit && typeof args.limit === "number") {
      results = results.slice(0, args.limit);
    }

    return {
      content: [
        {
          type: "text",
          text: `Found ${results.length} memories`,
        },
        {
          type: "text",
          text: JSON.stringify(results, null, 2),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryIntelligentAnalysisRegistration: ToolRegistration<any> = {
  name: "memory_intelligent_analysis",
  description:
    "Get intelligent analysis with patterns, predictions, and recommendations",
  inputSchema: z.object({
    projectPath: z.string().describe("Path to the project for analysis"),
    baseAnalysis: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .describe("Base analysis data to enhance"),
  }),
  handler: async (args) => {
    const projectPath = args?.projectPath as string;
    const baseAnalysis = args?.baseAnalysis as any;

    // Get insights and similar projects
    const insights = await getProjectInsights(projectPath);
    const similar = await getSimilarProjects(baseAnalysis, 5);

    // Build intelligent analysis
    const intelligentAnalysis = {
      projectPath,
      contextualInsights: {
        insights: insights,
        similarProjects: similar.map((p: any) => ({
          name: p.projectPath,
          similarity: p.similarity,
          technologies: p.technologies,
          hasTests: p.hasTests,
          hasDocs: p.hasDocs,
        })),
        documentationHealth: {
          hasDocumentation: baseAnalysis?.documentation?.hasDocs || false,
          coverage: baseAnalysis?.documentation?.coverage || "unknown",
          recommendedImprovement: baseAnalysis?.documentation?.hasDocs
            ? "Add missing documentation categories"
            : "Create initial documentation structure",
        },
      },
      patterns: {
        technologyStack:
          baseAnalysis?.technologies?.primaryLanguage || "unknown",
        projectSize: baseAnalysis?.structure?.size || "unknown",
        testingMaturity: baseAnalysis?.structure?.hasTests
          ? "has tests"
          : "no tests",
        cicdMaturity: baseAnalysis?.structure?.hasCI ? "has CI/CD" : "no CI/CD",
      },
      predictions: {
        recommendedSSG:
          similar.length > 0
            ? `Based on ${similar.length} similar projects`
            : "Insufficient data",
        estimatedEffort:
          baseAnalysis?.structure?.size === "large"
            ? "high"
            : baseAnalysis?.structure?.size === "medium"
              ? "medium"
              : "low",
      },
      recommendations: [
        ...(baseAnalysis?.documentation?.hasDocs
          ? []
          : ["Create documentation structure using Diataxis framework"]),
        ...(baseAnalysis?.structure?.hasTests
          ? []
          : ["Add test coverage to improve reliability"]),
        ...(baseAnalysis?.structure?.hasCI
          ? []
          : ["Set up CI/CD pipeline for automated deployment"]),
      ],
    };

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(intelligentAnalysis, null, 2),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryEnhancedRecommendationRegistration: ToolRegistration<any> = {
  name: "memory_enhanced_recommendation",
  description:
    "Get enhanced recommendations using learning and knowledge graph",
  inputSchema: z.object({
    projectPath: z.string().describe("Path to the project"),
    baseRecommendation: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .describe("Base recommendation to enhance"),
    projectFeatures: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false }),
  }),
  handler: async (args) => {
    const projectPath = args?.projectPath as string;
    const baseRecommendation = args?.baseRecommendation as any;
    const projectFeatures = args?.projectFeatures as any;

    // Get historical deployment data and similar projects
    await getProjectInsights(projectPath);
    const similar = await getSimilarProjects(projectFeatures, 10);

    // Calculate success rates from similar projects
    const successfulDeployments = similar.filter(
      (p: any) => p.deploymentSuccess === true,
    );
    const ssgUsage: Record<string, number> = {};
    similar.forEach((p: any) => {
      if (p.recommendedSSG) {
        ssgUsage[p.recommendedSSG] = (ssgUsage[p.recommendedSSG] || 0) + 1;
      }
    });

    const enhancedRecommendation = {
      baseRecommendation: baseRecommendation?.ssg || "unknown",
      confidence: baseRecommendation?.confidence || 0,
      historicalContext: {
        similarProjectsAnalyzed: similar.length,
        successfulDeployments: successfulDeployments.length,
        successRate:
          similar.length > 0
            ? ((successfulDeployments.length / similar.length) * 100).toFixed(
                1,
              ) + "%"
            : "N/A",
      },
      popularChoices: Object.entries(ssgUsage)
        .sort(([, a], [, b]) => (b as number) - (a as number))
        .slice(0, 3)
        .map(([ssg, count]) => ({
          ssg,
          usage: count,
          percentage:
            similar.length > 0
              ? (((count as number) / similar.length) * 100).toFixed(1) + "%"
              : "N/A",
        })),
      enhancedRecommendations: [
        {
          ssg: baseRecommendation?.ssg || "Jekyll",
          reason: "Base recommendation from analysis",
          confidence: baseRecommendation?.confidence || 0.7,
        },
        ...Object.entries(ssgUsage)
          .filter(([ssg]) => ssg !== baseRecommendation?.ssg)
          .slice(0, 2)
          .map(([ssg, count]) => ({
            ssg,
            reason: `Used by ${count} similar project(s)`,
            confidence: similar.length > 0 ? count / similar.length : 0.5,
          })),
      ],
      considerations: [
        ...(projectFeatures.hasTests
          ? ["Project has tests - consider SSG with good test integration"]
          : []),
        ...(projectFeatures.hasCI
          ? ["Project has CI/CD - ensure SSG supports automated builds"]
          : []),
        ...(projectFeatures.complexity === "complex"
          ? ["Complex project - consider robust SSG with plugin ecosystem"]
          : []),
        ...(projectFeatures.isOpenSource
          ? ["Open source project - community support is important"]
          : []),
      ],
    };

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(enhancedRecommendation, null, 2),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryLearningStatsRegistration: ToolRegistration<any> = {
  name: "memory_learning_stats",
  description: "Get comprehensive learning and knowledge graph statistics",
  inputSchema: z.object({
    includeDetails: z
      .boolean()
      .describe("Include detailed statistics")
      .optional()
      .meta({ default: true }),
  }),
  handler: async (_args) => {
    const stats = await getMemoryStatistics();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "active",
              learningStats: stats,
              message: "Learning stats from current memory system",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryKnowledgeGraphRegistration: ToolRegistration<any> = {
  name: "memory_knowledge_graph",
  description: "Query the knowledge graph for relationships and paths",
  inputSchema: z.object({
    query: z.object({}).passthrough().meta({ additionalProperties: false }),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Knowledge graph feature is being developed",
              query: args?.query,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryContextualSearchRegistration: ToolRegistration<any> = {
  name: "memory_contextual_search",
  description: "Perform contextual memory retrieval with intelligent ranking",
  inputSchema: z.object({
    query: z.string().describe("Search query"),
    context: z.object({}).passthrough().meta({ additionalProperties: false }),
    options: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Contextual search feature is being developed",
              query: args?.query,
              context: args?.context,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryAgentNetworkRegistration: ToolRegistration<any> = {
  name: "memory_agent_network",
  description: "Manage multi-agent memory sharing and collaboration",
  inputSchema: z.object({
    action: z
      .enum([
        "register_agent",
        "share_memory",
        "sync_request",
        "get_insights",
        "network_status",
      ])
      .describe("Action to perform"),
    agentInfo: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
    memoryId: z
      .string()
      .describe("Memory ID for sharing operations")
      .optional(),
    targetAgent: z
      .string()
      .describe("Target agent for sync operations")
      .optional(),
    options: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Agent network feature is being developed",
              action: args?.action,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryInsightsRegistration: ToolRegistration<any> = {
  name: "memory_insights",
  description: "Get insights and patterns from memory",
  inputSchema: z.object({
    projectId: z.string().describe("Project ID to analyze").optional(),
    timeRange: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .describe("Time range for analysis")
      .optional(),
  }),
  handler: async (args) => {
    const insights = await getMemoryStatistics();
    if (args?.projectId && typeof args.projectId === "string") {
      const projectInsights = await getProjectInsights(args.projectId);
      (insights as any).projectSpecific = projectInsights;
    }

    return {
      content: [
        {
          type: "text",
          text: "Memory system insights and patterns",
        },
        {
          type: "text",
          text: JSON.stringify(insights, null, 2),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memorySimilarRegistration: ToolRegistration<any> = {
  name: "memory_similar",
  description: "Find similar projects from memory",
  inputSchema: z.object({
    analysisId: z.string().describe("Analysis ID to find similar projects for"),
    limit: z
      .number()
      .describe("Maximum number of similar projects")
      .optional()
      .meta({ default: 5 }),
  }),
  handler: async (args) => {
    await initializeMemory();
    const manager = (await import("../../memory/index.js")).getMemoryManager();
    if (!manager) throw new Error("Memory system not initialized");

    if (!args?.analysisId || typeof args.analysisId !== "string") {
      throw new Error("analysisId is required");
    }

    const analysis = await manager.recall(args.analysisId);
    if (!analysis) {
      throw new Error(`Analysis ${args.analysisId} not found in memory`);
    }

    const limitValue = typeof args?.limit === "number" ? args.limit : 5;
    const similar = await getSimilarProjects(analysis.data, limitValue);

    return {
      content: [
        {
          type: "text",
          text: `Found ${similar.length} similar projects`,
        },
        {
          type: "text",
          text: JSON.stringify(similar, null, 2),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryExportRegistration: ToolRegistration<any> = {
  name: "memory_export",
  description: "Export memories to JSON or CSV",
  inputSchema: z.object({
    format: z
      .enum(["json", "csv"])
      .describe("Export format")
      .optional()
      .meta({ default: "json" }),
    filter: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .describe("Filter memories to export")
      .optional(),
  }),
  handler: async (args) => {
    const format =
      args?.format === "json" || args?.format === "csv" ? args.format : "json";
    const exported = await exportMemories(format);

    return {
      content: [
        {
          type: "text",
          text: `Exported memories in ${format} format`,
        },
        {
          type: "text",
          text: exported,
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryCleanupRegistration: ToolRegistration<any> = {
  name: "memory_cleanup",
  description: "Clean up old memories",
  inputSchema: z.object({
    daysToKeep: z
      .number()
      .describe("Number of days of memories to keep")
      .optional()
      .meta({ default: 30 }),
    dryRun: z
      .boolean()
      .describe("Preview what would be deleted without actually deleting")
      .optional()
      .meta({ default: false }),
  }),
  handler: async (args) => {
    const daysToKeep =
      typeof args?.daysToKeep === "number" ? args.daysToKeep : 30;

    if (args?.dryRun) {
      const stats = await getMemoryStatistics();
      const cutoff = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      const oldCount = Object.entries((stats as any).statistics?.byMonth || {})
        .filter(([month]) => new Date(month + "-01") < cutoff)
        .reduce((sum, [_, count]) => sum + (count as number), 0);

      return {
        content: [
          {
            type: "text",
            text: `Dry run: Would delete approximately ${oldCount} memories older than ${daysToKeep} days`,
          },
        ],
      };
    } else {
      const deleted = await cleanupOldMemories(daysToKeep);
      return {
        content: [
          {
            type: "text",
            text: `Cleaned up ${deleted} old memories`,
          },
        ],
      };
    }
  },
  pathArgs: [],
};

export const memoryPruningRegistration: ToolRegistration<any> = {
  name: "memory_pruning",
  description: "Intelligent memory pruning and optimization",
  inputSchema: z.object({
    policy: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
    dryRun: z
      .boolean()
      .describe("Preview pruning without executing")
      .optional()
      .meta({ default: false }),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Memory pruning feature is being developed",
              dryRun: args?.dryRun,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryTemporalAnalysisRegistration: ToolRegistration<any> = {
  name: "memory_temporal_analysis",
  description: "Analyze temporal patterns and trends in memory data",
  inputSchema: z.object({
    query: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
    analysisType: z
      .enum(["patterns", "metrics", "predictions", "insights"])
      .optional()
      .meta({ default: "patterns" }),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Temporal analysis feature is being developed",
              query: args?.query,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryVisualizationRegistration: ToolRegistration<any> = {
  name: "memory_visualization",
  description: "Generate visual representations of memory data",
  inputSchema: z.object({
    visualizationType: z
      .enum([
        "dashboard",
        "timeline",
        "network",
        "heatmap",
        "distribution",
        "trends",
        "custom",
      ])
      .optional()
      .meta({ default: "dashboard" }),
    options: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
    customVisualization: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Memory visualization feature is being developed",
              visualizationType: args?.visualizationType,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryExportAdvancedRegistration: ToolRegistration<any> = {
  name: "memory_export_advanced",
  description: "Advanced memory export with multiple formats and options",
  inputSchema: z.object({
    outputPath: z.string().describe("Output file path"),
    options: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (_args) => {
    await initializeMemory();
    const manager = (await import("../../memory/index.js")).getMemoryManager();
    if (!manager) throw new Error("Memory system not initialized");

    const result = await manager.export("json");
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "success",
              exported: result.length,
              data: result,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryImportAdvancedRegistration: ToolRegistration<any> = {
  name: "memory_import_advanced",
  description: "Advanced memory import with validation and conflict resolution",
  inputSchema: z.object({
    inputPath: z.string().describe("Input file path"),
    options: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (args) => {
    await initializeMemory();
    const manager = (await import("../../memory/index.js")).getMemoryManager();
    if (!manager) throw new Error("Memory system not initialized");

    if (!args?.inputPath || typeof args.inputPath !== "string") {
      throw new Error("inputPath is required");
    }

    const fs = await import("fs/promises");
    const data = await fs.readFile(args.inputPath, "utf-8");
    const result = await manager.import(data, "json");
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "success",
              imported: result,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryMigrationRegistration: ToolRegistration<any> = {
  name: "memory_migration",
  description:
    "Create and execute migration plans between different memory systems",
  inputSchema: z.object({
    action: z
      .enum(["create_plan", "execute_migration", "validate_compatibility"])
      .optional()
      .meta({ default: "create_plan" }),
    sourcePath: z.string().describe("Source data path").optional(),
    migrationPlan: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
    sourceSchema: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .describe("Source system schema")
      .optional(),
    targetSchema: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .describe("Target system schema")
      .optional(),
    options: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (args) => {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "development",
              message: "Migration functionality not yet implemented",
              action: args?.action,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};

export const memoryOptimizationMetricsRegistration: ToolRegistration<any> = {
  name: "memory_optimization_metrics",
  description: "Get comprehensive optimization metrics and recommendations",
  inputSchema: z.object({
    includeRecommendations: z.boolean().optional().meta({ default: true }),
    timeRange: z
      .object({})
      .passthrough()
      .meta({ additionalProperties: false })
      .optional(),
  }),
  handler: async (_args) => {
    const stats = await getMemoryStatistics();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              status: "active",
              optimizationMetrics: stats,
              message: "Optimization metrics from current memory system",
            },
            null,
            2,
          ),
        },
      ],
    };
  },
  pathArgs: [],
};
