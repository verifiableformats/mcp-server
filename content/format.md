# VPF 1 in full

The specification is at https://verifiableplanformat.org/docs/specification/v1/ and its JSON Schema at
https://verifiableplanformat.org/schema/vpf-1.schema.json. This page holds what an agent needs to write a plan and to
fix one.

## The file

| Field     | Required | Meaning                                                                    |
| --------- | -------- | -------------------------------------------------------------------------- |
| `$schema` | yes      | Always `vpf/1`.                                                            |
| `wish`    | yes      | What the person wants, in their words. Not blank.                          |
| `start`   | no       | When a run starts. `{ "on": "asked" }` when absent.                        |
| `limits`  | no       | How far one run may go.                                                    |
| `steps`   | yes      | 1 to 200 steps, done in the order written.                                 |

Every object accepts only the fields named here.

## Start

| `on`       | Other fields     | A run starts                                                                   |
| ---------- | ---------------- | ------------------------------------------------------------------------------ |
| `asked`    |                  | When the person asks for it.                                                   |
| `schedule` | `days`, `time`   | On `days` (one or more of `mon` to `sun`) at `time` (`HH:MM`, `00:00` to `23:59`). |
| `every`    | `minutes`        | Every so many minutes, at least 1.                                             |
| `files`    | `paths`          | When a file matching one of `paths` changes. At least one path not blank.     |
| `request`  |                  | When another program asks the runner.                                          |

## Limits

| Field     | Default | Meaning                                                                                   |
| --------- | ------- | ----------------------------------------------------------------------------------------- |
| `repeats` | 3       | How many times refused work is done again before the person is asked. 1 to 100.           |
| `minutes` | 60      | The longest a run may take. 1 to 10080.                                                   |
| `cost`    |         | The most one run may cost. More than 0.                                                   |
| `month`   |         | The most all runs may cost together in a calendar month. More than 0.                     |

## Steps

| Field     | For              | Meaning                                                                   |
| --------- | ---------------- | ------------------------------------------------------------------------- |
| `id`      | every step       | 1 to 24 of `a` to `z`, `0` to `9` and `-`; unique; not `asked`.           |
| `do`      | every step       | What to do, in words. Not blank.                                          |
| `by`      | every step       | `agent`, `algorithm`, `person` or `plan`.                                 |
| `proof`   | agent, algorithm | One proof or a list of 1 to 8. Required for an agent.                     |
| `run`     | algorithm        | The command line. Required.                                               |
| `on_fail` | algorithm        | `agent`: an agent fixes what made the command fail.                       |
| `agent`   | agent            | A named agent the runner knows.                                           |
| `model`   | agent            | A model the runner knows.                                                 |
| `tools`   | agent            | Only these kinds: `read`, `write`, `commands`, `internet`, `screen`.      |
| `plan`    | plan             | The name of another plan. Required.                                       |

## Proofs

| `by`        | Fields                    | It passes when                                               |
| ----------- | ------------------------- | ------------------------------------------------------------ |
| `algorithm` | `run`                     | The command ends with 0.                                     |
| `algorithm` | `needs`                   | Every need is met in the folder.                             |
| `agent`     | `check`, `agent`, `model` | Another agent, which only reads, finds `check` true.         |
| `person`    | `ask`                     | The person approves.                                         |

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
| `file.invalid`         | Not a plan: not JSON, another `$schema`, an unknown field or a wrong type. Fix the JSON, set `"$schema": "vpf/1"`, remove or correct the field. |
| `plan.wish`            | No wish. Write what the person wants.                                                             |
| `plan.steps`           | No step, or more than 200. Write 1 to 200 steps, or split the work into plans.                   |
| `start.days`           | A schedule has no day. Add one or more of `mon` to `sun`.                                         |
| `start.time`           | A schedule's time is not `HH:MM`. Write it from `00:00` to `23:59`.                               |
| `start.minutes`        | `every` is set to 0. Use 1 or more.                                                               |
| `start.paths`          | A start on files names no path. Add a path inside the folder.                                     |
| `limits.repeats`       | Not 1 to 100. Pick a number in that range.                                                        |
| `limits.minutes`       | Not 1 to 10080. Pick a number in that range.                                                      |
| `limits.cost`          | Not more than 0. Set a positive cost, or leave it out.                                            |
| `limits.month`         | Not more than 0. Set a positive cost, or leave it out.                                            |
| `step.id`              | A bad id. Use 1 to 24 of `a` to `z`, `0` to `9` and `-`, and never `asked`.                       |
| `step.duplicate`       | Two steps share an id. Rename one, and the references to it.                                      |
| `step.do`              | A step does not say what to do. Write it.                                                         |
| `step.run`             | An algorithm has no `run`, or another step has one. Move the command to an algorithm's step.      |
| `step.plan`            | A plan step names no plan, or another step names one. Fix `by` or `plan`.                         |
| `step.agent`           | A step no agent does has `agent`, `model` or `tools`. Remove them, or make it an agent's step.    |
| `step.on_fail`         | `on_fail` on a step that is not an algorithm. Remove it.                                          |
| `proof.missing`        | An agent's step has no proof. Add one: a command or needs first.                                  |
| `proof.misplaced`      | A person's or a plan's step carries a proof. Remove it.                                           |
| `proof.count`          | More than 8 proofs. Keep the 8 that matter most.                                                  |
| `proof.algorithm`      | An algorithm's proof has neither `run` nor `needs`, or both. Keep exactly one.                    |
| `proof.agent`          | An agent's proof has no `check`. Say what to look for.                                            |
| `proof.same_agent`     | The step's agent judges its own work. Name another agent, or leave the proof's `agent` out.       |
| `proof.fields`         | A proof has a field of another kind, such as `ask` on an agent's proof. Remove it.                |
| `need.path`            | A need's path is blank or leaves the folder. Use a path inside it, without `/`, `\`, `C:` or `..` at its start or as a part. |
| `need.at_least`        | `at_least` is 0. Use 1 or more, or leave it out.                                                  |
| `need.files`           | A need of names does not say which files. Add `files`, a pattern.                                 |
| `need.headings`        | A need of headings names no heading. Add at least one, not blank.                                 |
| `reference.unknown`    | `{{name}}` names neither `asked` nor a step. Fix the id.                                          |
| `reference.not_before` | `{{id}}` names its own step or a later one in `do` or `run`. Name an earlier step, or move it to a proof. |

A runner may tell more problems of its own, such as an agent, model or plan it does not have.
