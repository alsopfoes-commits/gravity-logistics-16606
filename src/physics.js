// Fixed-step XY model. Positions are in metres. Positive angles rise to the right.
export const DT = 1 / 120,
  BALL_R = 0.23,
  G = 9.81,
  TIME_LIMIT = 14;
export const RAIL_HALF = 0.075;
const TOP = BALL_R + RAIL_HALF;

export function railGeometry(p, angle) {
  const a = (angle * Math.PI) / 180,
    tx = Math.cos(a),
    ty = Math.sin(a);
  return { tx, ty, nx: -ty, ny: tx, lo: -p.length * p.pivot, hi: p.length * (1 - p.pivot) };
}

export function newRun(level, angles) {
  return {
    x: level.spawn[0],
    y: level.spawn[1],
    vx: 0,
    vy: 0,
    ticks: 0,
    time: 0,
    angle: 0,
    spin: 0,
    state: 'running',
    contacts: [],
    angles: [...angles],
    surfaces: level.rails.map((p, i) => railGeometry(p, angles[i])),
    trail: [],
    landX: null,
    reason: '',
  };
}

// One-sided finite planks. Check the projected point at the plane crossing,
// so a fast approach near an end does not register a hit beyond the plank.
function contact(p, s, i, oldX, oldY) {
  const g = s.surfaces[i];
  const normalSpeed = s.vx * g.nx + s.vy * g.ny;
  if (normalSpeed >= 0) return;
  const prev = (oldX - p.x) * g.nx + (oldY - p.y) * g.ny;
  const v = (s.x - p.x) * g.nx + (s.y - p.y) * g.ny;
  if (prev < TOP - 1e-8 || v > TOP) return;
  const f = Math.max(0, (prev - TOP) / (prev - v));
  const u = (oldX - p.x + (s.x - oldX) * f) * g.tx + (oldY - p.y + (s.y - oldY) * f) * g.ty;
  if (u < g.lo || u > g.hi) return;

  s.x += (TOP - v) * g.nx;
  s.y += (TOP - v) * g.ny;
  // Approximate rolling inertia (5/7 of downhill gravity). A brake strip
  // dissipates tangential speed only on contact, and cannot reverse it.
  const tangent =
    (s.vx * g.tx + s.vy * g.ty + G * g.ty * (2 / 7) * DT) *
    Math.max(0, 1 - (0.2 + (p.brake ?? 0)) * DT);
  const first = !s.contacts.includes(i);
  // An external spring replaces the normal rebound once, along the rail normal.
  const bounce = first && p.spring ? p.spring : normalSpeed < -2.4 ? -normalSpeed * 0.1 : 0;
  s.vx = tangent * g.tx + bounce * g.nx;
  s.vy = tangent * g.ty + bounce * g.ny;
  s.spin = -tangent / BALL_R;
  if (first) s.contacts.push(i);
}

export function step(level, s) {
  if (s.state !== 'running') return s;
  const oldX = s.x,
    oldY = s.y;
  s.time = ++s.ticks * DT;
  s.vy -= G * DT;
  s.vx *= 1 - 0.025 * DT;
  s.vy *= 1 - 0.025 * DT;
  s.x += s.vx * DT;
  s.y += s.vy * DT;
  for (let i = 0; i < level.rails.length; i++) contact(level.rails[i], s, i, oldX, oldY);
  s.angle += s.spin * DT;

  const goal = level.goal;
  if (oldY >= goal.y && s.y < goal.y) {
    const f = (oldY - goal.y) / (oldY - s.y);
    s.x = s.landX = oldX + (s.x - oldX) * f;
    s.y = goal.y;
    const within = Math.abs(s.landX - goal.x) <= goal.width / 2 - BALL_R + 1e-10;
    const scanned = s.contacts.length === level.rails.length;
    s.state = within && scanned ? 'won' : 'lost';
    s.reason = !within ? 'MISSED RECEIVER' : !scanned ? 'MISSING RAIL SCAN' : 'CARGO DELIVERED';
  } else if (Math.abs(s.x) > 11 || s.y < -7 || s.time >= TIME_LIMIT) {
    s.state = 'lost';
    s.reason = s.time >= TIME_LIMIT ? 'TIMEOUT' : 'OUT OF BOUNDS';
  }
  if (s.ticks % 5 === 0 || s.state !== 'running') s.trail.push([s.x, s.y]);
  return s;
}

export function simulate(level, angles) {
  const s = newRun(level, angles);
  while (s.state === 'running') step(level, s);
  return s;
}
