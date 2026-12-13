// Local MCP over stdio (Claude Desktop / Claude Code). Starts the HTTP server too,
// because the renderer and the delivery links need it. Logs go to stderr only.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import "./server.js";
import * as acct from "./accounts.js";
import { config } from "./config.js";
import { buildMcp } from "./mcp.js";

const user = acct.userByKey(process.env.KANG_API_KEY || config.adminKey);
if (!user) { console.error("KANG_API_KEY does not match any user"); process.exit(1); }
await buildMcp(user).connect(new StdioServerTransport());
