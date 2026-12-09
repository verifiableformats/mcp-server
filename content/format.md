# VPF 1.1 in full

The specification is at https://verifiableformats.org/vpf/specification/v1/ and its JSON Schema at
https://verifiableplanformat.org/schema/vpf-1.1.schema.json. This page holds what an agent needs to write a plan and to
fix one.

## The file

| Field     | Required | Meaning                                                                    |
| --------- | -------- | -------------------------------------------------------------------------- |
| `$schema` | yes      | Always `vpf/1.1`.                                                          |
| `wish`    | yes      | What the person wants, in their words. Not blank.                          |
| `start`   | no       | When a run starts. `{ "on": "asked" }` when absent.                        |
| `limits`  | no       | How far one run may go.                                                    |
| `steps`   | yes      | 1 to 200 steps. Each waits for the one before it, or for its `after`.     |

Every object accepts only the fields named here.

## Start

| `on`       | Other fields     | A run starts                                                                   |
| ---------- | ---------------- | ------------------------------------------------------------------------------ |
| `asked`    |                  | When the person asks for it.                                                   |
| `schedule` | `days`, `dates`, `time` | On `days` (`mon` to `sun`) and `dates` (days of the month, 1 to 31; past a month's end, its last day) at `time` (`HH:MM`). At least one day. |
| `every`    | `minutes`        | Every so many minutes, at least 1.                                             |
| `files`    | `paths`          | When a file matching one of `paths` changes. At least one path not blank.     |
| `request`  |                  | When another program asks the runner.                                          |

Any start may add `from` and `until`, dates and times with their offset such as `2027-01-15T00:00-03:00`: no run starts
before `from` or after `until`. `until` comes after `from`. Use them only when the person names such dates.

## Limits

| Field     | Default | Meaning                                                                                   |
| --------- | ------- | ----------------------------------------------------------------------------------------- |
| `repeats` | 3       | How many refused attempts of a step before the person is asked. 1 to 100.                 |
| `deadline` |        | When a run must be done: a date with its offset, or a duration from its start. None when absent. |
| `cost`    |         | The most one run may cost. More than 0.                                                   |
| `month`   |         | The most all runs may cost together in a calendar month. More than 0.                     |

## Deadlines

A deadline is a date and time with its offset from UTC, as `2027-01-15T18:00-03:00` or `2027-01-15T21:00Z`, or a
duration above zero, counted from the start: `P2W`, `P7D`, `PT48H`, `P1DT12H`, `PT30M`. No years or months: write
days, such as `P30D`. Write a date with the offset of the people it is for, such as `-03:00` in São Paulo; `Z` is UTC.

## Steps

| Field      | For              | Meaning                                                                   |
| ---------- | ---------------- | ------------------------------------------------------------------------- |
| `id`       | every step       | 1 to 24 of `a` to `z`, `0` to `9` and `-`; unique; not `asked` or `item`. |
| `do`       | every step       | What to do, in words. Not blank.                                          |
| `by`       | every step       | `agent`, `algorithm`, `person` or `plan`.                                 |
| `proof`    | every step       | One proof or a list of 1 to 8. Required for an agent, optional otherwise. |
| `after`    | every step       | The earlier steps it waits for. The step before it when absent; `[]` for none. |
| `deadline` | every step       | When it must be done, counted from when it starts.                        |
| `not_before` | every step     | The soonest it may start: a date, or a wait after the steps it waits for. |
| `choices`  | every step       | 2 or more answers it must give one of; none blank, none twice.            |
| `when`     | every step       | One key, the id of a step it waits for, and one of its choices: `{ "kind": "employee" }`. |
| `for_each` | every step       | A step it waits for: done once for each item of its answer, as `{{item}}`. |
| `one_by_one` | with `for_each` | `true`: the items are done one after the other, as when they share a repository. At the same time when absent. |
| `irreversible` | every step     | `true` when the work cannot be undone (a push, a payment, a message sent): the person, or the people a person's step names, approve before it starts, and no `back_to` may name it. |
| `run`      | algorithm        | The command line. Required.                                               |
| `on_fail`  | algorithm        | `agent`: an agent fixes what made the command fail.                       |
| `agent`    | agent            | A named agent the runner knows.                                           |
| `model`    | agent            | A model the runner knows.                                                 |
| `tools`    | agent            | Only these kinds: `read`, `write`, `commands`, `internet`, `screen`.      |
| `person`   | person           | An id, or a list of ids who deliver one answer together. The person who asked when absent. |
| `plan`     | plan             | The name of another plan. Required. It gets `asked` as `{{asked}}`, `do` when absent, and answers with its last step's answer. |
| `asked`    | plan             | What the other plan is asked, such as `"{{pick}}"`: the name alone, not the sentence of `do`. Or an object of named values (texts, numbers, lists, objects), such as `{ "piece": "{{item}}", "attempts": 2 }`, read there as `{{asked.piece}}`. |

References: `{{id}}`, `{{id.field}}` for a field of a JSON answer, `{{asked}}`, `{{asked.field}}` for a field of an `asked` object, and `{{item}}` or `{{item.field}}` in
a step with `for_each`. When each item has several things to say (a language and its reviewer), make the list JSON
objects and write `{{item.lang}}`, `"person": "{{item.reviewer}}"`; never split it into two lists. They may stand in `do`, `run`, `agent`, `asked`, the ids of `person` (`"person": "{{item}}"` gives each item to its
own person) and the texts of proofs, never in `model` or `tools`. In the work they name only steps the step waits
for; a proof may also name its own step. A skipped
step, or a missing field, gives an empty text.

## Proofs

| `by`        | Fields                    | It passes when                                               |
| ----------- | ------------------------- | ------------------------------------------------------------ |
| `algorithm` | `run`                     | The command ends with 0.                                     |
| `algorithm` | `needs`                   | Every need is met in the folder.                             |
| `agent`     | `check`, `agent`, `model`, `tools` | Another agent, which only reads, finds `check` true. `tools`: `read`, and `internet` to open the sources the work cites. |
| `person`    | `ask`, `person`           | The person, or whom `person` names, approves; any one of a list. |

Any proof may add `back_to`, a list of earlier steps its step waits for: when it refuses, the work goes back to the
one of them the refusal names (a person picks, an agent names it, a command prints its id first), then everything
between is done again. Without a choice, the work goes back to who did the step. Never in a step with `for_each`, and
never naming a step that is `irreversible`.

Any proof may add `when`, written like a step's: `{ "design": "mac" }` asks it only when that step (its own step or
one it waits for, with `choices`) gave that answer; on another path it is skipped. An agent's step still needs at
least one proof without `when`.

## Needs

| `need`       | Other fields         | It is met when                                                            |
| ------------ | -------------------- | ------------------------------------------------------------------------- |
| `files`      | `path`, `at_least`   | At least `at_least` files (1 when absent) match `path`; `*` is any text within a name. |
| `folder`     | `path`               | The folder exists and has something in it.                                |
| `names`      | `path`, `files`      | The file `path` names each file matching `files`.                         |
| `headings`   | `path`, `headings`   | The page `path` has each heading, each with words under it.               |
| `repository` | `path`, `branch`     | `path` is a repository, on `branch` when given.                           |

## Problems and their fixes

A checker tells each problem by its reason. A plan with any problem may not run.

| Reason                 | The problem, and the fix                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `file.invalid`         | Not a plan: not JSON, another `$schema`, an unknown field or a wrong type. Fix the JSON, set `"$schema": "vpf/1.1"`, remove or correct the field. |
| `plan.wish`            | No wish. Write what the person wants.                                                             |
| `plan.steps`           | No step, or more than 200. Write 1 to 200 steps, or split the work into plans.                   |
| `start.days`           | A schedule names no day. Add `days` (`mon` to `sun`) or `dates` (1 to 31).                        |
| `start.dates`          | A day of the month is not 1 to 31, or is named twice. Fix the numbers.                           |
| `start.time`           | A schedule's time is not `HH:MM`. Write it from `00:00` to `23:59`.                               |
| `start.minutes`        | `every` is set to 0. Use 1 or more.                                                               |
| `start.paths`          | A start on files names no path. Add a path inside the folder.                                     |
| `start.from`           | `from` is not a date and time with its offset. Write it as `2027-01-15T00:00-03:00`.              |
| `start.until`          | `until` is not a date and time with its offset, or is not after `from`.                           |
| `limits.repeats`       | Not 1 to 100. Pick a number in that range.                                                        |
| `limits.deadline`      | Not a date with its offset nor a duration above zero. Write `2027-01-15T18:00-03:00` or `P7D`.   |
| `limits.cost`          | Not more than 0. Set a positive cost, or leave it out.                                            |
| `limits.month`         | Not more than 0. Set a positive cost, or leave it out.                                            |
| `step.id`              | A bad id. Use 1 to 24 of `a` to `z`, `0` to `9` and `-`, and never `asked` or `item`.            |
| `step.duplicate`       | Two steps share an id. Rename one, and the references to it.                                      |
| `step.do`              | A step does not say what to do. Write it.                                                         |
| `step.run`             | An algorithm has no `run`, or another step has one. Move the command to an algorithm's step.      |
| `step.plan`            | A plan step names no plan or asks it a blank text or an empty object, or another step names one or has `asked`. Fix `by`, `plan` or `asked`. |
| `step.agent`           | A step no agent does has `agent`, `model` or `tools`. Remove them, or make it an agent's step.    |
| `step.on_fail`         | `on_fail` on a step that is not an algorithm. Remove it.                                          |
| `step.person`          | `person` on a step that is not a person's, or a blank id, no id or an id twice. Fix the ids.    |
| `step.after`           | `after` names a step not written before it, or one twice. Name earlier steps, once each.         |
| `step.deadline`        | Not a date with its offset nor a duration above zero. Write `2027-01-15T18:00-03:00` or `P7D`.   |
| `step.not_before`      | Written as `step.deadline` must be, and a date before the step's deadline date.                    |
| `step.choices`         | Fewer than 2 choices, a blank one or one twice. Give 2 or more different answers.               |
| `step.when`            | `when` is not one answer of a step it waits for that has that choice. Write `{ "kind": "employee" }`: the step's id, then its choice. |
| `step.for_each`        | `for_each` names a step it does not wait for. Name an earlier step it waits for.                 |
| `step.one_by_one`      | `one_by_one` is on a step without `for_each`. Remove it, or add `for_each`.                      |
| `proof.missing`        | An agent's step has no proof, or only proofs with `when`. Add one for every path: a command or needs first. |
| `proof.count`          | More than 8 proofs. Keep the 8 that matter most.                                                  |
| `proof.algorithm`      | An algorithm's proof has neither `run` nor `needs`, or both. Keep exactly one.                    |
| `proof.agent`          | An agent's proof has no `check`. Say what to look for.                                            |
| `proof.same_agent`     | The step's agent judges its own work. Name another agent, or leave the proof's `agent` out.       |
| `proof.fields`         | A proof has a field of another kind, such as `ask` on an agent's proof. Remove it.                |
| `proof.tools`          | The agent that proves is given a tool that changes things. Keep only `read` and `internet`.       |
| `proof.person`         | A person's proof names a blank id, no id or an id twice. Fix the ids.                            |
| `proof.back_to`        | `back_to` is empty, names a step twice, a step not waited for or an `irreversible` one, or is in a `for_each` step. |
| `proof.when`           | A proof's `when` is not one key naming its own step or one it waits for, with one of its choices. |
| `need.path`            | A need's path is blank or leaves the folder. Use a path inside it, without `/`, `\`, `C:` or `..` at its start or as a part. |
| `need.at_least`        | `at_least` is 0. Use 1 or more, or leave it out.                                                  |
| `need.files`           | A need of names does not say which files. Add `files`, a pattern.                                 |
| `need.headings`        | A need of headings names no heading. Add at least one, not blank.                                 |
| `reference.unknown`    | `{{name}}` names neither `asked` nor a step. Fix the id.                                          |
| `reference.not_before` | `{{id}}` names its own step or a later one in `do` or `run`. Name an earlier step, or move it to a proof. |
| `reference.not_waited` | `{{id}}` names an earlier step this step does not wait for. Add it to `after`.                    |
| `reference.item`       | `{{item}}` in a step without `for_each`. Add `for_each`, or remove the reference.                |

A runner may tell more problems of its own, such as an agent, model, plan or person it does not have.
