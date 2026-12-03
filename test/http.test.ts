import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import { DOCS, handle } from "../src/http.js";

const URL_MCP = "https://verifiableplanformat.org/mcp";

async function connect(): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(new URL(URL_MCP), {
    fetch: (input, init) => handle(new Request(input, init)),
  });
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(transport);
  return client;
}

describe("the server over HTTP", () => {
  it("answers an MCP client with no session to keep", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    assert.equal(tools.length, 4);
    const plan = JSON.stringify({ $schema: "vpf/1.1", wish: "A note", steps: [{ id: "note", do: "Write it.", by: "agent" }] });
    const result = await client.callTool({ name: "vpf_check", arguments: { plan } });
    assert.equal((result.structuredContent as { mayRun: boolean }).mayRun, false);
    await client.close();
  });

  it("lets a page in a browser call it", async () => {
    const preflight = await handle(
      new Request(URL_MCP, {
        method: "OPTIONS",
        headers: { origin: "https://example.org", "access-control-request-method": "POST" },
      }),
    );
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "*");
    assert.match(preflight.headers.get("access-control-allow-methods") ?? "", /POST/);
    assert.match(preflight.headers.get("access-control-allow-headers") ?? "", /mcp-protocol-version/i);

    const answer = await handle(
      new Request(URL_MCP, {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }),
      }),
    );
    assert.equal(answer.headers.get("access-control-allow-origin"), "*");
  });

  it("sends a person who opens it in a browser to the page that explains it", async () => {
    const page = await handle(new Request(URL_MCP, { headers: { accept: "text/html,application/xhtml+xml" } }));
    assert.equal(page.status, 302);
    assert.equal(page.headers.get("location"), DOCS);
  });

  it("reads no file, so it runs where there is no disk", () => {
    const built = fileURLToPath(new URL("../src/", import.meta.url));
    for (const file of ["server.js", "content.js", "http.js"]) {
      const code = readFileSync(`${built}${file}`, "utf8");
      assert.doesNotMatch(code, /from "node:/, file);
    }
  });
});
