import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const server = await createServer({ server: { host: '127.0.0.1', port: 4185, strictPort: true } });
let browser;
try {
  await server.listen();
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: [
      '--disable-dev-shm-usage',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      ...(process.env.CHROMIUM_SINGLE_PROCESS === '1' ? ['--single-process', '--no-zygote'] : []),
    ],
  });
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  const url = server.resolvedUrls.local[0];
  console.log('Vite dev', url, 'Chromium', browser.version());
  await p.goto(url);
  await p.getByRole('button', { name: 'Rail 1: -28 degrees', exact: true }).click();
  assert.equal(await p.locator('#angle-0').innerText(), '-28°');
  await p.keyboard.press('Space');
  await p.getByText('IN MOTION', { exact: true }).waitFor();
  await p.getByText('1 / 3', { exact: true }).waitFor();
  await p.keyboard.press('r');
  await p.getByText('READY', { exact: true }).waitFor();
  assert.equal(await p.locator('#scans').innerText(), '0 / 3');
  assert.deepEqual(errors, []);
  console.log(
    'Dev entry ready, rail click, Space after angle selection, first scan and R reset passed. No console/page errors.',
  );
} finally {
  await browser?.close();
  await server.close();
}
