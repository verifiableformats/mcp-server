import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { REASONS, check } from "@verifiableplanformat/vpf";

import { createServer } from "../src/server.js";

const root = fileURLToPath(new URL("../../", import.meta.url));
const examples = readdirSync(`${root}content/examples`).filter((name) => name.endsWith(".vpf.json"));
const example = (name: string): string => readFileSync(`${root}content/examples/${name}`, "utf8");
const version = (JSON.parse(readFileSync(`${root}package.json`, "utf8")) as { version: string }).version;

async function connect(): Promise<Client> {
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer().connect(serverSide);
  const client = new Client({ name: "test", version: "1.0.0" });
  await client.connect(clientSide);
  return client;
}

type Result = Awaited<ReturnType<Client["callTool"]>>;

function text(result: Result): string {
  const content = result.content as { type: string; text?: string }[];
  return content.map((part) => part.text ?? "").join("\n");
}

const noProof = JSON.stringify({
  $schema: "vpf/1.1",
  wish: "A summary of the notes",
  steps: [{ id: "summary", do: "Summarize notes.md in summary.md.", by: "agent" }],
});

describe("the server", () => {
  it("says who it is", async () => {
    const client = await connect();
    assert.deepEqual(client.getServerVersion(), { name: "vpf", version, title: "VPF" });
    assert.match(client.getInstructions() ?? "", /vpf_guide/);
  });

  it("has four tools that only read and reach nothing outside", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    assert.deepEqual(tools.map((tool) => tool.name).sort(), ["vpf_check", "vpf_examples", "vpf_guide", "vpf_show"]);
    for (const tool of tools) {
      assert.ok(tool.description && tool.description.length > 40, tool.name);
      assert.equal(tool.annotations?.readOnlyHint, true, tool.name);
      assert.equal(tool.annotations?.openWorldHint, false, tool.name);
    }
  });
});

describe("vpf_check", () => {
  it("finds no problem in every example, as the SDK does", async () => {
    const client = await connect();
    for (const name of examples) {
      const result = await client.callTool({ name: "vpf_check", arguments: { plan: example(name) } });
      assert.equal(result.isError, undefined, name);
      assert.deepEqual(result.structuredContent, { mayRun: true, problems: [] }, name);
      assert.equal(check(example(name)).mayRun, true, name);
      assert.match(text(result), /no problems, it may run/, name);
    }
  });

  it("tells each problem with its reason, its step and its sentence", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "vpf_check", arguments: { plan: noProof } });
    assert.deepEqual(result.structuredContent, {
      mayRun: false,
      problems: [{ reason: "proof.missing", step: "summary", message: REASONS["proof.missing"] }],
    });
    assert.match(text(result), /proof\.missing: summary: /);
  });

  it("takes the plan as JSON text or as an object", async () => {
    const client = await connect();
    const asText = await client.callTool({ name: "vpf_check", arguments: { plan: noProof } });
    const asObject = await client.callTool({ name: "vpf_check", arguments: { plan: JSON.parse(noProof) as object } });
    assert.deepEqual(asObject.structuredContent, asText.structuredContent);
    const shown = await client.callTool({
      name: "vpf_show",
      arguments: { plan: JSON.parse(example("blog-post.vpf.json")) as object },
    });
    assert.match(text(shown), /A blog post in the company's voice/);
  });

  it("checks the fields of VPF 1.1 and refuses a plan of the first draft", async () => {
    const client = await connect();
    const report = async (plan: object) =>
      (await client.callTool({ name: "vpf_check", arguments: { plan } })).structuredContent as {
        mayRun: boolean;
        problems: { reason: string }[];
      };
    const parts = {
      $schema: "vpf/1.1",
      wish: "A report in three parts",
      steps: [
        { id: "intro", do: "Write intro.md.", by: "person", person: "ana", after: [] },
        { id: "numbers", do: "Write numbers.md.", by: "person", person: "bruno", after: [] },
        {
          id: "report",
          do: "Join the parts in report.md.",
          by: "algorithm",
          run: "cat intro.md numbers.md > report.md",
          after: ["intro", "numbers"],
          proof: { by: "person", person: "editor", ask: "Is report.md right?", back_to: ["intro", "numbers"] },
        },
      ],
    };
    assert.deepEqual(await report(parts), { mayRun: true, problems: [] });
    assert.deepEqual((await report({ ...parts, $schema: "vpf/1" })).problems.map((one) => one.reason), ["file.invalid"]);
    const shown = await client.callTool({ name: "vpf_show", arguments: { plan: parts } });
    assert.match(text(shown), /If it refuses, the work may go back to intro or numbers\./);
    const waits = { ...parts, steps: [...parts.steps, { id: "send", do: "Send report.md.", by: "person", not_before: "P1D" }] };
    assert.deepEqual(await report(waits), { mayRun: true, problems: [] });
    const told = await client.callTool({ name: "vpf_show", arguments: { plan: waits } });
    assert.match(text(told), /Not before 1 day after report\./);
  });

  it("refuses a text that is not a plan as a whole", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "vpf_check", arguments: { plan: "{ not json" } });
    const report = result.structuredContent as { mayRun: boolean; problems: { reason: string }[] };
    assert.equal(report.mayRun, false);
    assert.deepEqual(
      report.problems.map((problem) => problem.reason),
      ["file.invalid"],
    );
  });
});

describe("vpf_show", () => {
  it("tells a plan in plain words", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "vpf_show", arguments: { plan: example("blog-post.vpf.json") } });
    assert.equal(result.isError, undefined);
    const words = text(result);
    assert.match(words, /A blog post in the company's voice/);
    assert.match(words, /Can this be published under the company's name\?/);
  });

  it("tells the problems of a plan that may not run", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "vpf_show", arguments: { plan: noProof } });
    assert.equal(result.isError, true);
    assert.match(text(result), /proof\.missing/);
  });
});

describe("the fields of VPF 1.1", () => {
  it("checks what a plan's step asks and a judge that reads the web", async () => {
    const client = await connect();
    const plan = JSON.stringify({
      $schema: "vpf/1.1",
      wish: "A new colleague with accounts",
      steps: [
        { id: "pick", do: "Name the one to hire.", by: "person" },
        { id: "accounts", do: "Open the accounts of {{pick}}.", by: "plan", plan: "onboarding", asked: "{{pick}}" },
        {
          id: "brief",
          do: "Write brief.md.",
          by: "agent",
          proof: { by: "agent", check: "Its sources say it.", tools: ["read", "internet"] },
        },
      ],
    });
    const result = await client.callTool({ name: "vpf_check", arguments: { plan } });
    assert.equal(result.isError ?? false, false, text(result));
    const shown = text(await client.callTool({ name: "vpf_show", arguments: { plan } }));
    assert.ok(shown.includes("Another plan: `onboarding`, asked “{{pick}}”"), shown);
    assert.ok(shown.includes("Another agent, which may read the web, must find this true:"), shown);
  });
});

describe("vpf_guide", () => {
  it("gives the rules and every reason, without the skill's front matter", async () => {
    const client = await connect();
    const guide = text(await client.callTool({ name: "vpf_guide", arguments: {} }));
    assert.doesNotMatch(guide, /^---/);
    assert.match(guide, /# Plans in VPF/);
    assert.match(guide, /# VPF 1\.1 in full/);
    for (const reason of Object.keys(REASONS)) assert.ok(guide.includes(`\`${reason}\``), reason);
  });

  it("checks plans with the published package, not from a GitHub repository", async () => {
    const client = await connect();
    const guide = text(await client.callTool({ name: "vpf_guide", arguments: {} }));
    assert.match(guide, /npx -y @verifiableplanformat\/vpf check plan\.vpf\.json/);
    assert.doesNotMatch(guide, /github:/);
  });
});

describe("the package", () => {
  const manifest = JSON.parse(readFileSync(`${root}package.json`, "utf8")) as { name: string; bin: Record<string, string> };

  it("runs the published package from its README", () => {
    const readme = readFileSync(`${root}README.md`, "utf8");
    assert.ok(readme.includes(`"args": ["-y", "${manifest.name}"]`), "the README runs the package by its name");
    assert.doesNotMatch(readme, /github:/);
  });

  it("names its command by a path npm keeps as written", () => {
    assert.deepEqual(manifest.bin, { "vpf-mcp": "dist/cli.js" });
  });
});

describe("vpf_examples", () => {
  it("lists every example with its wish", async () => {
    const client = await connect();
    const list = text(await client.callTool({ name: "vpf_examples", arguments: {} }));
    for (const name of examples) assert.ok(list.includes(name.replace(".vpf.json", "")), name);
    assert.match(list, /The build is green again/);
  });

  it("gives one example by its name", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "vpf_examples", arguments: { name: "failing-test-fix" } });
    assert.deepEqual(JSON.parse(text(result)), JSON.parse(example("failing-test-fix.vpf.json")));
  });

  it("names the examples there are when asked for another", async () => {
    const client = await connect();
    const result = await client.callTool({ name: "vpf_examples", arguments: { name: "none" } });
    assert.equal(result.isError, true);
    assert.match(text(result), /blog-post/);
  });
});

describe("resources and prompts", () => {
  it("gives the schema, the guide, the reference and every example", async () => {
    const client = await connect();
    const { resources } = await client.listResources();
    const uris = resources.map((resource) => resource.uri);
    for (const uri of ["vpf://schema/vpf-1.1.schema.json", "vpf://guide", "vpf://format"]) assert.ok(uris.includes(uri), uri);
    for (const name of examples) assert.ok(uris.includes(`vpf://examples/${name}`), name);

    const schema = await client.readResource({ uri: "vpf://schema/vpf-1.1.schema.json" });
    const first = schema.contents[0] as { text: string; mimeType: string };
    assert.equal(first.mimeType, "application/schema+json");
    assert.equal((JSON.parse(first.text) as { $id: string }).$id, "https://verifiableplanformat.org/schema/vpf-1.1.schema.json");

    const plan = await client.readResource({ uri: "vpf://examples/blog-post.vpf.json" });
    assert.equal((plan.contents[0] as { text: string }).text, example("blog-post.vpf.json"));
  });

  it("asks for a plan for a wish, checked before it is given", async () => {
    const client = await connect();
    const { prompts } = await client.listPrompts();
    assert.deepEqual(
      prompts.map((prompt) => prompt.name),
      ["write_plan"],
    );
    const prompt = await client.getPrompt({ name: "write_plan", arguments: { wish: "Invoices filed every Friday" } });
    const message = (prompt.messages[0]?.content as { text: string }).text;
    assert.match(message, /Invoices filed every Friday/);
    assert.match(message, /vpf_check/);
  });
});

describe("the command", () => {
  it("serves over standard input and output", async () => {
    const transport = new StdioClientTransport({ command: process.execPath, args: [`${root}build/src/cli.js`] });
    const client = new Client({ name: "test", version: "1.0.0" });
    await client.connect(transport);
    try {
      const result = await client.callTool({ name: "vpf_check", arguments: { plan: noProof } });
      assert.equal((result.structuredContent as { mayRun: boolean }).mayRun, false);
    } finally {
      await client.close();
    }
  });
});
