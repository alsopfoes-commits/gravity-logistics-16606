import * as pc from 'playcanvas';
import { levels } from './levels.js';

const canvas = document.querySelector('canvas'),
  app = new pc.Application(canvas);
app.setCanvasFillMode(pc.FILLMODE_NONE);
app.setCanvasResolution(pc.RESOLUTION_AUTO);
app.graphicsDevice.maxPixelRatio = 2;
app.scene.ambientLight = new pc.Color(0.45, 0.52, 0.6);
const camera = new pc.Entity('Camera');
camera.addComponent('camera', {
  projection: pc.PROJECTION_ORTHOGRAPHIC,
  orthoHeight: 6,
  clearColor: new pc.Color(0.04, 0.12, 0.17),
});
camera.setPosition(0, 2.35, 23);
camera.lookAt(0, 0, 0);
app.root.addChild(camera);
const light = new pc.Entity('Light');
light.addComponent('light', { type: 'directional', intensity: 2 });
light.setEulerAngles(45, -30, 20);
app.root.addChild(light);

function material(r, g, b) {
  const m = new pc.StandardMaterial();
  m.diffuse = new pc.Color(r, g, b);
  m.update();
  return m;
}
const rail = material(0.7, 0.78, 0.79),
  cargo = material(0.98, 0.58, 0.17),
  goal = material(0.19, 0.91, 0.63);
const spring = material(0.2, 0.8, 1),
  brake = material(1, 0.35, 0.55);

function mesh(group, type, pos, scale, mat) {
  const e = new pc.Entity(type);
  e.addComponent('render', { type, material: mat });
  e.setLocalPosition(...pos);
  e.setLocalScale(...scale);
  group.addChild(e);
  return e;
}
let n = 0,
  scene;

function layout() {
  if (scene) scene.destroy();
  scene = new pc.Entity('Layout');
  app.root.addChild(scene);
  const l = levels[n];
  for (const p of l.rails) {
    const mat = p.spring ? spring : p.brake ? brake : rail;
    mesh(scene, 'box', [p.x + p.length * (0.5 - p.pivot), p.y, 0], [p.length, 0.15, 0.9], mat);
    mesh(scene, 'sphere', [p.x, p.y, 0.51], [0.3, 0.3, 0.3], cargo);
  }
  mesh(scene, 'sphere', [...l.spawn, 0], [0.46, 0.46, 0.46], cargo);
  mesh(scene, 'box', [l.goal.x, l.goal.y - 0.305, 0], [l.goal.width, 0.15, 1.1], goal);
  document.getElementById('title').textContent = l.name;
  app.renderNextFrame = true;
}
document.getElementById('prev').onclick = () => {
  n = (n + levels.length - 1) % levels.length;
  layout();
};
document.getElementById('next').onclick = () => {
  n = (n + 1) % levels.length;
  layout();
};

function resize() {
  const r = canvas.getBoundingClientRect();
  app.resizeCanvas(Math.round(r.width), Math.round(r.height));
  camera.camera.orthoHeight = Math.max(6, (10.5 * r.height) / r.width);
  app.renderNextFrame = true;
}
app.autoRender = false;
new ResizeObserver(resize).observe(canvas.parentElement);
layout();
resize();
app.start();
// TODO: implement R02–R06 from the exercise. No physics, solution data or win state here.
