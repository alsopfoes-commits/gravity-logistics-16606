// Black-box regression via the production HTML, using visible controls only.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const routes = [
  [-28, 0, -38],
  [18, 20, 0],
  [-30, -13, -39],
  [-35, -17, -32, 20],
];
const titles = ['Loading dock', 'Counterflow', 'Long span', 'Precision bay'];
const single = process.env.CHROMIUM_SINGLE_PROCESS === '1';
const server = await preview({ preview: { host: '127.0.0.1', port: 4186, strictPort: true } });
const url = server.resolvedUrls.local[0];
await mkdir('docs', { recursive: true });
console.log('Reference preview', url, 'Node', process.version);

async function campaign(touch) {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      '--disable-dev-shm-usage',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      ...(single ? ['--single-process', '--no-zygote'] : []),
    ],
  });
  const target = touch ? 'Touch 390x844 DPR2' : 'Desktop 1280x900';
  console.log(target, 'Chromium', browser.version());
  try {
    const errors = [];
    const p = await browser.newPage(
      touch
        ? {
            viewport: { width: 390, height: 844 },
            isMobile: true,
            hasTouch: true,
            deviceScaleFactor: 2,
          }
        : { viewport: { width: 1280, height: 900 } },
    );
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    p.on('requestfailed', (r) => errors.push('Failed ' + r.url()));
    p.on('request', (r) => {
      if (!r.url().startsWith(url) && !r.url().startsWith('data:')) errors.push('Off-origin request');
    });
    const read = (id) => p.locator('#' + id).innerText();
    const press = (control) => (touch ? control.tap() : control.click());
    const button = (id) => press(p.locator('#' + id));
    const shot = (name) => p.screenshot({ path: 'docs/' + name + '.png', fullPage: true });
    const expectState = async (state) => {
      await p.locator('#stateTag').getByText(state, { exact: true }).waitFor({ timeout: 90000 });
    };
    const plan = async (angles) => {
      for (const [index, a] of angles.entries()) {
        const b = p.getByRole('button', {
          name: 'Rail ' + (index + 1) + ': ' + a + ' degrees',
          exact: true,
        });
        await press(b);
        assert.equal(await b.getAttribute('aria-pressed'), 'true');
      }
    };
    const layout = async () => {
      const allVisible = await p.evaluate(() => {
        const board = document.querySelector('.viewport').getBoundingClientRect();
        const canvas = document.querySelector('canvas').getBoundingClientRect();
        const inside = Array.from(document.querySelectorAll('.rail-label')).every((el) => {
          const r = el.getBoundingClientRect();
          return (
            r.left >= board.left &&
            r.right <= board.right &&
            r.top >= board.top &&
            r.bottom <= board.bottom
          );
        });
        return (
          document.documentElement.scrollWidth <= innerWidth &&
          inside &&
          Math.abs(canvas.width - board.width) < 2 &&
          Math.abs(canvas.height - board.height) < 2
        );
      });
      assert.ok(allVisible, 'labels, canvas and page must fit');
      if (touch) {
        assert.ok(
          await p.locator('button:visible').evaluateAll((buttons) =>
            buttons.every((b) => {
              const r = b.getBoundingClientRect();
              return r.height >= 44 && r.width >= 44;
            }),
          ),
        );
      }
    };
    const release = async () => {
      await button('launch');
      await expectState('IN MOTION');
      assert.equal(await p.locator('[data-rail]:enabled').count(), 0);
      assert.equal(await p.locator('#launch').isDisabled(), true);
    };
    const failAndReset = async (angles, reason, detail, photo) => {
      const before = await read('delivered');
      await plan(angles);
      await release();
      await expectState('RETURN TO PLAN');
      assert.equal(await p.locator('#result b').innerText(), reason);
      assert.match(await read('result'), detail);
      assert.equal(await read('delivered'), before);
      assert.equal(await p.locator('#next').isVisible(), false);
      if (reason === 'TIMEOUT') assert.equal(await read('time'), '14.00s');
      if (photo) await shot(photo);
      console.log(
        'Bay',
        await read('levelTitle'),
        angles.join(','),
        (await read('result')).replace('\n', ' | '),
        await read('time'),
      );
      const path = await p.locator('#current').getAttribute('points');
      assert.ok(path.length > 20);
      await button('reset');
      await expectState('READY');
      assert.equal(await read('scans'), '0 / ' + angles.length);
      assert.equal(await read('time'), '0.00s');
      assert.equal(await read('velocity'), '0.0 m/s');
      assert.equal(await p.locator('#previous').getAttribute('points'), path);
      assert.equal(await p.locator('#current').getAttribute('points'), '');
      assert.deepEqual(
        await p
          .locator('[aria-pressed=true]')
          .evaluateAll((bs) => bs.map((b) => Number(b.dataset.angle))),
        angles,
      );
    };

    await p.goto(url);
    await expectState('READY');
    await p.locator('.goal-label').waitFor();
    await layout();
    await shot(touch ? 'mobile-initial' : 'desktop-initial');
    if (touch) {
      for (const viewport of [
        { width: 320, height: 700 },
        { width: 844, height: 390 },
        { width: 390, height: 844 },
      ]) {
        await p.setViewportSize(viewport);
        await p.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
        );
        await layout();
      }
      console.log(
        'Responsive canvas checked at 320x700, 844x390 and back to 390x844. Touch targets >=44 CSS px.',
      );
    }
    if (!touch) {
      const board = await p.locator('canvas').screenshot();
      await p.keyboard.press('1');
      assert.equal(await read('angle-0'), '-28°');
      assert.notDeepEqual(await p.locator('canvas').screenshot(), board);
      await p.keyboard.press('Space');
      await expectState('IN MOTION');
      await p.keyboard.press('1');
      assert.equal(await read('angle-0'), '-28°');
      await p.keyboard.press('r');
      await expectState('READY');
      assert.equal(await read('velocity'), '0.0 m/s');
      console.log('Keyboard 1 changed rendered canvas. Space, in-flight lock and R verified.');
      await failAndReset([0, 0, 0], 'TIMEOUT', /14 s/);
    }
    await failAndReset(
      [-28, 0, 0],
      'MISSED RECEIVER',
      /0.18 m too far right/,
      touch ? 'mobile-miss' : 'desktop-miss',
    );
    console.log('Reset clears speed, clock and scans, preserves presets and trajectory.');
    for (const [i, angles] of routes.entries()) {
      assert.equal(await read('levelTitle'), '0' + (i + 1) + ' / ' + titles[i]);
      await layout();
      if (!touch && i === 2) await failAndReset([-16, -27, 0], 'OUT OF BOUNDS', /right boundary/);
      if (!touch && i === 3)
        await failAndReset(
          [-35, -17, -15, -36],
          'MISSING RAIL SCAN',
          /rail 4 was skipped/,
          'bay-4-missing',
        );
      await plan(angles);
      if (!touch && i === 2) await shot('spring-plan');
      await release();
      await expectState('DELIVERED');
      assert.equal(await read('delivered'), i + 1 + ' / 4');
      assert.equal(await read('scans'), angles.length + ' / ' + angles.length);
      assert.equal(await p.locator('.rail-label.scanned').count(), angles.length);
      assert.ok(parseFloat(await read('velocity')) > 0);
      await layout();
      if (!touch) await shot('bay-' + (i + 1) + '-delivered');
      else if (i === 3) await shot('mobile-complete');
      console.log(
        'Bay',
        i + 1,
        angles.join(','),
        'DELIVERED',
        await read('time'),
        'scans',
        await read('scans'),
      );
      if (i < 3) {
        await button('next');
        await expectState('READY');
        assert.equal(await read('tries'), '0');
        assert.equal(await p.locator('#previous').getAttribute('points'), '');
      }
    }
    assert.match(await read('result'), /MISSION COMPLETE/);
    await button('restart');
    await expectState('READY');
    assert.equal(await read('delivered'), '0 / 4');
    assert.equal(await read('tries'), '0');
    assert.equal(await read('levelTitle'), '01 / Loading dock');
    assert.equal(await read('scans'), '0 / 3');
    assert.equal(await p.locator('[aria-pressed=true][data-angle="0"]').count(), 3);
    assert.deepEqual(errors, []);
    console.log(
      target,
      'MISSION COMPLETE, new mission, canvas and labels fit, no console/page/request errors.',
    );
  } finally {
    await browser.close();
  }
}

try {
  await campaign(false);
  await campaign(true);
} finally {
  await server.close();
}
