import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { preview } from 'vite';
import { levels } from './src/levels.js';

const server = await preview({ preview: { host: '127.0.0.1', port: 4189, strictPort: true } });
let browser;
try {
  const url = server.resolvedUrls.local[0];
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      '--disable-dev-shm-usage',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      ...(process.env.CHROMIUM_SINGLE_PROCESS === '1' ? ['--single-process', '--no-zygote'] : []),
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('requestfailed', (r) => errors.push('Request failure: ' + r.url()));
  page.on('request', (r) => {
    if (!r.url().startsWith(url) && !r.url().startsWith('data:')) errors.push('Off-origin request');
  });
  await page.goto(url);
  console.log('Starter preview', url, 'Node', process.version, 'Chromium', browser.version());
  const frames = [];
  for (const [i, l] of levels.entries()) {
    await page.getByText(l.name, { exact: true }).waitFor();
    assert.equal(await page.locator('#title').innerText(), l.name);
    const frame = await page.locator('canvas').screenshot();
    for (const other of frames) assert.notDeepEqual(frame, other);
    frames.push(frame);
    if (i === 3) await page.screenshot({ path: 'starter.png', fullPage: true });
    console.log('Layout', l.name, 'displayed', l.rails.length, 'rail inputs');
    await page.getByRole('button', { name: 'Next layout' }).click();
  }
  assert.equal(await page.locator('#title').innerText(), levels[0].name);
  await page.getByRole('button', { name: 'Previous layout' }).click();
  assert.equal(await page.locator('#title').innerText(), levels[3].name);
  assert.deepEqual(errors, []);
  console.log(
    'Four distinct canvas images. Next and Previous wrap. No page, console or request errors.',
  );
} finally {
  await browser?.close();
  await server.close();
}
