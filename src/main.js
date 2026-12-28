import './style.css';
import { levels } from './levels.js';
import { DT, BALL_R, newRun, step } from './physics.js';
import { buildScene, draw, setTrace, start } from './scene.js';

const $ = (id) => document.getElementById(id);
const cleared = new Set();
let stage = 0,
  angles = [],
  run = null,
  mode = 'ready',
  tries = 0,
  acc = 0;

const degrees = (a) => (a > 0 ? '+' : '') + a + '°';
function renderControls() {
  const holder = $('controls');
  holder.replaceChildren();
  levels[stage].rails.forEach((p, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'control ' + (p.brake ? 'brake' : p.spring ? 'spring' : '');
    const header = document.createElement('div');
    header.className = 'control-top';
    header.innerHTML =
      '<b><span class="id">' +
      (i + 1) +
      '</span>' +
      p.label +
      '</b><span class="angle" id="angle-' +
      i +
      '">' +
      degrees(angles[i]) +
      '</span>';
    wrap.append(header);
    const choices = document.createElement('div');
    choices.className = 'options';
    for (const a of p.options) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = degrees(a);
      b.dataset.rail = i;
      b.dataset.angle = a;
      const ramp = document.createElement('i');
      ramp.style.setProperty('--slope', -a + 'deg');
      b.prepend(ramp);
      b.setAttribute('aria-label', 'Rail ' + (i + 1) + ': ' + a + ' degrees');
      b.setAttribute('aria-pressed', String(angles[i] === a));
      b.onclick = () => choose(i, a);
      choices.append(b);
    }
    wrap.append(choices);
    holder.append(wrap);
  });
}

function choose(i, a) {
  if (mode !== 'ready' || !levels[stage].rails[i]?.options.includes(a)) return;
  angles[i] = a;
  for (const b of document.querySelectorAll('[data-rail="' + i + '"]')) {
    b.setAttribute('aria-pressed', String(Number(b.dataset.angle) === a));
  }
  $('angle-' + i).textContent = degrees(a);
  draw(angles, run);
}

function message(title, body, state = '') {
  $('result').className = 'result ' + state;
  const b = document.createElement('b'),
    s = document.createElement('span');
  b.textContent = title;
  s.textContent = body;
  $('result').replaceChildren(b, s);
}

function hud() {
  document.body.dataset.mode = mode;
  $('progress').replaceChildren();
  levels.forEach((_, i) => {
    const e = document.createElement('span');
    e.textContent = cleared.has(i) ? '✓' : '0' + (i + 1);
    e.className = (i === stage ? 'current ' : '') + (cleared.has(i) ? 'done' : '');
    e.setAttribute('aria-label', 'Bay ' + (i + 1) + (cleared.has(i) ? ' delivered' : ''));
    if (i === stage) e.setAttribute('aria-current', 'step');
    if (i) $('progress').append(document.createElement('i'));
    $('progress').append(e);
  });
  $('delivered').textContent = cleared.size + ' / ' + levels.length;
  $('stateTag').textContent = {
    ready: 'READY',
    running: 'IN MOTION',
    won: 'DELIVERED',
    lost: 'RETURN TO PLAN',
  }[mode];
  $('speedLabel').textContent = mode === 'won' || mode === 'lost' ? 'FINAL SPEED' : 'SPEED';
  $('launch').disabled = mode !== 'ready';
  $('launch').hidden = mode === 'won';
  $('reset').disabled = mode === 'ready';
  $('next').hidden = mode !== 'won' || stage === levels.length - 1;
  $('restart').hidden = mode !== 'won' || stage !== levels.length - 1;
  for (const b of $('controls').querySelectorAll('button')) b.disabled = mode !== 'ready';
  telemetry();
}

function telemetry() {
  $('time').textContent = (run?.time || 0).toFixed(2) + 's';
  $('velocity').textContent = Math.hypot(run?.vx || 0, run?.vy || 0).toFixed(1) + ' m/s';
  $('scans').textContent = (run?.contacts.length || 0) + ' / ' + levels[stage].rails.length;
  $('tries').textContent = tries;
}

function load(n) {
  stage = n;
  const l = levels[stage];
  angles = l.rails.map(() => 0);
  tries = 0;
  run = null;
  mode = 'ready';
  acc = 0;
  const parts = l.name.split(' / ');
  const number = document.createElement('span');
  number.textContent = parts[0] + ' / ';
  $('levelTitle').replaceChildren(number, parts[1]);
  $('subtitle').textContent = l.subtitle;
  buildScene(l);
  renderControls();
  setTrace([]);
  draw(angles, run);
  hud();
  message('Plan your route', 'Choose angles, then release. The rails lock in motion.');
  if (window.scrollY > 0) window.scrollTo(0, 0);
}

function launch() {
  if (mode !== 'ready') return;
  run = newRun(levels[stage], angles);
  mode = 'running';
  tries++;
  acc = 0;
  hud();
  message('Cargo in motion', 'Watch the scan lights. Reset at any time to adjust the rails.');
  const board = document.querySelector('.board');
  if (board.getBoundingClientRect().top < 0) board.scrollIntoView({ block: 'start' });
}

function reset() {
  if (mode === 'ready') return;
  const last = run.trail;
  setTrace(last);
  run = null;
  mode = 'ready';
  acc = 0;
  hud();
  draw(angles, run);
  message(
    'Route ready',
    last.length
      ? 'Dashed line = last run. Adjust a slope and compare.'
      : 'Angles kept. Change a slope or release again.',
  );
}

function feedback(l, s) {
  const missing = l.rails.findIndex((_, i) => !s.contacts.includes(i));
  const last = s.contacts.at(-1);
  if (s.reason === 'TIMEOUT')
    return last == null
      ? '14 s elapsed. Check the entry angle.'
      : '14 s elapsed. Try tilting rail ' + (last + 1) + ' downhill to keep rolling.';
  if (s.reason === 'OUT OF BOUNDS')
    return 'Exited the ' + (s.x < 0 ? 'left' : 'right') + ' boundary. Reduce exit speed.';
  if (s.reason === 'MISSING RAIL SCAN')
    return 'Inside the hatch, but rail ' + (missing + 1) + ' was skipped. Catch it before landing.';
  const delta = s.landX - l.goal.x;
  const beyond = Math.abs(delta) - l.goal.width / 2 + BALL_R;
  const offset =
    (beyond < 0.01 ? '<0.01' : beyond.toFixed(2)) +
    ' m too far ' +
    (delta < 0 ? 'left' : 'right') +
    '. ';
  return (
    offset +
    (missing >= 0 ? 'Catch rail ' + (missing + 1) + ' first.' : 'Adjust the last rail or entry speed.')
  );
}

function finish() {
  mode = run.state;
  if (mode === 'won') {
    cleared.add(stage);
    const complete = stage === levels.length - 1;
    message(
      complete ? 'MISSION COMPLETE' : 'Cargo delivered!',
      complete
        ? 'All four bays cleared. Start a new mission to play again.'
        : 'Every rail scanned. The next bay is ready.',
      'won',
    );
  } else {
    message(run.reason, feedback(levels[stage], run), 'lost');
  }
  hud();
}

$('launch').onclick = launch;
$('reset').onclick = reset;
$('next').onclick = () => {
  if (mode === 'won' && stage < levels.length - 1) load(stage + 1);
};
$('restart').onclick = () => {
  cleared.clear();
  load(0);
};
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space') {
    if (e.target.matches('summary,button:not([data-rail])')) return;
    e.preventDefault();
    launch();
  } else if (e.key.toLowerCase() === 'r') reset();
  else if (/^[1-4]$/.test(e.key)) {
    const i = Number(e.key) - 1,
      p = levels[stage].rails[i];
    if (p) choose(i, p.options[(p.options.indexOf(angles[i]) + 1) % p.options.length]);
  }
});

load(0);
start((dt) => {
  if (mode !== 'running') return;
  acc += Math.min(dt, 0.1);
  while (acc >= DT && run.state === 'running') {
    step(levels[stage], run);
    acc -= DT;
  }
  if (run.state !== 'running') finish();
  else telemetry();
  draw(angles, run);
});
