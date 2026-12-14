#!/usr/bin/env node
import { parseAllowedRoots, startServer } from "./server.js";

// Re-exported so code that imports `TOOLS` from the entry point keeps working
// (see `src/tools/generate-llm-context.ts`).
export { TOOLS } from "./server.js";

// Parse allowed roots from command line arguments and start the server.
const allowedRoots = parseAllowedRoots(process.argv);

startServer({ allowedRoots }).catch((error) => {
  console.error("Failed to start DocuMCP server:", error);
  process.exit(1);
});
