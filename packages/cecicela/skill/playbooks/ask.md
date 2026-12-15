# Questions

Every question names one Recommended option, the default, and gives the user 2 minutes to answer. Say both in the question, and the UTC minute you asked (`asked 14:02Z`).

Wait 2 minutes. If the user does nothing in that time, the Recommended option is the answer. Apply it, say `no answer in 2 minutes: <option>`, and go on. An answer the user gives is the answer, including one that arrives after the 2 minutes. Ask the question once.

An unattended run, where nobody can answer, does not wait. It uses that skill's unattended defaults. Those defaults are separate from the Recommended options.

Some questions have no safe option: a missing error, a price, or a fact the skill forbids inventing. Those name no Recommended option. On no action, leave the gap as the skill already says.

- Feedback, on silence: carry on and record nothing. Say `no answer in 2 minutes: carry on`.
- The optimizer, on silence: do not run either prompt. Say `no answer in 2 minutes: not run`.
- A missing trouble input, on silence: go on with the gap named. Say `no answer in 2 minutes: gap stays open`.
- A cela question only the user can answer, on silence: `T note blocker` and stop. Say `no answer in 2 minutes: blocked`. In chat, end `REVIEW: cannot tell` and name what to paste.
