// Import the server module and do nothing else. If the module had side
// effects on import (connecting a transport, reading stdin, or printing), this
// process would hang or write output. Run under `node --import tsx`.
import "../../src/server.js";
