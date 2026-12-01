---
name: vpf-plans
description: Write, check and explain plans in the Verifiable Plan Format (VPF), JSON files ending in .vpf.json where every step says what to do, who does it and what proves it is done. Use when someone asks for a plan an agent or program will run, a workflow with proofs or checks, a .vpf.json file, or to fix or explain such a file.
license: Apache-2.0
metadata:
  homepage: https://verifiableplanformat.org
  version: "1"
---

# Plans in VPF

A plan in VPF says what a person wishes, and the steps that get there. Each step says what to do, who does it and
what proves it is done. The proof is written before the work, so whoever does the work never sets its measure.

## The shape of a plan

```json
{
  "$schema": "vpf/1",
  "wish": "A monthly sales report the team can trust",
  "start": { "on": "schedule", "days": ["mon"], "time": "08:00" },
  "limits": { "repeats": 3, "cost": 5 },
  "steps": [
    {
      "id": "export",
      "do": "Export last month's sales to report/sales.csv.",
      "by": "algorithm",
      "run": "sales-export --month last --out report/sales.csv"
    },
    {
      "id": "write",
      "do": "Write report/report.md from report/sales.csv, with a summary, the totals and what changed.",
      "by": "agent",
      "tools": ["read", "write"],
      "proof": [
        { "by": "algorithm", "needs": [{ "need": "headings", "path": "report/report.md", "headings": ["Summary", "Totals"] }] },
        { "by": "agent", "check": "Every number in report/report.md is the same as in report/sales.csv." },
        { "by": "person", "ask": "Can this report go to the team?" }
      ]
    }
  ]
}
```

- `$schema` is always `"vpf/1"`. `wish` is what the person wants, in their words. `steps` holds 1 to 200 steps, done
  in the order written.
- `start` is optional: `asked` (the default), `schedule` with `days` and `time`, `every` with `minutes`, `files` with
  `paths`, or `request` (another program starts it).
- `limits` is optional: `repeats` (1 to 100, default 3), `minutes` (1 to 10080, default 60), `cost` and `month`
  (more than 0).
- No other field is allowed anywhere. A mistyped field makes the whole file invalid.

## Steps

Each step has an `id` (1 to 24 of `a`-`z`, `0`-`9` and `-`, unique, never `asked`), a `do` in words, and a `by`:

- `agent`: an agent does it. It MUST carry a proof. It may name an `agent`, a `model` and the only `tools` it may use:
  `read`, `write`, `commands`, `internet`, `screen`. Give it only the tools it needs.
- `algorithm`: the command in `run` is the work; it passed when it ends with 0. `"on_fail": "agent"` puts an agent
  behind a failing command to fix it.
- `person`: a person answers in words. No proof: their word stands.
- `plan`: another plan, named in `plan`, runs as this step. No proof here: its own steps carry them.

A text may name earlier answers: `{{id}}` is the answer of an earlier step and `{{asked}}` is what the run started
with. In `do` and `run` a reference names only `asked` or an earlier step; a proof may also name its own step.

## Proofs

`proof` is one proof or a list of 1 to 8, all of which must pass. List the cheapest first:

1. `{ "by": "algorithm", "run": "..." }` passes when the command ends with 0, or
   `{ "by": "algorithm", "needs": [...] }` passes when the folder holds what the needs name. Use exactly one of the two.
2. `{ "by": "agent", "check": "..." }`: another agent, which only reads, finds `check` true. Its `agent` is never the
   step's own agent.
3. `{ "by": "person", "ask": "..." }`: the person approves.

A need is one of: `files` (`path` with `*`, optional `at_least` of 1 or more), `folder` (`path` exists and is not
empty), `names` (the file `path` names each file matching `files`), `headings` (the page `path` has each heading with
words under it), `repository` (`path` is a repository, on `branch` when given). Every path stays inside the folder: not
blank, no leading `/` or `\`, no drive like `C:`, no `..`.

## Writing a plan

1. Write the person's wish in their own words.
2. Split the work into steps a reader can follow. Use an algorithm wherever a command can do the work.
3. For each agent's step, ask: what in the folder, or what command, would show this is done? Write that proof first,
   then an agent's check for what a command cannot see, then a person's approval where it matters.
4. Use `start` and `limits` only when the person asks for them or the work clearly needs them.
5. Check the plan, fix every problem, and check again until there is none.

## Checking a plan

Check every plan before giving it to anyone. Use the first way that is there:

- The `vpf_check` tool of the VPF MCP server, when it is connected.
- `npx -y github:verifiableplanformat/typescript-sdk check plan.vpf.json`, which tells every problem and ends with 1
  when the plan may not run. `show` in place of `check` tells the plan in plain words.
- The checker at https://verifiableplanformat.org/docs/tools/check.

Each problem has a reason such as `proof.missing`, the step it is about and a sentence.
[references/format.md](references/format.md) lists every field and every reason with how to fix it.

## Giving a plan

Give the file, then the plan in plain words: the wish, and for each step what is done, by whom and what proves it.
The person reads it and says whether it is the plan they meant.
