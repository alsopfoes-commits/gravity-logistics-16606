import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { levels } from '../src/levels.js';
import { simulate, newRun, step, DT, G, BALL_R, RAIL_HALF, railGeometry } from '../src/physics.js';

const solutions = [
  [-28, 0, -38],
  [18, 20, 0],
  [-30, -13, -39],
  [-35, -17, -32, 20],
];
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' != ' + b);

for (const [i, l] of levels.entries()) {
  test('Bay ' + (i + 1) + ' deterministic route touches all rails and enters receiver', () => {
    const s = simulate(l, solutions[i]),
      t = simulate(l, solutions[i]);
    assert.equal(s.state, 'won');
    assert.deepEqual(
      s.contacts,
      l.rails.map((_, i) => i),
    );
    assert.ok(Math.abs(s.landX - l.goal.x) < l.goal.width / 2 - BALL_R);
    assert.deepEqual(s, t);
    console.log(
      'Bay',
      i + 1,
      'scans',
      s.contacts.length,
      'landing',
      s.landX.toFixed(3),
      'seconds',
      s.time.toFixed(3),
    );
  });
  test('Bay ' + (i + 1) + ' flat rails time out and fresh runs are clean', () => {
    const wrong = simulate(
      l,
      l.rails.map(() => 0),
    );
    assert.equal(wrong.state, 'lost');
    assert.equal(wrong.reason, 'TIMEOUT');
    const s = newRun(l, solutions[i]);
    assert.deepEqual([s.time, s.vx, s.vy, s.spin, s.ticks], [0, 0, 0, 0, 0]);
    assert.deepEqual(s.contacts, []);
    assert.deepEqual(s.trail, []);
    assert.deepEqual([s.x, s.y], l.spawn);
  });
  test(
    'Bay ' + (i + 1) + ' entire preset space has clear spawns, valid scans and multiple solutions',
    () => {
      const p = l.rails[0];
      for (const a of p.options) {
        const g = railGeometry(p, a);
        assert.ok((l.spawn[0] - p.x) * g.nx + (l.spawn[1] - p.y) * g.ny > BALL_R + RAIL_HALF);
      }
      const combinations = l.rails.reduce(
        (rows, r) => rows.flatMap((row) => r.options.map((a) => [...row, a])),
        [[]],
      );
      assert.equal(combinations.length, 4 ** l.rails.length);
      const outcomes = {};
      for (const angles of combinations) {
        const s = simulate(l, angles);
        outcomes[s.reason] = (outcomes[s.reason] ?? 0) + 1;
        assert.ok([s.x, s.y, s.vx, s.vy, s.spin, s.angle].every(Number.isFinite));
        assert.ok(s.ticks <= 1680);
        assert.equal(s.contacts[0], 0);
        assert.equal(new Set(s.contacts).size, s.contacts.length);
        const inGate = s.landX !== null && Math.abs(s.landX - l.goal.x) <= l.goal.width / 2 - BALL_R;
        assert.equal(s.state === 'won', inGate && s.contacts.length === angles.length);
        if (s.state === 'won')
          assert.ok(angles.filter((a) => a !== 0).length >= (i < 2 ? 2 : i === 2 ? 3 : 4));
      }
      console.log('Bay', i + 1, combinations.length, 'routes', JSON.stringify(outcomes));
      assert.equal(outcomes['CARGO DELIVERED'], [3, 2, 2, 2][i]);
    },
  );
}

test('Actual missing-scan route enters the hatch but cannot clear bay 4', () => {
  const s = simulate(levels[3], [-35, -17, -15, -36]);
  assert.equal(s.state, 'lost');
  assert.equal(s.reason, 'MISSING RAIL SCAN');
  assert.deepEqual(s.contacts, [0, 1, 2]);
});
test('Ball accelerates under gravity and a run snapshots the presets', () => {
  const l = levels[0],
    a = [-28, 0, -38],
    s = newRun(l, a);
  step(l, s);
  close(s.vy, -G * DT * (1 - 0.025 * DT));
  assert.equal(s.time, DT);
  assert.deepEqual(a, [-28, 0, -38]);
  a[0] = 15;
  assert.equal(s.angles[0], -28);
  assert.ok(s.y < l.spawn[1]);
});
test('Off-centre lever rotates around asymmetric pivot with constant length', () => {
  const p = levels[2].rails[1],
    g = railGeometry(p, -13);
  close(g.hi - g.lo, p.length);
  close(g.lo, -p.length * p.pivot);
  assert.notEqual(Math.abs(g.lo), Math.abs(g.hi));
  close(g.tx * g.tx + g.ty * g.ty, 1);
  close(g.tx * g.nx + g.ty * g.ny, 0);
});
test('Exactly 1680 steps to timeout. Terminal states and trails freeze', () => {
  const l = levels[0],
    s = simulate(l, [0, 0, 0]);
  assert.equal(s.reason, 'TIMEOUT');
  assert.equal(s.ticks, 1680);
  assert.equal(s.time, 14);
  assert.equal(s.trail.length, 336);
  for (const state of [s, simulate(l, solutions[0])]) {
    const before = structuredClone(state);
    step(l, state);
    assert.deepEqual(state, before);
  }
});

const mock = (mechanics = {}) => ({
  spawn: [0, BALL_R + RAIL_HALF + 0.001],
  goal: { x: 0, y: -4, width: 1.46 },
  rails: [{ x: 0, y: 0, pivot: 0.5, length: 2, ...mechanics }],
});

test('Finite contact uses the crossing point, ignores entry from below and permits flight', () => {
  const l = mock();
  for (const [x, vx, hit] of [
    [0.99, 4, true],
    [1.01, -4, false],
  ]) {
    const s = newRun(l, [0]);
    Object.assign(s, { x, vx, vy: -1 });
    step(l, s);
    assert.equal(s.contacts.length, hit ? 1 : 0);
  }
  const s = newRun(l, [0]);
  s.y = 0.29;
  s.vy = 4;
  step(l, s);
  assert.deepEqual(s.contacts, []);
  const airborne = newRun(l, [0]);
  airborne.y = 2;
  airborne.spin = 5;
  step(l, airborne);
  close(airborne.angle, 5 * DT);
  close(airborne.spin, 5);
});

test('Receiver uses interpolated crossing and rejects rim overlap on either side', () => {
  const l = mock();
  l.rails = [];
  for (const sign of [-1, 1])
    for (const offset of [0.5, 0.5001]) {
      const s = newRun(l, []);
      s.x = sign * offset;
      s.y = l.goal.y + 0.001;
      s.vy = -1;
      step(l, s);
      assert.equal(s.state, offset === 0.5 ? 'won' : 'lost');
    }
  const s = newRun(l, []);
  s.x = 0.49;
  s.vx = 4;
  s.y = l.goal.y + 0.001;
  s.vy = -1;
  step(l, s);
  assert.ok(s.landX > 0.49 && s.landX < 0.5);
  assert.equal(s.state, 'won');
});

test('Brake dissipates tangential speed, never supplies propulsion', () => {
  function impact(brake, vx) {
    const l = mock({ brake }),
      s = newRun(l, [0]);
    s.vy = -1;
    s.vx = vx;
    step(l, s);
    return s.vx;
  }
  for (const sign of [-1, 1]) {
    const slowed = impact(1.4, 3 * sign);
    assert.equal(Math.sign(slowed), sign);
    assert.ok(Math.abs(slowed) < Math.abs(impact(0, 3 * sign)));
  }
  close(impact(1, 0), 0);
});

test('Spring delivers one normal impulse per run, even after recontact', () => {
  const l = mock({ spring: 3.7 }),
    s = newRun(l, [0]);
  s.vy = -1;
  step(l, s);
  close(s.vy, 3.7);
  for (let i = 0; i < 120; i++) step(l, s);
  assert.deepEqual(s.contacts, [0]);
  close(s.y, BALL_R + RAIL_HALF);
  close(s.vy, 0);
  const tilted = mock({ spring: 3.7 }),
    t = newRun(tilted, [-30]);
  const g = t.surfaces[0];
  t.y = (BALL_R + RAIL_HALF + 0.001) / g.ny;
  t.vy = -1;
  step(tilted, t);
  close(t.vx * g.nx + t.vy * g.ny, 3.7);
});

test('Special rails change the result of the documented routes', () => {
  for (const [bay, index, part] of [
    [1, 1, 'brake'],
    [2, 1, 'spring'],
    [3, 1, 'spring'],
    [3, 2, 'brake'],
  ]) {
    const l = structuredClone(levels[bay]);
    delete l.rails[index][part];
    assert.equal(simulate(l, solutions[bay]).state, 'lost', l.name + ' without ' + part);
  }
});

test('Out-of-bounds and near-miss paths are distinct terminal failures', () => {
  const out = simulate(levels[2], [-16, -27, 0]);
  assert.equal(out.reason, 'OUT OF BOUNDS');
  assert.equal(out.landX, null);
  const miss = simulate(levels[0], [-28, 0, 0]);
  assert.equal(miss.reason, 'MISSED RECEIVER');
  assert.ok(miss.landX > levels[0].goal.x);
});
test('Starter and reference use identical exercise geometry', () => {
  assert.equal(readFileSync('src/levels.js', 'utf8'), readFileSync('starter/src/levels.js', 'utf8'));
});
