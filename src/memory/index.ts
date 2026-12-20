/**
 * Memory System for DocuMCP
 * Provides persistent memory and learning capabilities
 */

export { JSONLStorage, type MemoryEntry } from "./storage.js";
export {
  MemoryManager,
  type MemoryContext,
  type MemorySearchOptions,
} from "./manager.js";
export {
  EnhancedMemoryManager,
  type EnhancedRecommendation,
  type IntelligentAnalysis,
} from "./enhanced-manager.js";
export {
  IncrementalLearningSystem,
  type ProjectFeatures,
  type LearningPattern,
  type LearningInsight,
} from "./learning.js";
export {
  KnowledgeGraph,
  type GraphNode,
  type GraphEdge,
  type GraphPath,
  type RecommendationPath,
} from "./knowledge-graph.js";
export {
  ContextualMemoryRetrieval,
  type RetrievalContext,
  type ContextualMatch,
  type RetrievalResult,
} from "./contextual-retrieval.js";
export {
  MultiAgentMemorySharing,
  type AgentIdentity,
  type SharedMemory,
  type CollaborativeInsight,
} from "./multi-agent-sharing.js";
export {
  MemoryPruningSystem,
  type PruningPolicy,
  type OptimizationMetrics,
  type PruningResult,
} from "./pruning.js";
export {
  TemporalMemoryAnalysis,
  type TemporalPattern,
  type TemporalMetrics,
  type PredictionResult,
  type TemporalInsight,
} from "./temporal-analysis.js";
export {
  MemoryVisualizationSystem,
  type VisualizationConfig,
  type ChartData,
  type DashboardData,
  type NetworkVisualization,
} from "./visualization.js";
export {
  MemoryExportImportSystem,
  type ExportOptions,
  type ImportOptions,
  type ExportResult,
  type ImportResult,
  type MigrationPlan,
} from "./export-import.js";
export {
  initializeMemory,
  rememberAnalysis,
  rememberRecommendation,
  rememberDeployment,
  rememberConfiguration,
  recallProjectHistory,
  getProjectInsights,
  getSimilarProjects,
  cleanupOldMemories,
  exportMemories,
  importMemories,
  getMemoryStatistics,
  getMemoryManager,
  handleMemoryRecall,
  handleMemoryIntelligentAnalysis,
  handleMemoryEnhancedRecommendation,
} from "./integration.js";

