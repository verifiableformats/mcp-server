# VPF MCP server

An [MCP](https://modelcontextprotocol.io) server that helps agents write, check and explain plans in the
[Verifiable Plan Format](https://verifiableplanformat.org) (VPF). Every step of a plan says what is wanted, who does
it and what proves it is done.

## Use it

The server is online at `https://verifiableplanformat.org/mcp`. Add that address to any app or agent that connects to
MCP servers by address, with no key and nothing to install.

Or run it on your computer, with Node.js 20 or later:

```json
{
  "mcpServers": {
    "vpf": { "command": "npx", "args": ["-y", "github:verifiableplanformat/mcp-server"] }
  }
}
```

Then ask your agent for a plan in your own words. It reads the rules, writes the plan, checks it and tells it to you
in plain words.

## What it gives

| Tool           | What it does                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------- |
| `vpf_guide`    | The rules for writing a plan, and every problem a checker tells with how to fix it.            |
| `vpf_examples` | Example plans for everyday work: the list with their wishes, or one plan's JSON by its name.   |
| `vpf_check`    | Every problem of a plan, each with its reason, its step and a sentence, also as structured data. |
| `vpf_show`     | A plan in plain words: the wish and, for each step, what to do, who does it and what proves it. |

`vpf_check` and `vpf_show` take the plan as its JSON text or as a JSON object. Every tool only reads what it is
given or what the package holds. None touches files, runs a command or reaches the
network.

| Resource                           | What it is                            |
| ---------------------------------- | ------------------------------------- |
| `vpf://guide`                      | The rules for writing a plan.         |
| `vpf://format`                     | Every field and every problem.        |
| `vpf://schema/vpf-1.1.schema.json` | The JSON Schema of a plan's shape.    |
| `vpf://examples/{file}`            | Each example plan.                    |

The prompt `write_plan` asks for a plan for a wish, checked before it is given.

The checker is the [TypeScript SDK](https://github.com/verifiableplanformat/typescript-sdk), which passes every
conformance case of the specification.

## On a host of your own

`@verifiableplanformat/mcp-server/http` exports `handle(request)`, which answers the Streamable HTTP transport with
web-standard `Request` and `Response`, keeps no session, and runs on any host that speaks them, such as a Cloudflare
Worker, Deno, Bun or Node.js:

```js
import { handle } from "@verifiableplanformat/mcp-server/http";

export default { fetch: (request) => handle(request) };
```

## Content

`content/` is copied from the [specification](https://github.com/verifiableplanformat/vpf): the
[vpf-plans skill](https://github.com/verifiableplanformat/vpf/tree/main/skills/vpf-plans), its reference, the JSON
Schema and the examples. `scripts/sync-content.sh path/to/vpf` copies them again.

## Development

```sh
npm ci
npm test
```

The tests talk to the server as an MCP client does: in memory, over standard input and output, and over HTTP.

## License

[Apache-2.0](LICENSE)
