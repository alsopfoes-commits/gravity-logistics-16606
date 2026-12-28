// Only scene inputs live here. The unsolved starter uses identical data.
// brake = extra tangential damping / second. spring = first-hit normal speed (m/s).
const rail = (x, y, length, pivot, options, label, mechanics = {}) => ({
  x,
  y,
  length,
  pivot,
  options,
  label,
  ...mechanics,
});

export const levels = [
  {
    name: '01 / Loading dock',
    subtitle: 'Start with a downhill slope. A flat rail can carry momentum across a gap.',
    spawn: [-6.78, 4.55],
    goal: { x: 4.8, y: -4.25, width: 1.8 },
    rails: [
      rail(-5.9, 3, 3.1, 0.5, [15, 0, -28, -43], 'INFEED'),
      rail(-2.7, 1.25, 3.7, 0.5, [15, 0, -16, -31], 'TRANSFER'),
      rail(0.9, -0.55, 3.8, 0.38, [18, 0, -22, -38], 'BALANCE LEVER'),
    ],
  },
  {
    name: '02 / Counterflow',
    subtitle: 'Travel left. The striped brake slows the capsule on contact. Tilt it to keep rolling.',
    spawn: [6.8, 4.55],
    goal: { x: -5.45, y: -4.25, width: 1.65 },
    rails: [
      rail(5.8, 3.2, 3.2, 0.5, [-22, 0, 18, 35], 'INFEED'),
      rail(2, 1.35, 3.7, 0.62, [-20, 0, 20, 37], 'BRAKE LEVER', { brake: 1 }),
      rail(-1.7, -0.7, 3.6, 0.5, [-15, 0, 17, 32], 'TRANSFER'),
    ],
  },
  {
    name: '03 / Long span',
    subtitle: 'The spring kicks once, perpendicular to its rail. Aim the arc at the landing rail.',
    spawn: [-6.97, 4.85],
    goal: { x: 8.2, y: -4.45, width: 1.55 },
    rails: [
      rail(-6.1, 3.35, 3.3, 0.5, [0, -16, -30, -45], 'INFEED'),
      rail(-2.65, 1.55, 4.2, 0.3, [15, 0, -13, -27], 'SPRING ARM', { spring: 5.6 }),
      rail(4, -0.85, 4, 0.52, [20, 0, -21, -39], 'LANDING'),
    ],
  },
  {
    name: '04 / Precision bay',
    subtitle: 'Catch the spring launch on the brake. Try an uphill exit if you overshoot the hatch.',
    spawn: [-7.45, 4.82],
    goal: { x: 6.2, y: -4.5, width: 1.3 },
    rails: [
      rail(-6.55, 3.5, 2.8, 0.5, [12, 0, -18, -35], 'INFEED'),
      rail(-3.6, 1.9, 3.2, 0.43, [12, 0, -17, -34], 'SPRING ARM', { spring: 3.7 }),
      rail(-0.35, 0.25, 3.1, 0.56, [12, 0, -15, -32], 'BRAKE STRIP', { brake: 1.4 }),
      rail(2.75, -1.45, 3.6, 0.32, [20, 0, -18, -36], 'FINAL LEVER'),
    ],
  },
];
