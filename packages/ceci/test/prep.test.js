'use strict';

const assert = require('assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const vm = require('vm');

const CLI = path.join(__dirname, '..', 'skill', 'tool', 'ceci.js');

function run(args, env) {
  return spawnSync(process.execPath, [CLI, ...args], {
    encoding: 'utf8',
    env: { ...process.env, CECICELA_OPEN_WATCH: '0', ...env },
  });
}

function tmp() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ceci-prep-'));
}

/** Every file under dir, relative, with its bytes: what "nothing was written or deleted" compares. */
function snapshot(dir) {
  const out = {};
  (function walk(rel) {
    for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
      const child = path.join(rel, entry.name);
      if (entry.isDirectory()) walk(child);
      else out[child.split(path.sep).join('/')] = fs.readFileSync(path.join(dir, child), 'utf8');
    }
  }('.'));
  return out;
}

const PLAN = [
  'title: "50k CAD a month of new business"',
  'jobs:',
  ...[
    ['options', 'done', '[]', 'options.md'],
    ['leads', 'done', '[options]', 'out/leads.csv'],
    ['pitch', 'done', '[options]', 'pitch.md'],
    ['price', 'gate', '[pitch]', 'offer.md'],
    ['contact', 'gate', '[leads, pitch]', 'out/outreach.md'],
  ].flatMap(([id, status, deps, artifact]) => [
    `  - id: ${id}`,
    `    goal: ${id} job`,
    '    owner: self',
    `    depends_on: ${deps}`,
    '    schedule: once',
    `    status: ${status}`,
    '    done_test: the artifact exists',
    `    artifact: ${artifact}`,
    '    gpu: null',
    '    cela_gate: null',
  ]),
  'events:',
  '  - "options done"',
  '  - "leads done"',
  '  - "pitch done"',
  '  - "price gate gate:price"',
  '  - "contact gate gate:contact"',
  '',
].join('\n');

/** A work dir holding PLAN: brief, state, log, and the done jobs' artifacts. */
function plan() {
  const dir = tmp();
  assert.equal(run(['init', '--work-dir', dir]).status, 0);
  fs.writeFileSync(path.join(dir, 'state.md'), PLAN);
  fs.writeFileSync(path.join(dir, 'log.md'), '2026-10-26T20:56Z | contact | gate | waiting on a yes\n');
  fs.mkdirSync(path.join(dir, 'out'));
  fs.writeFileSync(path.join(dir, 'options.md'), 'options\n');
  fs.writeFileSync(path.join(dir, 'out', 'leads.csv'), 'a,b\n');
  fs.writeFileSync(path.join(dir, 'pitch.md'), 'pitch\n');
  fs.writeFileSync(path.join(dir, 'notes.txt'), 'not part of the plan\n');
  return dir;
}

test('prep on an empty folder reports nothing found and writes nothing', () => {
  const dir = tmp();
  const res = run(['prep', '--work-dir', dir, '--json']);
  assert.equal(res.status, 0, res.stderr);
  const report = JSON.parse(res.stdout);
  assert.equal(report.found, false);
  assert.equal(report.brief, null);
  assert.equal(report.state, null);
  assert.equal(report.log, null);
  assert.deepEqual(report.ask, ['animate', 'approach', 'budget']);
  assert.match(report.summary, /^Nothing in /);
  assert.deepEqual(fs.readdirSync(dir), []);
  const missing = path.join(dir, 'not-yet');
  assert.equal(run(['prep', '--work-dir', missing]).status, 0);
  assert.equal(fs.existsSync(missing), false, 'prep does not create the work dir');
});

test('prep on an existing plan reports the right counts and gate jobs, and changes nothing', () => {
  const dir = plan();
  const before = snapshot(dir);
  const report = JSON.parse(run(['prep', '--work-dir', dir, '--json']).stdout);
  assert.equal(report.found, true);
  assert.equal(report.state.title, '50k CAD a month of new business');
  assert.equal(report.state.jobs, 5);
  assert.deepEqual(report.state.counts, { ready: 0, running: 0, blocked: 0, done: 3, gate: 2 });
  assert.deepEqual(report.state.gates.map((g) => [g.id, g.gate]), [['price', 'price'], ['contact', 'contact']]);
  assert.equal(report.log.last, '2026-10-26T20:56Z | contact | gate | waiting on a yes');
  assert.deepEqual(report.brief.fields.never, ['contact without yes', 'set a price', 'post or pay without yes']);
  assert.equal(report.brief.prepped, null);
  assert.deepEqual(report.ask, ['plan', 'brief', 'animate', 'approach', 'budget']);
  assert.equal(report.state.budget, 'low', 'no budget: line means low');
  assert.match(report.summary, /: 50k CAD a month of new business — 3 of 5 jobs done, 2 waiting on you \(price, contact\), last change \d{4}-\d\d-\d\d\.$/);
  const text = run(['prep', '--work-dir', dir]);
  assert.equal(text.status, 0);
  assert.match(text.stdout, /3 of 5 jobs done/);
  assert.deepEqual(snapshot(dir), before);
});

test('archive moves every listed file, deletes nothing, and refuses an existing destination', () => {
  const dir = plan();
  const before = snapshot(dir);
  const res = run(['archive', '--work-dir', dir, '--to', 'first']);
  assert.equal(res.status, 0, res.stderr);
  const dest = path.join(dir, 'runs', 'first');
  assert.equal(res.stdout, `${dest}\n`);
  const after = snapshot(dir);
  const moved = ['brief.md', 'state.md', 'log.md', 'options.md', 'out/leads.csv', 'pitch.md'];
  for (const rel of moved) {
    assert.equal(after[`runs/first/${rel}`], before[rel], rel);
    assert.equal(rel in after, false, `${rel} left the work dir`);
  }
  assert.equal(after['notes.txt'], before['notes.txt'], 'a file the plan does not name stays');
  assert.equal(Object.keys(after).length, Object.keys(before).length, 'no file was deleted or added');
  // A new plan, then a second archive into the same name: refused, nothing moves.
  assert.equal(run(['init', '--work-dir', dir]).status, 0);
  const again = snapshot(dir);
  const refused = run(['archive', '--work-dir', dir, '--to', 'first']);
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /refusing to archive into .*first.*: it exists/);
  assert.deepEqual(snapshot(dir), again);
  assert.equal(run(['archive', '--work-dir', dir, '--to', '../out']).status, 2, '--to is one folder name');
});

test('archive with no name uses the UTC time, and --keep-brief leaves the brief in place', () => {
  const dir = plan();
  const brief = fs.readFileSync(path.join(dir, 'brief.md'), 'utf8');
  const res = run(['archive', '--work-dir', dir, '--keep-brief']);
  assert.equal(res.status, 0, res.stderr);
  assert.match(path.basename(res.stdout.trim()), /^\d{4}-\d\d-\d\dT\d{6}Z$/);
  assert.equal(fs.readFileSync(path.join(dir, 'brief.md'), 'utf8'), brief);
  assert.equal(fs.readFileSync(path.join(res.stdout.trim(), 'brief.md'), 'utf8'), brief);
  assert.equal(fs.existsSync(path.join(dir, 'state.md')), false);
});

test('player output contains the inlined state and renders the same frame as status --screen', () => {
  const dir = plan();
  const out = path.join(dir, 'graph-player.html');
  const res = run(['player', '--work-dir', dir, '--out', out]);
  assert.equal(res.status, 0, res.stderr);
  const html = fs.readFileSync(out, 'utf8');
  assert.ok(html.includes(JSON.stringify(PLAN.slice(0, PLAN.indexOf('events:')))), 'state.md is inlined');
  assert.ok(html.includes('  "contact gate gate:contact",\n  // append new event lines above this one'), 'events are the EVENTS array');
  assert.doesNotMatch(html, /https?:\/\//, 'the page requests nothing');
  assert.doesNotMatch(html, /@@(TUI|STATE|EVENTS)@@/);
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const el = { innerHTML: '', addEventListener() {}, getAttribute() { return ''; } };
  const context = { document: { getElementById: () => el, querySelectorAll: () => [], addEventListener() {}, documentElement: { setAttribute() {} } }, setTimeout: () => 0, JSON, Math, Object, Array };
  context.window = context;
  context.self = context;
  vm.createContext(context);
  for (const code of scripts) vm.runInContext(code, context);
  for (const tick of [0, 1, 3]) {
    const cli = run(['status', '--work-dir', dir, '--screen', '--tick', String(tick)]);
    assert.equal(cli.status, 0, cli.stderr);
    context.typed = null;
    context.tick = tick;
    assert.equal(`${vm.runInContext('screen()', context).lines.join('\n')}\n`, cli.stdout, `tick ${tick}`);
  }
  assert.match(el.innerHTML, /50k CAD a month of new business/);
});

test('init --animate terminal --budget creator prints a paste command and a clickable shortcut', () => {
  const dir = path.join(tmp(), 'my work');
  const res = run(['init', '--work-dir', dir, '--start', 'fresh', '--animate', 'terminal', '--budget', 'creator']);
  assert.equal(res.status, 0, res.stderr);
  const work = path.resolve(dir);
  const script = path.join(work, '.ceci', 'watch.sh');
  const desktop = path.join(work, '.ceci', 'watch.desktop');
  const [watchLine, shortcutLine, blank] = res.stdout.split('\n');
  const command = watchLine.slice('watch: '.length);
  assert.equal(watchLine.startsWith('watch: '), true);
  assert.ok(command.includes(work), 'the command names this work dir');
  assert.ok(command.includes(path.resolve(CLI)), 'the command names this ceci.js');
  assert.ok(command.endsWith('--watch'), command);
  assert.equal(shortcutLine, `shortcut: ${desktop}`);
  assert.equal(blank, '');
  assert.doesNotMatch(res.stdout, /^opened: /m, 'tests do not open a window');
  const sh = fs.readFileSync(script, 'utf8');
  assert.equal(sh.startsWith('#!/bin/sh\nexec '), true);
  assert.ok(sh.includes(work));
  assert.ok(sh.trimEnd().endsWith('--watch'));
  const entry = fs.readFileSync(desktop, 'utf8');
  assert.match(entry, /^Type=Application$/m);
  assert.match(entry, /^Name=ceci graph$/m);
  assert.match(entry, /^Terminal=true$/m);
  assert.match(entry, /^Categories=Utility;$/m);
  const quoted = `"${script.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/`/g, '\\`').replace(/\$/g, '\\$').replace(/%/g, '%%')}"`;
  assert.ok(entry.includes(`Exec=${quoted}`), entry);
  if (process.platform !== 'win32') {
    assert.ok(fs.statSync(script).mode & 0o111, 'watch.sh is executable');
    assert.ok(fs.statSync(desktop).mode & 0o111, 'watch.desktop is executable');
  }
  assert.match(fs.readFileSync(path.join(dir, 'brief.md'), 'utf8'), /^animate: terminal$/m);
  assert.match(fs.readFileSync(path.join(dir, 'state.md'), 'utf8'), /^budget: creator$/m);
  const off = run(['init', '--work-dir', dir, '--animate', 'off']);
  assert.equal(off.status, 0, off.stderr);
  assert.equal(off.stdout, '', 'chat or off prints no watch command');
  const chat = run(['init', '--work-dir', dir, '--animate', 'chat']);
  assert.equal(chat.stdout, '');
  run(['init', '--work-dir', dir, '--animate', 'terminal']);
  const again = run(['init', '--work-dir', dir, '--budget', 'creator']);
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /^watch: /);
  assert.match(again.stdout, /^shortcut: /m);
  assert.doesNotMatch(again.stdout, /^opened: /m, 'a later budget does not open another terminal');
  assert.match(run(['help', 'init']).stdout, /watch: \(the command for a second terminal\)/);
});

test('init --animate terminal opens the shortcut once when a display is set', { skip: process.platform === 'win32' }, async () => {
  const dir = tmp();
  const bin = fs.mkdtempSync(path.join(os.tmpdir(), 'ceci-xdg-'));
  const marker = path.join(bin, 'opened');
  fs.writeFileSync(path.join(bin, 'xdg-open'), `#!/bin/sh\nprintf '%s\\n' "$1" >> '${marker.replace(/'/g, `'\\''`)}'\n`);
  fs.chmodSync(path.join(bin, 'xdg-open'), 0o755);
  const env = { CECICELA_OPEN_WATCH: '1', DISPLAY: ':1', PATH: `${bin}${path.delimiter}${process.env.PATH}` };
  const res = run(['init', '--work-dir', dir, '--animate', 'terminal', '--budget', 'creator'], env);
  assert.equal(res.status, 0, res.stderr);
  const desktop = path.resolve(dir, '.ceci', 'watch.desktop');
  assert.ok(res.stdout.split('\n').includes(`opened: ${desktop}`), res.stdout);
  const seen = await new Promise((resolve) => {
    const start = Date.now();
    const look = () => {
      const text = fs.existsSync(marker) ? fs.readFileSync(marker, 'utf8') : '';
      if (text.includes(desktop) || Date.now() - start > 2000) resolve(text);
      else setTimeout(look, 20);
    };
    look();
  });
  assert.ok(seen.includes(desktop), seen);
  fs.writeFileSync(marker, '');
  const later = run(['init', '--work-dir', dir, '--budget', 'creator'], env);
  assert.match(later.stdout, /^watch: /m);
  assert.doesNotMatch(later.stdout, /^opened: /m);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(fs.readFileSync(marker, 'utf8'), '', 'a later budget does not launch again');
  const quiet = { ...process.env, CECICELA_OPEN_WATCH: '1', PATH: env.PATH };
  delete quiet.DISPLAY;
  delete quiet.WAYLAND_DISPLAY;
  fs.writeFileSync(marker, '');
  const nodisplay = spawnSync(process.execPath, [CLI, 'init', '--work-dir', dir, '--animate', 'terminal'], { encoding: 'utf8', env: quiet });
  assert.equal(nodisplay.status, 0, nodisplay.stderr);
  assert.match(nodisplay.stdout, /^watch: /m);
  assert.doesNotMatch(nodisplay.stdout, /^opened: /m);
  await new Promise((resolve) => setTimeout(resolve, 100));
  assert.equal(fs.readFileSync(marker, 'utf8'), '');
});

test('init --animate chat records animate: chat in the brief, and the start choices replace only their lines', () => {
  const dir = tmp();
  const res = run(['init', '--work-dir', dir, '--animate', 'chat', '--start', 'fresh', '--approach', 'compare']);
  assert.equal(res.status, 0, res.stderr);
  const brief = fs.readFileSync(path.join(dir, 'brief.md'), 'utf8');
  assert.match(brief, /^animate: chat$/m);
  assert.match(brief, /^start: fresh$/m);
  assert.match(brief, /^approach: compare$/m);
  assert.match(brief, /^prepped: \d{4}-\d\d-\d\dT\d\d:\d\dZ$/m);
  assert.match(brief, /^never: \["contact without yes"/m, 'the template lines stay');
  // Resuming: all three files exist, init records the new choice and touches nothing else.
  fs.writeFileSync(path.join(dir, 'state.md'), PLAN);
  const resumed = run(['init', '--work-dir', dir, '--start', 'resumed', '--animate', 'off']);
  assert.equal(resumed.status, 0, resumed.stderr);
  const after = fs.readFileSync(path.join(dir, 'brief.md'), 'utf8');
  assert.match(after, /^animate: off$/m);
  assert.match(after, /^start: resumed$/m);
  assert.equal(after.match(/^animate:/gm).length, 1);
  assert.match(after, /^approach: compare$/m);
  assert.equal(fs.readFileSync(path.join(dir, 'state.md'), 'utf8'), PLAN);
  assert.equal(run(['init', '--work-dir', dir]).status, 1, 'without a start flag it still refuses');
  assert.equal(run(['init', '--work-dir', dir, '--animate', 'loud']).status, 2);
});

test('status warns when prepped is missing', () => {
  const dir = plan();
  const res = run(['status', '--work-dir', dir]);
  assert.equal(res.status, 0, res.stderr);
  assert.match(res.stderr, /^warning: brief\.md has no prepped: line; this plan skipped the Prep step/);
  assert.match(run(['status', '--work-dir', dir, '--screen']).stderr, /no prepped: line/);
  assert.equal(run(['init', '--work-dir', dir, '--start', 'resumed', '--animate', 'off']).status, 0);
  assert.equal(run(['status', '--work-dir', dir]).stderr, '');
});

test('feedback appends the user\'s words to state.md, and prep shows the newest three', () => {
  const dir = plan();
  for (const [verdict, note] of [['good', 'clear plan'], ['adjust', 'fewer jobs'], ['iterate', 'one more pass'], ['retry', 'try partners first'], ['report', 'the gate blinked twice']]) {
    const res = run(['feedback', '--work-dir', dir, '--verdict', verdict, '--job', 'pitch', '--note', note]);
    assert.equal(res.status, 0, res.stderr);
    assert.match(res.stdout, new RegExp(`^\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\dZ ${verdict} pitch: ${note}\\n$`), 'prints the stored line');
  }
  const state = fs.readFileSync(path.join(dir, 'state.md'), 'utf8');
  assert.match(state, /\nevents:\n[\s\S]*\nfeedback:\n(?: {2}- "[^"]+"\n){5}$/);
  assert.equal(run(['status', '--work-dir', dir]).status, 0, 'feedback never changes a job');
  const report = JSON.parse(run(['prep', '--work-dir', dir, '--json']).stdout);
  assert.deepEqual(report.state.feedback.map((l) => l.replace(/^\S+ /, '')), ['iterate pitch: one more pass', 'retry pitch: try partners first', 'report pitch: the gate blinked twice']);
  assert.match(run(['prep', '--work-dir', dir]).stdout, /the gate blinked twice/);
  assert.match(run(['help', 'feedback']).stdout, /\n {2}iterate {2}one iteration/);
  assert.notEqual(run(['feedback', '--work-dir', dir, '--verdict', 'meh', '--note', 'x']).status, 0, 'only the five verdicts');
  assert.notEqual(run(['feedback', '--work-dir', dir, '--verdict', 'good', '--note', '']).status, 0, 'never an empty note');
  assert.notEqual(run(['feedback', '--work-dir', dir, '--verdict', 'good', '--job', 'nope', '--note', 'x']).status, 0, 'a job the plan has');
});

test('prep questions name a recommendation and give the user 2 minutes', () => {
  const start = fs.readFileSync(path.join(__dirname, '..', 'skill', 'playbooks', 'start.md'), 'utf8');
  for (const option of ['Resume this plan (Recommended)', 'Keep the brief as is (Recommended)', '| No (Recommended) |', 'Compare options first (Recommended)', 'Low (Recommended)']) {
    assert.ok(start.includes(option), option);
  }
  assert.match(start, /2 minutes/);
  assert.match(start, /playbooks\/ask\.md/);
  assert.match(start, /ceci ask/);
  assert.match(start, /`watch:` and `shortcut:`/);
  assert.match(start, /does not replace the `watch:` command or the shortcut/);
  const skill = fs.readFileSync(path.join(__dirname, '..', 'skill', 'SKILL.md'), 'utf8');
  assert.match(skill, /^9\. Animation .*\n/m);
  assert.match(skill, /show the command after `watch:` in a fence, exactly as printed/);
  assert.match(skill, /Content creator does not replace that command and does not turn a graph on/);
  const graph = fs.readFileSync(path.join(__dirname, '..', 'skill', 'playbooks', 'graph.md'), 'utf8');
  assert.match(graph, /prints `watch:` \(paste that command\) and `shortcut:` \(click that file\), at every budget/);
  assert.match(start, /asked even when Q3 is No/);
  assert.match(start, /even when the graph is off/);
  assert.doesNotMatch(start, /skipped when Q3 is No/);
  assert.doesNotMatch(start, /animation use/);
  assert.match(start, /An unattended run does not use this rule/);
  assert.match(start, /budget low, approach compare/);
});

test('ceci ask reads the clock and does not wait when there is no terminal', async () => {
  const { ASK_MS, askedMs, dueState, readAnswer } = require('../skill/tool/ceci.js');
  const { Readable } = require('stream');
  assert.equal(ASK_MS, 120000);
  const asked = askedMs('2026-10-27T14:02Z');
  assert.equal(dueState(asked + ASK_MS - 1, asked), 'open');
  assert.equal(dueState(asked + ASK_MS, asked), 'due');
  assert.equal(askedMs('14:02Z'), null);
  const quiet = new Readable({ read() {} });
  const started = Date.now();
  assert.equal(await readAnswer(quiet, 30), null);
  assert.ok(Date.now() - started < 500, 'a short wait is the timeout, not a hang');
  const loud = new Readable({ read() {} });
  const pending = readAnswer(loud, 1000);
  loud.push('yes please\n');
  assert.equal(await pending, 'yes please');

  const begun = Date.now();
  const res = run(['ask', '--question', 'Show the graph?', '--recommend', 'No']);
  assert.equal(res.status, 2);
  assert.ok(Date.now() - begun < 2000, 'no terminal means no 2-minute wait');
  assert.match(res.stdout, /^asked (\d{4}-\d\d-\d\dT\d\d:\d\dZ)\ndue (\d{4}-\d\d-\d\dT\d\d:\d\dZ)\nrecommend: No\nquestion: Show the graph\?\nno tty\n$/);
  const [, at, due] = res.stdout.match(/asked (\S+)\ndue (\S+)/);
  assert.equal(askedMs(due) - askedMs(at), ASK_MS);
  assert.match(run(['ask', '--due', '2020-01-01T00:00Z', '--recommend', 'Low']).stdout, /^due Low\n/);
  const later = new Date(Date.now() + 10 * 60 * 1000).toISOString().slice(0, 16) + 'Z';
  assert.match(run(['ask', '--due', later, '--recommend', 'Low']).stdout, /^open Low\n/);
  assert.equal(run(['ask', '--due', later, '--recommend', 'Low']).status, 0);
  assert.notEqual(run(['ask', '--due', 'tomorrow', '--recommend', 'Low']).status, 0);
  assert.notEqual(run(['ask', '--recommend', 'Low']).status, 0, 'a question, or a due minute');
  assert.match(run(['help', 'ask']).stdout, /does not wait/);
});

test('event stores the line with its UTC minute and prints it, for a page built once to append', () => {
  const dir = plan();
  fs.writeFileSync(path.join(dir, 'state.md'), PLAN.replace(/(id: contact\n(?:.*\n){4}) {4}status: gate/, '$1    status: blocked').replace('"contact gate gate:contact"', '"contact blocked"'));
  const res = run(['event', '--work-dir', dir, '--line', 'contact gate gate:contact']);
  assert.equal(res.status, 0, res.stderr);
  const printed = res.stdout.trim();
  assert.match(printed, /^@\d{4}-\d\d-\d\dT\d\d:\d\dZ contact gate gate:contact$/);
  assert.ok(fs.readFileSync(path.join(dir, 'state.md'), 'utf8').includes(`  - ${JSON.stringify(printed)}\n`), 'state.md holds exactly what was printed');
});
