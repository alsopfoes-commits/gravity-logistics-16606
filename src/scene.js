import * as pc from 'playcanvas';
import { BALL_R, RAIL_HALF } from './physics.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const app = new pc.Application(canvas, { graphicsDeviceOptions: { antialias: true, alpha: false } });
app.setCanvasFillMode(pc.FILLMODE_NONE);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.graphicsDevice.maxPixelRatio = 2;
app.scene.ambientLight = new pc.Color(0.45, 0.52, 0.62);
const camera = new pc.Entity('Orthographic Camera');
camera.addComponent('camera', {
  projection: pc.PROJECTION_ORTHOGRAPHIC,
  orthoHeight: 6.2,
  clearColor: new pc.Color(0.05, 0.13, 0.19),
  farClip: 100,
});
camera.setPosition(0, 3.25, 23);
camera.lookAt(0, 0, 0);
app.root.addChild(camera);

function light(name, color, intensity, rotation) {
  const e = new pc.Entity(name);
  e.addComponent('light', { type: 'directional', color: new pc.Color(...color), intensity });
  e.setEulerAngles(...rotation);
  app.root.addChild(e);
}
light('Key', [1, 0.9, 0.79], 1.9, [46, -30, 20]);
light('Fill', [0.5, 0.75, 1], 1, [-35, 40, 0]);

function mat(color, emission = 0, metalness = 0.1) {
  const m = new pc.StandardMaterial();
  m.diffuse = new pc.Color(...color);
  m.metalness = metalness;
  m.gloss = 0.55;
  if (emission) {
    m.emissive = new pc.Color(...color);
    m.emissiveIntensity = emission;
  }
  m.update();
  return m;
}

const steel = mat([0.67, 0.78, 0.84], 0, 0.45),
  orange = mat([1, 0.46, 0.095], 0.2, 0.32);
const green = mat([0.16, 0.93, 0.65], 0.28, 0.25),
  navy = mat([0.14, 0.26, 0.34]);
const frame = mat([0.061, 0.15, 0.205]),
  grid = mat([0.085, 0.198, 0.26]),
  tick = mat([0.14, 0.31, 0.39]);
const gold = mat([1, 0.55, 0.08], 0.18, 0.45),
  shell = mat([1, 0.92, 0.77]),
  dark = mat([0.05, 0.1, 0.14]);
const blue = mat([0.2, 0.79, 1], 0.32),
  rose = mat([1, 0.36, 0.52], 0.23);

function group(parent, name, pos = [0, 0, 0]) {
  const e = new pc.Entity(name);
  e.setLocalPosition(...pos);
  parent.addChild(e);
  return e;
}

function shape(parent, name, type, pos, scale, material, rotation) {
  const e = group(parent, name, pos);
  e.addComponent('render', { type, material });
  e.setLocalScale(...scale);
  if (rotation) e.setLocalEulerAngles(...rotation);
  return e;
}

const box = (p, n, pos, scale, m, rot) => shape(p, n, 'box', pos, scale, m, rot);
const back = group(app.root, 'Backplate');
box(back, 'Backdrop', [0, 0, -1.4], [48, 15, 0.15], frame);
for (let x = -19; x <= 19; x++) box(back, 'Vertical', [x, 0, -1.28], [0.018, 14, 0.012], grid);
for (let y = -6; y <= 6; y++) box(back, 'Horizontal', [0, y, -1.27], [40, 0.018, 0.012], grid);
for (let x = -10; x <= 10; x++)
  for (const side of [-1, 1]) {
    box(back, 'Scale', [x, 5.77 * side, -1.21], [0.035, x % 5 === 0 ? 0.27 : 0.13, 0.02], tick);
  }

let scene,
  level,
  meshes = [],
  labels = [],
  ball,
  previous = [],
  live = [];
const project = (x, y, z = 0) =>
  camera.camera.worldToScreen(
    new pc.Vec3(x, y, z),
    new pc.Vec3(),
    canvas.clientWidth,
    canvas.clientHeight,
  );

function label(name, short, x, y, kind = '') {
  const dom = document.createElement('div');
  dom.className = 'rail-label ' + kind;
  $('labels').append(dom);
  const item = { x, y, name, short, dom };
  labels.push(item);
  return item;
}

function layoutLabels() {
  for (const l of labels) {
    const point = project(l.x, l.y, 0.4);
    const name = canvas.clientWidth < 640 || canvas.clientHeight < 330 ? l.short : l.name;
    l.dom.textContent = (l.dom.classList.contains('scanned') ? '✓ ' : '') + name;
    l.dom.style.left = point.x + 'px';
    l.dom.style.top = point.y + 'px';
  }
}

// Orthographic projection is affine. Update a single SVG polyline in CSS
// pixels instead of building one draw call for each trajectory sample.
function path(id, points) {
  const origin = project(0, 0),
    unit = project(1, 1);
  const dx = unit.x - origin.x,
    dy = unit.y - origin.y;
  $(id).setAttribute(
    'points',
    points
      .map(([x, y]) => (origin.x + dx * x).toFixed(2) + ',' + (origin.y + dy * y).toFixed(2))
      .join(' '),
  );
}

function resize() {
  const { width, height } = canvas.parentElement.getBoundingClientRect();
  if (!width || !height) return;
  app.resizeCanvas(Math.round(width), Math.round(height));
  camera.camera.orthoHeight = Math.max(6.18, (10.9 * height) / width);
  app.renderNextFrame = true;
  app.once('postrender', () => {
    layoutLabels();
    path('previous', previous);
    path('current', live);
  });
}
new ResizeObserver(resize).observe(canvas.parentElement);

function addRail(p, i) {
  const id = String(i + 1).padStart(2, '0');
  const color = p.spring ? blue : p.brake ? rose : orange;
  const kind = p.spring ? 'spring' : p.brake ? 'brake' : '';
  const mid = p.length * (0.5 - p.pivot);
  const pivot = group(scene, 'Pivot ' + id, [p.x, p.y, 0]);
  box(scene, 'Mount', [p.x, p.y, -0.75], [0.72, 0.72, 0.24], navy, [0, 0, 45]);
  box(pivot, 'Support', [mid, -0.098, -0.02], [p.length, 0.17, 0.76], navy);
  const plank = box(pivot, 'Contact surface', [mid, 0, 0], [p.length, 2 * RAIL_HALF, 0.92], steel);
  const accents = [];
  for (let end of [mid - p.length / 2 + 0.09, mid + p.length / 2 - 0.09]) {
    accents.push(box(pivot, 'End cap', [end, -0.05, 0.01], [0.18, 0.25, 0.98], color));
  }
  if (p.spring || p.brake) {
    for (let k = 1; k < 13; k++) {
      const x = mid + p.length * (k / 14 - 0.5);
      box(pivot, 'Marking', [x, -0.064, 0.48], [0.09, 0.22, 0.045], color, [
        0,
        0,
        p.brake ? -28 : k % 2 ? 42 : -42,
      ]);
    }
  }
  for (const [name, z, r, m] of [
    ['Bearing', 0.48, 0.57, dark],
    ['Axle', 0.6, 0.4, color],
    ['Pin', 0.71, 0.19, dark],
  ]) {
    const part = shape(pivot, name, 'cylinder', [0, 0, z], [r, 0.13, r], m, [90, 0, 0]);
    if (name === 'Axle') accents.push(part);
  }
  const badge = label(id + ' · ' + p.label, id, p.x, p.y - 0.56, kind);
  return { pivot, plank, color, accents, badge, seen: false };
}

export function buildScene(next) {
  if (scene) scene.destroy();
  scene = group(app.root, 'Bay');
  labels = [];
  $('labels').replaceChildren();
  level = next;
  meshes = level.rails.map(addRail);

  const g = level.goal;
  const receiver = group(scene, 'Receiver', [g.x, g.y, 0]);
  box(receiver, 'Sill', [0, -0.305, 0], [g.width, 0.15, 1.1], green);
  for (const side of [-1, 1]) {
    // The inner faces, not the centres of the rim blocks, define the aperture.
    box(receiver, 'Lip', [side * (g.width / 2 + 0.07), -0.16, 0], [0.14, 0.4, 1.05], green);
    box(receiver, 'Marker', [side * (g.width / 2 + 0.07), 0.2, 0], [0.06, 0.15, 0.07], green);
  }
  box(receiver, 'Base', [0, -0.52, -0.1], [g.width + 0.4, 0.32, 1.25], navy);
  for (const offset of [-1, 0, 1])
    box(receiver, 'Signal', [offset * g.width * 0.28, -0.5, 0.55], [g.width * 0.22, 0.09, 0.04], green);
  label('RECEIVER', 'GOAL', g.x, g.y - 0.78, 'goal-label');
  const [x, y] = level.spawn;
  box(scene, 'Injector', [x, y + 0.52, -0.22], [0.94, 0.23, 0.4], navy);
  box(scene, 'Release signal', [x, y + 0.39, 0.02], [0.68, 0.085, 0.3], orange);
  ball = group(scene, 'Cargo', [x, y, 0]);
  const d = BALL_R * 2;
  shape(ball, 'Capsule', 'sphere', [0, 0, 0], [d, d, d], gold);
  shape(ball, 'Stripe', 'sphere', [0, 0, 0], [0.116, d * 1.04, d * 1.04], shell);
  shape(ball, 'Pin', 'sphere', [0, 0, 0.205], [0.105, 0.105, 0.105], dark);
  layoutLabels();
}

export function setTrace(last) {
  previous = last;
  live = [];
  path('previous', previous);
  path('current', live);
}

export function draw(angles, run) {
  let changed = false;
  meshes.forEach((m, i) => {
    if (m.angle !== angles[i]) {
      m.angle = angles[i];
      m.pivot.setLocalEulerAngles(0, 0, m.angle);
      // Put the badge below the uphill side so a steep exit remains visible.
      const offset = Math.max(-40, Math.min(40, m.angle * 1.6));
      m.badge.dom.style.transform = 'translateX(' + (offset - 50) + '%)';
    }
    const seen = run?.contacts.includes(i) ?? false;
    if (m.seen !== seen) {
      changed = true;
      m.seen = seen;
      m.plank.render.material = seen ? green : steel;
      for (const part of m.accents) part.render.material = seen ? green : m.color;
      m.badge.dom.classList.toggle('scanned', seen);
      $('controls').children[i].classList.toggle('scanned', seen);
    }
  });
  if (changed) layoutLabels();
  ball.setLocalPosition(run?.x ?? level.spawn[0], run?.y ?? level.spawn[1], 0.02);
  ball.setLocalEulerAngles(0, 0, ((run?.angle ?? 0) * 180) / Math.PI);
  if (run) {
    live = run.trail;
    path('current', live);
  }
  app.renderNextFrame = true;
}

export function start(update) {
  app.on('update', update);
  app.autoRender = false;
  resize();
  app.start();
}
