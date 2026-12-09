---
name: vpf-plans
description: Write, check and explain plans in the Verifiable Plan Format (VPF), JSON files ending in .vpf.json where every step says what to do and who does it, and what proves it is done where that matters. Use when someone asks for a plan an agent or program will run, a plan for their own use, a workflow with proofs or checks, a .vpf.json file, or to fix or explain such a file.
license: Apache-2.0
metadata:
  homepage: https://verifiableformats.org/vpf/
  version: "1"
---

# Plans in VPF

A plan in VPF says what a person wishes, and the steps that get there. Each step says what to do and who does it, and,
where it matters, what proves it is done. The proof is written before the work, so whoever does the work never sets
its measure.

## Write only what is needed

The smallest plan is a wish and its steps, each with an `id`, a `do` and a `by`. It is a whole plan, and a person may
keep it for their own use without running it anywhere:

```json
{
  "$schema": "vpf/1.1",
  "wish": "Move to the new flat by the end of the month",
  "steps": [
    { "id": "van", "do": "Book a van for the last Saturday of the month.", "by": "person" },
    { "id": "pack", "do": "Pack everything but the kitchen.", "by": "person" },
    { "id": "move", "do": "Move.", "by": "person" }
  ]
}
```

- Fill in `id` and `by` yourself from what the person says; never ask them for either.
- Add a proof only where it matters: an agent does the work (required), someone else depends on the result, or the
  step cannot be undone (mark it `irreversible` as well). Add no other field the person did not ask for.
- Plan the stretch that is known. When the rest depends on the work, end with a step that writes the next stretch as
  its own plan, proven by the checker, and a step that runs it; or let the plan take a new version as it runs.

## Rules that are easy to miss

Read these before writing, since a plan that breaks one does not run:

- An `id` has at most 24 characters: `layout`, not `layout-of-the-high-speed-board`.
- A proof has `run` or `needs`, never both. To need files and a command, write two proofs, files first.
- Every agent's step has a proof, and the agent that judges it is never the one that did it.
- A proof is something the runner or another reader can see: a command that ends with 0, files in the folder, a
  check of what is written, a person's yes. Never a step's own word that it worked.
- No field outside the format, anywhere: a mistyped field makes the whole file invalid.
- Check the plan before giving it, and fix every problem the check names.

## The shape of a plan

```json
{
  "$schema": "vpf/1.1",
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

- `$schema` is always `"vpf/1.1"`. `wish` is what the person wants, in their words. `steps` holds 1 to 200 steps. Each
  waits for the one written before it, unless its `after` lists the steps it waits for.
- `start` is optional: `asked` (the default), `schedule` with `days` (`mon` to `sun`) and/or `dates`
  (days of the month, such as `[1]`) and `time`, `every` with `minutes`, `files` with
  `paths`, or `request` (another program starts it). Any start may add `from` and `until`, dates with their offset
  (`2027-01-15T00:00-03:00`): no run starts before `from` or after `until`. Use them only when the person names
  such dates.
- `limits` is optional: `repeats` (1 to 100, default 3), `deadline` (none by default), `cost` and `month` (more
  than 0). A deadline is a date with its offset (`2027-01-15T18:00-03:00`) or a duration (`P7D`, `PT2H`).
- No other field is allowed anywhere. A mistyped field makes the whole file invalid.

## Steps

Each step has an `id` (1 to 24 of `a`-`z`, `0`-`9` and `-`, unique, never `asked` or `item`), a `do` in words, and
a `by`:

- `agent`: an agent does it. It MUST carry a proof. It may name an `agent`, a `model` and the only `tools` it may use:
  `read`, `write`, `commands`, `internet`, `screen`. Give it only the tools it needs.
- `algorithm`: the command in `run` is the work; it passed when it ends with 0. `"on_fail": "agent"` puts an agent
  behind a failing command to fix it.
- `person`: a person answers in words: the person who asked, or the ones `person` names (an id, or a list of ids
  who deliver one answer together; `"{{item}}"` gives each item of a `for_each` to its own person). To list the
  person who asked beside others, give them an id too. A proof is optional.
- `plan`: another plan, named in `plan`, runs as this step. It gets `asked` as `{{asked}}` (the step's `do` when
  absent) and answers with its last step's answer. Give `asked` what the other plan needs, such as
  `"asked": "{{pick}}"`, not a sentence. When it needs several things, give them names:
  `"asked": { "piece": "{{item}}", "attempts": 2 }`, read there as `{{asked.piece}}`; the values may be texts,
  numbers, lists or objects. A proof is optional.

Any step may also have:

- `after`: the earlier steps it waits for. Steps that do not wait for each other run at the same time.
- `deadline`: when it must be done; when it passes, the person who asked decides. A date carries the offset of the
  people it is for (`2027-01-15T18:00-03:00`); a duration has no years or months (`P30D`).
- `not_before`: the soonest it may start, written as a deadline. A date for what is booked ("the mason comes on the
  10th"); a duration for a wait after the steps it waits for (`"P7D"`: the concrete cures a week). Use durations in a
  plan that runs again, since dates pass.
- `choices` (2 or more answers), and `when` on the steps for one answer of such a step: one key, the id of that
  step, and one of its choices, such as `"when": { "kind": "employee" }`.
- `for_each: "id"`: done once for each item of that step's answer (JSON array or lines), with `{{item}}`. The items
  are done at the same time; add `"one_by_one": true` when they must not be, such as when they change the same
  repository or each builds on the one before.
- `irreversible: true`: the work cannot be undone (a push, a payment, a message sent). The person, or the people a
  person's step names, approve before it starts, and may instead send the work back to the steps it waits for, so it
  needs no separate approval step or approval proof before it; no refusal may send work back to it.

A text may name earlier answers: `{{id}}` is the answer of a step, `{{id.field}}` a field of a JSON answer,
`{{asked}}` what the run started with, and `{{asked.field}}` one of its named values. In `do` and `run` a reference names only `asked` or a step this step waits for;
a proof may also name its own step.

## Proofs

`proof` is one proof or a list of 1 to 8, all of which must pass. List the cheapest first:

1. `{ "by": "algorithm", "run": "..." }` passes when the command ends with 0, or
   `{ "by": "algorithm", "needs": [...] }` passes when the folder holds what the needs name. Use exactly one of the two in a proof; to need both, write two
   proofs, files first.
2. `{ "by": "agent", "check": "..." }`: another agent, which only reads, finds `check` true. Its `agent` is never the
   step's own agent. Give it `"tools": ["read", "internet"]` when it must open sources on the web.
3. `{ "by": "person", "ask": "..." }`: the person who asked approves, or the one `person` names; with a list of
   ids, any one of them.

A proof may carry `when`, like a step: `{ "by": "person", "ask": "Does it work on the Mac?", "when": { "design": "mac" } }`
is asked only on that path of a choice (its own step's or one it waits for). Keep one proof without `when`.

When one check covers the work of several earlier steps (an editor reads a report three people wrote, a test runs a
machine three teams built), add `"back_to": ["intro", "numbers", "ending"]` to that proof, so a refusal goes back
only to the step it is about.

A need is one of: `files` (`path` with `*`, optional `at_least` of 1 or more), `folder` (`path` exists and is not
empty), `names` (the file `path` names each file matching `files`), `headings` (the page `path` has each heading with
words under it), `repository` (`path` is a repository, on `branch` when given). Every path stays inside the folder: not
blank, no leading `/` or `\`, no drive like `C:`, no `..`.

## Writing a plan

1. Write the person's wish in their own words.
2. Split the work into steps a reader can follow. Use an algorithm wherever a command can do the work. Let work that
   does not need the step before start sooner with `after`, such as the quotes for the next stage while this one is
   built.
3. For each agent's step, ask: what in the folder, or what command, would show this is done? Write that proof first,
   then an agent's check for what a command cannot see, then a person's approval where it matters. Write a check a
   careful reader can find true from what it can see: say what is compared with what ("every fact about the
   applicant is in the application"), and give the work what the check asks for, such as the examples or sources it
   must use. A checking agent only reads: when it must compare with what a command finds out (the commits since the
   last tag), let an algorithm step write that to a file first.
4. Any check of a step's work, by a test, an agent or a person ("check it works before it counts as done", "she
   approves before we close it"), is a proof of that step, not a step after it: refused work goes back with the
   reasons, while a later step that says no sends nothing back. When the check must be a step of its own (someone
   tries the site once it is live), give that step's proof `"back_to": ["fix"]`, so a "no" goes back to the work.
   Use `choices` to pick a path, not to approve: a "no" only skips the steps of "yes", and the steps that do not wait
   for them go on.
5. Use `start` and `limits` only when the person asks for them or the work clearly needs them. A schedule starts the
   whole plan again each time; it is not a reminder. "Know each day what to do" needs no field: `after` and
   `not_before` say when each step may start, and the runner shows the steps of the day.
6. When the later work is not known yet (a building, a long project), write the steps known now. A plan may change
   while it runs: a new version that passes the check and that the person who asked approves. Steps already done
   stay as they were, and steps not started may change, be added or be left out.
7. Check the plan, fix every problem, and check again until there is none.

## Checking a plan

Check every plan before giving it to anyone. Use the first way that is there:

- The `vpf_check` tool of the VPF MCP server, when it is connected.
- `npx -y @verifiableformats/vpf check plan.vpf.json`, which tells every problem and ends with 1 when the plan
  may not run. `show` in place of `check` tells the plan in plain words.
- The checker at https://verifiableformats.org/vpf/docs/tools/check.

Each problem has a reason such as `proof.missing`, the step it is about and a sentence.
[references/format.md](references/format.md) lists every field and every reason with how to fix it.

## Giving a plan

Give the file, then the plan in plain words: the wish, and for each step what is done, by whom and, where it has one,
what proves it. The person reads it and says whether it is the plan they meant.
