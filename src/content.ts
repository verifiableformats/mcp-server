// What the server gives agents, as copied from the vpf repository into `content/`.

import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

// The package's root: `dist/` sits under it when built, `build/src/` when tested.
function root(): string {
  for (const up of ["../", "../../"]) {
    const path = fileURLToPath(new URL(up, import.meta.url));
    if (existsSync(`${path}content/guide.md`)) return path;
  }
  throw new Error("the content folder is missing; run scripts/sync-content.sh");
}

const ROOT = root();

function read(path: string): string {
  return readFileSync(`${ROOT}content/${path}`, "utf8");
}

/** The skill's instructions, without its front matter. */
export const GUIDE = read("guide.md").replace(/^---\n[\s\S]*?\n---\n+/, "");

/** Every field and every reason, with how to fix it. */
export const FORMAT = read("format.md");

/** The JSON Schema of a plan's shape. */
export const SCHEMA_JSON = read("vpf-1.schema.json");

/** One example plan. */
export interface Example {
  /** Its name, such as `blog-post`. */
  name: string;
  /** Its file name, such as `blog-post.vpf.json`. */
  file: string;
  /** Its wish. */
  wish: string;
  /** Its JSON text. */
  text: string;
}

/** Every example plan, by name. */
export const EXAMPLES: Example[] = readdirSync(`${ROOT}content/examples`)
  .filter((file) => file.endsWith(".vpf.json"))
  .sort()
  .map((file) => {
    const text = read(`examples/${file}`);
    const { wish } = JSON.parse(text) as { wish: string };
    return { name: file.slice(0, -".vpf.json".length), file, wish, text };
  });

/** The package's version. */
export const VERSION = (JSON.parse(readFileSync(`${ROOT}package.json`, "utf8")) as { version: string }).version;
