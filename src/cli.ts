#!/usr/bin/env node
// `vpf-mcp`: the VPF MCP server over standard input and output.

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { createServer } from "./server.js";

await createServer().connect(new StdioServerTransport());
