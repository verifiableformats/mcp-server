// An MCP server that helps agents write, check and explain plans in the Verifiable Plan Format (VPF).
//
// Every tool only reads what it is given or what the package holds: none touches files, runs a command or reaches
// the network, so a host may call them without asking.

import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type Report, check, describeProblem, wordsText } from "@verifiableplanformat/vpf";
import { z } from "zod";

import { EXAMPLES, FORMAT, GUIDE, SCHEMA_JSON, VERSION } from "./content.js";

const INSTRUCTIONS = `This server helps you write plans in VPF, the Verifiable Plan Format: JSON files where every step says what to \
do, who does it and what proves it is done. Before writing a plan, read the rules with vpf_guide, and look at an \
example with vpf_examples. Check every plan with vpf_check and fix each problem until there is none. Then give the \
plan with its words from vpf_show, so the person can say whether it is the plan they meant.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

const PLAN = z
  .union([z.string(), z.record(z.string(), z.unknown())])
  .describe("The plan: its JSON text, as it would be saved in a .vpf.json file, or the same JSON as an object.");

// A plan sent as an object is checked as the JSON text it stands for.
function planText(plan: string | Record<string, unknown>): string {
  return typeof plan === "string" ? plan : JSON.stringify(plan);
}

const PROBLEM = z.object({
  reason: z.string().describe("The reason, as the specification names it, such as proof.missing."),
  step: z.string().nullable().describe("The id of the step it is about, or null for the whole plan."),
  message: z.string().describe("The reason in words."),
  detail: z.string().optional().describe("More about this case, such as the reference that names nothing."),
});

function problemsText(report: Report): string {
  const count = report.problems.length;
  const lines = report.problems.map((problem) => `- ${describeProblem(problem)}`);
  return [`${count} ${count === 1 ? "problem" : "problems"}, it may not run:`, ...lines].join("\n");
}

function said(text: string, isError = false) {
  return isError ? { content: [{ type: "text" as const, text }], isError } : { content: [{ type: "text" as const, text }] };
}

/** A new server, with its tools, resources and prompt. */
export function createServer(): McpServer {
  const server = new McpServer({ name: "vpf", title: "VPF", version: VERSION }, { instructions: INSTRUCTIONS });

  server.registerTool(
    "vpf_check",
    {
      title: "Check a plan",
      description:
        "Check a plan in VPF and tell every problem, each with its reason (such as proof.missing), the step it is about and a sentence. A plan may run only when there is no problem. Check every plan before giving it.",
      inputSchema: { plan: PLAN },
      outputSchema: { mayRun: z.boolean().describe("Whether the plan may run."), problems: z.array(PROBLEM) },
      annotations: READ_ONLY,
    },
    ({ plan }) => {
      const report = check(planText(plan));
      const problems = report.problems.map(({ reason, step, message, detail }) =>
        detail === undefined ? { reason, step, message } : { reason, step, message, detail },
      );
      const text = report.mayRun ? "The plan has no problems, it may run." : problemsText(report);
      return { ...said(text), structuredContent: { mayRun: report.mayRun, problems } };
    },
  );

  server.registerTool(
    "vpf_show",
    {
      title: "Show a plan in words",
      description:
        "Tell a plan in VPF in plain words: the wish and, for each step, what to do, who does it and what proves it. Give these words with the plan, so the person can say whether it is the plan they meant.",
      inputSchema: { plan: PLAN },
      annotations: READ_ONLY,
    },
    ({ plan }) => {
      const report = check(planText(plan));
      if (report.plan && report.mayRun) return said(wordsText(report.plan));
      return said(problemsText(report), true);
    },
  );

  server.registerTool(
    "vpf_guide",
    {
      title: "How to write a plan",
      description:
        "The rules of VPF for writing a plan: the shape of the file, steps, proofs, needs and references, and every problem a checker tells with how to fix it. Read it before writing a plan.",
      annotations: READ_ONLY,
    },
    () => said(`${GUIDE.trimEnd()}\n\n${FORMAT}`),
  );

  server.registerTool(
    "vpf_examples",
    {
      title: "Example plans",
      description:
        "Example plans in VPF for everyday work. Without a name, lists them with their wishes; with a name, gives that plan's JSON.",
      inputSchema: { name: z.string().optional().describe("The example's name, such as blog-post.") },
      annotations: READ_ONLY,
    },
    ({ name }) => {
      if (name === undefined) return said(EXAMPLES.map((example) => `- ${example.name}: ${example.wish}`).join("\n"));
      const example = EXAMPLES.find((one) => one.name === name || one.file === name);
      if (example) return said(example.text);
      return said(`There is no example ${name}. The examples are: ${EXAMPLES.map((one) => one.name).join(", ")}.`, true);
    },
  );

  server.registerResource(
    "schema",
    "vpf://schema/vpf-1.1.schema.json",
    { title: "The JSON Schema of VPF 1.1", mimeType: "application/schema+json" },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: "application/schema+json", text: SCHEMA_JSON }] }),
  );
  server.registerResource(
    "guide",
    "vpf://guide",
    { title: "How to write a plan in VPF", mimeType: "text/markdown" },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: GUIDE }] }),
  );
  server.registerResource(
    "format",
    "vpf://format",
    { title: "Every field and every problem of VPF 1.1", mimeType: "text/markdown" },
    (uri) => ({ contents: [{ uri: uri.href, mimeType: "text/markdown", text: FORMAT }] }),
  );
  server.registerResource(
    "example",
    new ResourceTemplate("vpf://examples/{file}", {
      list: () => ({
        resources: EXAMPLES.map((example) => ({
          uri: `vpf://examples/${example.file}`,
          name: example.name,
          title: example.wish,
          mimeType: "application/json",
        })),
      }),
    }),
    { title: "An example plan", mimeType: "application/json" },
    (uri, { file }) => {
      const example = EXAMPLES.find((one) => one.file === file);
      if (!example) throw new Error(`There is no example ${String(file)}.`);
      return { contents: [{ uri: uri.href, mimeType: "application/json", text: example.text }] };
    },
  );

  server.registerPrompt(
    "write_plan",
    {
      title: "Write a plan",
      description: "Write a plan in VPF for a wish, checked before it is given.",
      argsSchema: { wish: z.string().describe("What the person wants, in their words.") },
    },
    ({ wish }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: `Write a plan in VPF for this wish:\n\n${wish}\n\nRead the rules with vpf_guide first. Check the plan with vpf_check and fix every problem until there is none. Then give the plan as a .vpf.json file and, after it, the plan in words from vpf_show.`,
          },
        },
      ],
    }),
  );

  return server;
}
