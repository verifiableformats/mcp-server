// What the server gives agents, as copied from the vpf repository into `content/` and held in the code by
// scripts/embed.mjs.

import { CONTENT } from "./generated/content.js";

/** The skill's instructions, without its front matter. */
export const GUIDE = CONTENT.guide.replace(/^---\n[\s\S]*?\n---\n+/, "");

/** Every field and every reason, with how to fix it. */
export const FORMAT: string = CONTENT.format;

/** The JSON Schema of a plan's shape. */
export const SCHEMA_JSON: string = CONTENT.schema;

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
export const EXAMPLES: Example[] = CONTENT.examples.map(({ file, text }) => {
  const { wish } = JSON.parse(text) as { wish: string };
  return { name: file.slice(0, -".vpf.json".length), file, wish, text };
});

/** The package's version. */
export const VERSION: string = CONTENT.version;
