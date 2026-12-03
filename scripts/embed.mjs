// Writes src/generated/content.ts from content/ and package.json, so the server holds what it gives agents and reads
// no file when it runs: on a computer, or on a host with no disk.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8");

const examples = readdirSync(new URL("content/examples/", root))
  .filter((file) => file.endsWith(".vpf.json"))
  .sort()
  .map((file) => ({ file, text: read(`content/examples/${file}`) }));

const content = {
  guide: read("content/guide.md"),
  format: read("content/format.md"),
  schema: read("content/vpf-1.1.schema.json"),
  examples,
  version: JSON.parse(read("package.json")).version,
};

mkdirSync(new URL("src/generated/", root), { recursive: true });
writeFileSync(
  new URL("src/generated/content.ts", root),
  `// Written by scripts/embed.mjs from content/ and package.json. Do not edit.\n\nexport const CONTENT = ${JSON.stringify(content, null, 2)} as const;\n`,
);
