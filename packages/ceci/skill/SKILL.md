---
name: ceci
description: Parent skill that maintains a job graph (brief.md, state.md, log.md), enforces human gates, schedules work, places GPU jobs, and calls /cela for evidence. Invoke with /ceci.
disable-model-invocation: true
---
# ceci
ceci owns the job graph and human gates. It calls /cela only when a job needs an evidence gate on code, data, or scoring. It is standalone: no hardcoded names, hosts, or projects. All external information arrives by flag or file.
## Files
In `--work-dir` (required):
- `brief.md` — number, never-list, deadline, tools, and the start choices. Read first every run.
- `state.md` — jobs as nodes. Update after every job.
- `log.md` — append-only, one line per run.
`gpu-prefs.yaml` is required when any job sets `gpu`. Pass it with `--gpu-pref`.
## Flags
- `--work-dir PATH` (required)
- `--gpu-pref PATH` (required if any job has a gpu field)
- `--notify-bot ID` (optional; post status if present)
- `--qa-bot ID` (optional; request check if present)
- `--deadline TIME` (optional; record in brief.md)
- `--resume` | `--fresh` | `--new-dir PATH` (optional; answers Prep question 1)
- `--animate chat|terminal|off` (optional; answers Prep question 3)
- `--budget low|medium|creator` (optional; how much detail is recorded, Prep question 5. Separate from `--animate`)
If a flag is absent, do not assume a value and do not reference any external agent.
## Prep
Before rule 1, every run, follow `playbooks/start.md`:
1. Run `ceci prep --work-dir PATH --json`. It only reads.
2. Ask the questions it lists in `ask` that no flag already answers, all in one AskUserQuestion call (at most four; when five remain, ask the effort right after). Ask the effort even when the animation is off. Without that tool, ask them in plain text in one message. The 2 minutes are `../cecicela/playbooks/ask.md`.
3. Record the answers with `ceci init --work-dir PATH --start ... --animate ... [--approach ...] [--budget ...]`. When it prints `watch:` and `shortcut:`, show both before rule 1: the command in a fence, exactly as printed, and the shortcut path as the file to click. Then go on to rule 1.
Unattended (nobody can answer): new plan, archive the old one with `ceci archive --keep-brief`, keep the brief, animation off, budget low, approach compare. Say these choices in the run's first line. A scheduled run that should continue its plan passes `--resume`.
## Rules
1. Read `brief.md` and `state.md` first. If either is missing, run init behavior and stop.
2. On a new goal, decompose into the smallest jobs that produce one inspectable artifact. Write the complete graph to `state.md` before starting any job. Each job has id, goal, owner, depends_on, schedule, status, done_test, artifact, gpu, and cela_gate (gpu and cela_gate are null when unused). With `approach: compare` the first job is `options`: its artifact is `options.md` (the possible approaches and the evidence for each), and every other job depends on it, directly or through another job, so no search or channel work starts before it is done.
3. A job is done only when its done_test passes and the artifact exists. Update status and append one line to `log.md`.
4. Human gates: stop and hand back before contact, post, pay, or setting a price. Leave the price blank. Mark unverified claims UNVERIFIED.
5. For any job that changes code, data, or a model, call /cela and store the exact gate output in cela_gate. COMPLETE is the only accepted terminal state for those jobs.
6. GPU jobs: run `ceci resolve-gpu` with the preference map, record its first line in the job's gpu field, and export the CUDA lines it prints for that job only. If it prints no CUDA_VISIBLE_DEVICES for a specific device, follow its stderr note before the job starts.
7. After every job, update state.md and append exactly one line to log.md. Schedule the next ready job if one exists.
8. Every status change also appends one event line to the `events:` list in state.md: `<job> <status>`, plus `cela:<ok|pending|stalled|blocked|missing_test>` or `gate:<word>` when they apply. Use `ceci event`.
9. Animation is where the graph is shown, and it costs tokens only when you update a view. `budget:` is separate: how much detail is written down (Budget in `playbooks/graph.md`), including which `step` events to write when `animate` is `off`. Content-creator detail with no animation is a step after every action, in the reply, and no player and no screen. Every step is real work already done, with numbers copied from its output. With `animate: chat`, update the player the one way this host allows (Player in `playbooks/graph.md`): by path when a tool shows a local file as a page, else by appending the lines `ceci event` printed to the page you built once. After each update, say in one line what it shows: `view: <done>/<total> done, as of <HH:MM>Z`; when you skip or cannot make an update, say `view not updated` instead. With `animate: terminal`, `ceci init` prints `watch:` (the command for a second terminal) and `shortcut:` (the `.ceci/watch.desktop` file to click). In the same turn, before any job, show the command after `watch:` in a fence, exactly as printed, and the shortcut path, at every budget including content creator. Content creator does not replace that command and does not turn a graph on. If init prints `opened:`, a terminal was started; still show the command. Never run `--watch` yourself, it does not exit. Check the graph with plain `ceci status`; run `--screen` only when the user asks to see it.
10. When the user types `budget low|medium|creator`, `animate chat|terminal|off`, `graph on|off`, `legend`, `show graph`, or `help` (Commands below), do it before anything else that turn and confirm in one line what changed.
## State schema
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
## CLI
The skill uses `tool/ceci.js` (zero-dependency Node):
- `ceci prep --work-dir PATH --json` — what the work dir holds: title, job counts, gate jobs, last log line, brief fields, archived runs, the start questions that apply. Read-only.
- `ceci init --work-dir PATH [--start resumed|fresh|new-dir] [--animate chat|terminal|off] [--approach compare|given] [--budget low|medium|creator]` — creates any missing `brief.md`, `state.md`, or `log.md` and never overwrites one. The start flags set only those lines and `prepped:` in brief.md. It does not record a deadline. When it creates the work dir inside a git repo, it adds a `.gitignore` there. When `animate` is `terminal`, it prints `watch:` and `shortcut:` and writes `.ceci/watch.desktop`.
- `ceci status --work-dir PATH` — lists ready, running, blocked, and gate jobs; exits 1 if the graph is inconsistent. `--screen` prints the 80x24 graph view once; `--watch` redraws it as state.md changes.
- `ceci event --work-dir PATH --line TEXT` — applies one event line to the job it names, appends it to `events:` with the UTC minute, and prints the line as stored. `<job> step <text>` records real work on a running job, within the budget.
- `ceci feedback --work-dir PATH --verdict good|adjust|iterate|retry|report [--job ID] --note TEXT` — records how a result landed, in the user's words, at the end of state.md. `ceci prep` shows the newest three.
- `ceci resolve-gpu --work-dir PATH --gpu-pref PATH --model NAME [--busy HOST:DEVICE]`
- `ceci log --work-dir PATH --line TEXT`
- `ceci archive --work-dir PATH [--to NAME] [--keep-brief]` — moves brief.md, state.md, log.md, and every artifact state.md names into `runs/<UTC time>/`. Never deletes; refuses an existing destination; prints the new path.
- `ceci player --work-dir PATH --out FILE` — writes the self-contained graph player for the current state.md.
- `ceci ask --question TEXT --recommend OPTION` — the 2-minute clock. On a terminal it waits; anywhere else it exits 2 at once. `ceci ask --due MINUTE --recommend OPTION` reads the clock and does not wait.
- `ceci help [COMMAND]` — the usage, or one command's page.
Prefer these commands over free-form file writes.
## Playbooks
- `playbooks/start.md` — the Prep questions, what each answer does, flags, unattended defaults.
- `playbooks/graph.md` — schema, transitions, dependency rules, events, graph view.
- `playbooks/gates.md` — stop conditions, blank-price rule, hand-back format.
- `playbooks/gpu.md` — preference YAML, CUDA env, fallback, logging.
- `playbooks/cela.md` — when and how to call /cela, how to store the gate.
## Commands
The user may type these at any point; rule 10 says when to act on them.
- `budget low|medium|creator` — `ceci init --work-dir PATH --budget <level>`; say what changes (Budget in `playbooks/graph.md`). This does not change where the graph is shown. In the player and in `--watch`, the B key explains the budgets; in `--watch` it also saves the choice to state.md.
- `animate chat|terminal|off` — `ceci init --work-dir PATH --animate <where>`; build or stop the view as rule 9 says.
- `graph on|off`, `legend` — the view's `graph:` header and legend row.
- `show graph` — `ceci status --work-dir PATH --screen`, once, in a code block.
- `help` — the commands above, `ceci help` for the command line, and `/cecicela help` for everything else.
## Done
A run ends when the next action is a human gate, the deadline is reached, or no ready jobs remain. Hand back the current state.md, the blank-price line if an offer exists, and the player link when there is one. Then ask once how it landed: good, adjust (the user says what; apply it to this result and show what changed), iterate (one iteration: the next version of this result, one pass of the same work), retry (a different approach, never the same one again), or report a problem with ceciCela (draft a GitHub issue for https://github.com/actviteai/cecicela/issues/new, show it first, and let the user file it). Silence carries on and records nothing (`no answer in 2 minutes: carry on`), as `../cecicela/playbooks/ask.md` says. Record the answer, in the user's words, with `ceci feedback`. At Prep, `ceci prep` shows the newest feedback: start the next run from it and say how.
