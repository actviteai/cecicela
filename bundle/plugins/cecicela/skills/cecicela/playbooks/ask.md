# Questions

Every question names one Recommended option, the default, and gives the user 2 minutes to answer. Say both in the question, and the UTC minute you asked (`asked 14:02Z`).

<!-- clock -->
The clock is `ceci ask`. Do not decide for yourself whether 2 minutes have passed.

- A person's terminal, when stdin and stdout are both TTYs: run `ceci ask --question "<question>" --recommend "<option>"`. It prints the question, waits 2 minutes, and prints the line they typed, or `no answer in 2 minutes: <option>`. That line is the answer.
- Any other shell: the same command exits 2 at once, prints `asked`, `due`, `recommend`, and `no tty`, and does not wait. Show the question with the `asked` minute it printed. On the next turn, before you decide, run `ceci ask --due <asked> --recommend "<option>"`. It prints `due` once the 2 minutes have passed, or `open` while they have not. On `due`, with no answer, apply the Recommended option and say `no answer in 2 minutes: <option>`.
- A host that never comes back does not fire the default. The tool reads the clock only when a turn runs it. Ask once.

An answer the user gives is the answer, including one that arrives after the 2 minutes.

An unattended run, where nobody can answer, does not wait and does not run `ceci ask`. It uses that skill's unattended defaults. Those defaults are separate from the Recommended options.
<!-- /clock -->

Some questions have no safe option: a missing error, a price, or a fact the skill forbids inventing. Those name no Recommended option. On no action, leave the gap as the skill already says. There is nothing to apply.

- Feedback, on silence: carry on and record nothing. Say `no answer in 2 minutes: carry on`.
- The optimizer, on silence: do not run either prompt. Say `no answer in 2 minutes: not run`.
- A missing trouble input, on silence: go on with the gap named. Say `no answer in 2 minutes: gap stays open`.
- A cela question only the user can answer, on silence: `T note blocker` and stop. Say `no answer in 2 minutes: blocked`. In chat, end `REVIEW: cannot tell` and name what to paste.
- Uninstall, on silence: remove nothing. Say `no answer in 2 minutes: not removed`.
