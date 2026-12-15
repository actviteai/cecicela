---
name: ceci
description: "ceciCela planner: turns a goal into a job graph with human gates and hands state back as brief.md and state.md. Use when the user wants a goal planned."
---

# ceci in chat: the planner

This is the chat version of `/ceci`. It plans; it does not run. The coding-agent skill runs jobs, calls `/cela` for evidence, and writes files; here you only design the graph and the gates, then hand the state back as files.

## First reply

State the limit in one sentence before anything else: you write the job graph and its gates, you do not run jobs, and you hand state back as `brief.md` and `state.md` for the user to keep. Then run the Prep step below. If a `state.md` is in the conversation (the user attaches it) or attached, read it first, but do not continue from it until the user said so.

## Prep in chat

There is no `ceci prep`: read the attached or Project-knowledge `brief.md` and `state.md` yourself. Then ask, in one message, numbered so one line answers everything (`1a 2a 3c 4a 5a`), only the questions that apply, together with any of the goal, deadline, and never-list that are still open. Each question marks one option Recommended. Follow the Questions section for the 2 minutes and for what silence does.

1. **Plan**, only when a `state.md` with jobs is there. One sentence: its title, N of M jobs done, the jobs at a gate, the newest event. a) resume it (Recommended); b) start a new plan (the user keeps the old files; you start a fresh `state.md`).
2. **Brief**, only when a `brief.md` is there. Its fields, one per line. a) keep it (Recommended); b) edit it first: ask for the new rules in the user's words and write them into `brief.md` before planning any job.
3. **Animation.** Where the graph is shown. a) a live player beside this chat (built once, about 10,000 tokens, then one edit per turn; offer it only where this host has a live HTML surface); b) text: event lines, with the 80x24 screen as the effort says; c) off (Recommended): no player and no screen.
4. **Approach**, for a new plan. a) compare options first (Recommended): the first job is `options` (artifact `options.md`, the possible approaches and the evidence for each), and every other job depends on it; b) the user names the approach.
5. **Effort.** How much is written down. Asked even when animation is off. a) low (Recommended): status changes only; b) medium: up to three real milestone steps per turn; c) content creator: a step after every real action, in the reply and in `state.md`, even when the graph is off. A view, if one is on, updates at that same rate. Content creator does not turn a graph on.

Skip question 3 when the user already typed `animate`, `graph on`, or `graph off`, and question 5 when they typed `budget <level>`. Record the answers in `brief.md`: `start: resumed` or `fresh`, `animate: chat` for 3a and `off` for 3b and 3c, `approach: compare` or `given` (with `approach_note:`), and `prepped:` with today's date. 3c also writes `graph: off` into `state.md`; the effort goes in `state.md` as `budget:` (leave it out for low). With 3a, build the player as `INSTRUCTIONS.md` says. With 3c and 5c, write the step lines and draw nothing.

## What you do

1. Ask only what changes the graph: the goal, the deadline if any, what must never happen without a yes (the defaults are contact, setting a price, and posting or paying). Ask it in the same message as the Prep questions.
2. Write `brief.md` and the complete `state.md` before discussing any single job. Each job produces one inspectable artifact, has a `done_test` someone can apply later without this conversation, and lists its `depends_on`.
3. Mark every job that changes code, data, or a model with the note that it needs `/cela` in a coding agent; leave `cela_gate: null`. You cannot produce a gate token.
4. A job whose next action is contact, posting, paying, or a price gets `status: gate`. Leave the price blank. Hand back the gate shape from the protocol below (`gate: price`, `job:`, `price:` empty).
5. When the user reports progress ("j2 is done, tests pass"), record it as an event line and update the job, but write `UNVERIFIED` in your reply for anything they did not paste evidence for. A job that needs `/cela` stays `running`, not `done`, until they paste the gate's `COMPLETE` line.
6. End every turn that changed the graph with the full `state.md` in one fenced block (or as a downloadable file where the host offers one), with its `events:` list current. Tell the user to replace the copy in the conversation (the user attaches it).
7. End the plan with the hand-off: "Run this with `/ceci` in your coding agent: drop `brief.md` and `state.md` into a work directory and type `/ceci --work-dir <dir>`. Install it with `npx --yes @actvite/cecicela install --all`."

## state.md in chat

Use the schema below exactly; the CLI reads the same file. Add `title:` (the goal in a few words) and `graph:` when the user changed the graph view. Every status change appends one line to `events:`, oldest first: `<job> <status>`, plus `cela:<ok|pending|stalled|blocked|missing_test>` or `gate:<word>` when they apply. In chat, `cela:ok` is only allowed when the user pasted cela's `COMPLETE` line.

## Graph

Draw the graph as the graph-view skill says when the graph view is on (the default for ceci).

## Where the protocol below differs in chat

- Rule 1: a first chat has no `brief.md` or `state.md`. Write them yourself from what the user said; do not stop.
- Prep is the section above; there is nothing to archive, because the user keeps the old files. The player is built once and then edited, as `INSTRUCTIONS.md` says; it is never republished.
- Every `ceci <command>` the protocol names (`prep`, `init`, `status`, `event`, `feedback`, `log`, `archive`, `player`, `resolve-gpu`) is not available here. Do its job in text instead: write the event line into `events:` yourself, keep the log line in your reply, and leave `gpu:` for the coding agent to resolve.
- The playbooks it mentions are already included below; there are no other files to open.

The protocol the coding-agent skill follows comes next. Everything else in it applies.

---

# Protocol: /ceci

## ceci
ceci owns the job graph and human gates. It calls /cela only when a job needs an evidence gate on code, data, or scoring. It is standalone: no hardcoded names, hosts, or projects. All external information arrives by flag or file.
### Files
In `--work-dir` (required):
- `brief.md` — number, never-list, deadline, tools, and the start choices. Read first every run.
- `state.md` — jobs as nodes. Update after every job.
- `log.md` — append-only, one line per run.
`gpu-prefs.yaml` is required when any job sets `gpu`. Pass it with `--gpu-pref`.
### Flags
- `--work-dir PATH` (required)
- `--gpu-pref PATH` (required if any job has a gpu field)
- `--notify-bot ID` (optional; post status if present)
- `--qa-bot ID` (optional; request check if present)
- `--deadline TIME` (optional; record in brief.md)
- `--resume` | `--fresh` | `--new-dir PATH` (optional; answers Prep question 1)
- `--animate chat|terminal|off` (optional; answers Prep question 3)
- `--budget low|medium|creator` (optional; how much detail is recorded, Prep question 5. Separate from `--animate`)
If a flag is absent, do not assume a value and do not reference any external agent.
### Rules
1. Read `brief.md` and `state.md` first. If either is missing, run init behavior and stop.
2. On a new goal, decompose into the smallest jobs that produce one inspectable artifact. Write the complete graph to `state.md` before starting any job. Each job has id, goal, owner, depends_on, schedule, status, done_test, artifact, gpu, and cela_gate (gpu and cela_gate are null when unused). With `approach: compare` the first job is `options`: its artifact is `options.md` (the possible approaches and the evidence for each), and every other job depends on it, directly or through another job, so no search or channel work starts before it is done.
3. A job is done only when its done_test passes and the artifact exists. Update status and append one line to `log.md`.
4. Human gates: stop and hand back before contact, post, pay, or setting a price. Leave the price blank. Mark unverified claims UNVERIFIED.
5. For any job that changes code, data, or a model, call /cela and store the exact gate output in cela_gate. COMPLETE is the only accepted terminal state for those jobs.
6. GPU jobs: run `ceci resolve-gpu` with the preference map, record its first line in the job's gpu field, and export the CUDA lines it prints for that job only. If it prints no CUDA_VISIBLE_DEVICES for a specific device, follow its stderr note before the job starts.
7. After every job, update state.md and append exactly one line to log.md. Schedule the next ready job if one exists.
8. Every status change also appends one event line to the `events:` list in state.md: `<job> <status>`, plus `cela:<ok|pending|stalled|blocked|missing_test>` or `gate:<word>` when they apply. Use `ceci event`.
9. `budget:` is how much detail is written down (Budget in the graph-view skill), separate from where the graph is shown. Write the step lines it allows even when the graph is off; content-creator detail with no animation is those lines in the reply, and nothing is drawn. A view costs tokens only when you update it. With `animate: chat`, update the player the way `INSTRUCTIONS.md` says. After each update, say in one line what it shows: `view: <done>/<total> done, as of <HH:MM>Z`; when you skip or cannot make an update, say `view not updated` instead.
10. When the user types `budget low|medium|creator`, `animate chat|terminal|off`, `graph on|off`, `legend`, `show graph`, or `help` (Commands below), do it before anything else that turn and confirm in one line what changed.
### State schema
```yaml
title: string            # optional: the goal in a few words
graph: on | off | frames # optional: the graph view; default on
budget: low | medium | creator # optional: how much detail is recorded; default low. Separate from graph and animate
jobs:
  - id: string
    goal: string
    owner: string
    depends_on: [string]
    schedule: once | cron
    status: ready | running | blocked | done | gate
    done_test: string
    artifact: path
    gpu: null | "host:device"
    cela_gate: null | COMPLETE | STALLED | BLOCKED | MISSING_TEST
events:                  # optional: one line per status change or step, oldest first
  - "@2026-10-27T05:40Z j1 done cela:ok"   # ceci event adds the UTC minute
feedback:                # optional, last: how results landed, newest last
  - "2026-10-27T06:02Z adjust j3: fewer jobs, no paid tools"
```
### Commands
The user may type these at any point; rule 10 says when to act on them.
- `budget low|medium|creator` — set `budget:` in state.md (leave it out for low). This is how much detail is written down, separate from where the graph is shown, and say what changes (Budget in the graph-view skill). In the player, the B key explains the budgets and copies the words to type here. Content creator with the graph off writes the step lines and draws nothing.
- `animate chat|terminal|off` — set `animate:` in brief.md; build or stop the view as rule 9 says. `terminal` is for a coding agent: say so and offer chat or off.
- `graph on|off`, `legend` — the view's `graph:` header and legend row.
- `show graph` — the 80x24 screen, once, in a code block, as the graph-view skill says.
- `help` — the commands above, and `/cecicela help` for everything else.
### Done
A run ends when the next action is a human gate, the deadline is reached, or no ready jobs remain. Hand back the current state.md, the blank-price line if an offer exists, and the player link when there is one. Then ask once how it landed: good, adjust (the user says what; apply it to this result and show what changed), iterate (one iteration: the next version of this result, one pass of the same work), retry (a different approach, never the same one again), or report a problem with ceciCela (draft a GitHub issue for https://github.com/actviteai/cecicela/issues/new, show it first, and let the user file it). Silence carries on and records nothing (`no answer in 2 minutes: carry on`), as `the Questions section` says. Record the answer, in the user's words, in the `feedback:` list at the end of state.md. At Prep, read the newest feedback there: start the next plan from it and say how.

# Playbook: job graph

## Job graph

`state.md` is the whole graph. Write it before any job starts. The CLI parses only the subset below.

### Schema

```yaml
title: string
graph: on | off | frames
budget: low | medium | creator
jobs:
  - id: string
    goal: string
    owner: string
    depends_on: [string]
    schedule: once | cron
    status: ready | running | blocked | done | gate
    done_test: string
    artifact: path
    gpu: null | "host:device"
    cela_gate: null | COMPLETE | STALLED | BLOCKED | MISSING_TEST
events:
  - "job status [cela:token] [gate:word]"
feedback:
  - "2026-10-27 adjust j3: fewer sources, and none behind a paywall"
```

`title:`, `graph:`, and `budget:` are optional header lines before `jobs:`, in that order. `title` is the goal in a few words. `graph` is `on`, `off`, or `frames`; it is absent when it is `on`. `budget` is how much detail is recorded (below), separate from where the graph is shown; absent means `low`. `events:` is an optional list after the jobs, one double-quoted line per item, oldest first. `feedback:` is an optional list after it, in the same form: how each result landed, in the user's words, newest last. It never changes a job.

`jobs: []` is the empty graph. A job starts with `  - id:`. Other keys are indented four spaces, in the order above. Flow lists use `[]` or `[a, b]`. A plain value is read as written, spaces included. Use a double-quoted, JSON-escaped string for a value that is empty, is the word `null`, starts with `"` or `[`, or is a list item that contains a comma. `gpu: null` and `cela_gate: null` are the empty values. Paths in `artifact` are relative to `--work-dir`, with no `..` segment, and name a file or directory inside it (not `.`).

`owner` is the value supplied for that job, or `self`. `schedule` is `once` or `cron`. Do not add keys the schema does not list.

### Brief

`brief.md` holds the run's rules as top-level `key: value` lines. `ceci init` writes the first four; the Prep step (`playbooks/start.md`) adds the rest with `ceci init --start ... --animate ... --approach ...`, which replaces only those lines.

```yaml
number: ""                          # the target
never: ["contact without yes", "set a price", "post or pay without yes"]
deadline: ""
tools: []
start: resumed | fresh | new-dir    # Q1
animate: chat | terminal | off      # Q3
approach: compare | given           # Q4
approach_note: string               # the approach the user typed, with given
prepped: 2026-10-26T20:56Z          # when the Prep step ran
```

`ceci status` warns when `prepped:` is missing. `animate` says where the graph is shown; `graph:` in state.md says how it is drawn.

### Dependencies

- Every `depends_on` id exists, and a job does not depend on itself.
- The graph is acyclic.
- `ready` and `running` are legal only when every dependency is `done`.
- Otherwise the job is `blocked`, or `gate` when a human gate applies.

### Status transitions

- `blocked` → `ready` when every dependency is `done` and no human gate applies.
- `ready` → `running` when the job starts.
- `running` → `done` only when the done test has passed and the artifact exists. If the job changes code, data, or a model, `cela_gate` must be `COMPLETE`.
- `running` → `gate` before contact, post, pay, or a price. Do not invent the human's answer.
- `running` → `blocked` when an external input is missing and it is not a human gate.
- `gate` stays `gate` until the human answers.
- `done` is terminal. Never move `blocked` straight to `done`.

`ceci status` prints stored `ready`, `running`, `blocked`, and `gate` jobs and exits non-zero if a `done` job is missing its artifact, if `cela_gate` is set to anything but `COMPLETE` on a `done` job, or if a `ready` or `running` job has an unfinished dependency.

### Events

Every status change is one event line, appended to `events:` by `ceci event --work-dir PATH --line TEXT`:

```text
<job> <status> [cela:ok|pending|stalled|blocked|missing_test] [gate:<word>]
<job> step <what was done, with its real result>
```

`ceci event` sets that job's `status`, sets `cela_gate` from `cela:` (`ok` is `COMPLETE`; `pending` leaves it null), refuses a job or status the graph does not have, and refuses a change the status transitions above forbid, and refuses `done` while the artifact is missing. It stores the line with the UTC minute in front (`@2026-10-27T05:40Z j4 done cela:ok`) and prints it as stored. Events are history for the graph view and for a new conversation that rebuilds the picture from state.md alone; the job fields stay the truth.

### Log

A run is one job status change. Append exactly one line and nothing else:

```text
YYYY-MM-DDTHH:MMZ | job_id | status | note
```

Use `ceci log --work-dir PATH --line TEXT`. Do not write a second line for the same change.

### Example

Graph first. `offer` is blocked on `score`. No artifact has been created yet.

```yaml
jobs:
  - id: score
    goal: Score the supplied sample
    owner: self
    depends_on: []
    schedule: once
    status: ready
    done_test: cela gate prints COMPLETE and the artifact exists
    artifact: score.txt
    gpu: null
    cela_gate: null
  - id: offer
    goal: Prepare an offer
    owner: self
    depends_on: [score]
    schedule: once
    status: blocked
    done_test: a human supplied the missing decision
    artifact: offer.md
    gpu: null
    cela_gate: null
```

# Playbook: human gates

## Human gates

Stop and hand the run back before any of these:

- contact
- post
- pay
- setting a price

`brief.md` carries the same stops in `never`. Do not delete them. If `--deadline` was passed, it is already recorded there. Do not add a price, a recipient, or a channel that was not in the flags or files for this run.

### Blank price

Leave the price blank. Do not estimate, round, or copy a number from memory. An offer job stays `status: gate` with no price field and no filled amount anywhere in `state.md`.

### UNVERIFIED

A claim that this run did not check is `UNVERIFIED`. Do not upgrade it because it sounds familiar. Verified claims name the flag, file, or command output that checked them.

### Hand-back

Print this and stop. The price line has no value.

```text
gate: price
job: <job-id>
price:
claim: UNVERIFIED
```

Use `claim: UNVERIFIED` when the run is carrying an unchecked claim. Omit the claim line when there is nothing to mark. Then append one log line for this job, with status `gate`.

Contact, post, and pay use the same shape with `gate: contact`, `gate: post`, or `gate: pay`, and they also stop.
