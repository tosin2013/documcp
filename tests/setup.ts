// Test environment setup for ESM compatibility
import os from "os";
import path from "path";

// Mock import.meta for test environment
Object.defineProperty(globalThis, "import", {
  value: {
    meta: {
      url: "file:///test/mock.js",
    },
  },
  configurable: true,
});

// Increase timeout for integration tests
jest.setTimeout(30000);

// Point memory storage at a per-run temp folder so tests never write
// `.documcp/` into the project root. Tests that need their own storage dir
// set DOCUMCP_STORAGE_DIR themselves (and restore it in teardown).
if (!process.env.DOCUMCP_STORAGE_DIR) {
  process.env.DOCUMCP_STORAGE_DIR = path.join(
    os.tmpdir(),
    `documcp-test-storage-${Date.now()}-${Math.random()
      .toString(36)
      .substr(2, 9)}`,
  );
}
