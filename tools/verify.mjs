// Re-run from the repository root. Generated logs contain child output only.
// Commands, directories and exit status are collected separately.
import { spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  cpSync,
  mkdirSync,
  openSync,
  closeSync,
  appendFileSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const fallback = process.argv.includes('--linux-browser');
if (fallback && (process.platform !== 'linux' || process.arch !== 'x64'))
  throw Error('The optional browser fixture targets Linux x64');
const temp = mkdtempSync(join(tmpdir(), 'gravity-'));
const manifest = 'docs/environment.txt';
const env = {
  ...process.env,
  npm_config_audit: 'false',
  npm_config_fund: 'false',
  npm_config_update_notifier: 'false',
};
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const command = fallback ? 'node tools/verify.mjs --linux-browser' : 'node tools/verify.mjs';
writeFileSync(
  manifest,
  [
    command,
    process.platform + ' ' + process.arch,
    'Node ' + process.version,
    'npm_config_audit=false npm_config_fund=false npm_config_update_notifier=false',
    'starter = standalone copy in a fresh temporary directory without parent node_modules',
    'Child stdout and stderr combined verbatim in docs/*.txt. Working directories are logical names.',
    '',
  ].join('\n'),
);
function report(text) {
  console.log(text);
  appendFileSync(manifest, text + '\n');
}

function run(where, cwd, args, stem) {
  const file = 'docs/' + stem + '.txt';
  const label = '[' + where + '] npm ' + args.join(' ');
  console.log('Running', label);
  const fd = openSync(file, 'w');
  let child;
  try {
    child = spawnSync(npm, args, {
      cwd,
      env,
      shell: process.platform === 'win32',
      stdio: ['ignore', fd, fd],
    });
  } finally {
    closeSync(fd);
  }
  const output = readFileSync(file, 'utf8');
  process.stdout.write(output);
  report(label + ' -> ' + file + ' | exit ' + child.status);
  if (child.error) throw child.error;
  if (child.status !== 0) throw Error(label + ' failed');
}
try {
  run('root', '.', ['--version'], 'npm-version');
  run('root', '.', ['ci'], 'reference-install');
  for (const name of ['playcanvas', 'vite', 'playwright-core']) {
    const pkg = JSON.parse(readFileSync('node_modules/' + name + '/package.json', 'utf8'));
    report(name + ' ' + pkg.version);
  }
  run('root', '.', ['test'], 'physics-test');
  run('root', '.', ['run', 'build'], 'build');
  if (fallback) {
    run('tools/chromium', 'tools/chromium', ['ci'], 'linux-browser-install');
    process.env.TMPDIR = temp;
    const { default: chromium } = await import(
      './chromium/node_modules/@sparticuz/chromium/build/index.js'
    );
    env.CHROMIUM_PATH = await chromium.executablePath();
    env.XDG_CACHE_HOME = join(temp, 'cache');
    env.CHROMIUM_SINGLE_PROCESS = '1';
    report(
      'Browser tests use @sparticuz/chromium 158.0.1 via executablePath(), CHROMIUM_PATH=<temporary binary>, XDG_CACHE_HOME=<temporary cache>, CHROMIUM_SINGLE_PROCESS=1',
    );
  } else {
    report(
      'Browser tests use ' +
        (env.CHROMIUM_PATH ? 'CHROMIUM_PATH' : 'Playwright default Chromium') +
        ', single process = ' +
        (env.CHROMIUM_SINGLE_PROCESS === '1'),
    );
  }
  const starter = join(temp, 'starter');
  mkdirSync(starter);
  for (const file of [
    '.nvmrc',
    'LICENSE',
    'README.md',
    'REQUIREMENTS.md',
    'index.html',
    'package.json',
    'package-lock.json',
    'src',
    'public',
    'vite.config.js',
    'layouts.mjs',
  ]) {
    cpSync('starter/' + file, join(starter, file), { recursive: true });
  }
  run('starter', starter, ['ci'], 'starter-install');
  run('starter', starter, ['run', 'build'], 'starter-build');
  run('starter', starter, ['run', 'test:browser'], 'starter-browser-test');
  cpSync(join(starter, 'starter.png'), 'docs/starter.png');
  // Replace only the generated starter build. Do not merge obsolete hashed assets.
  rmSync('starter/dist', { recursive: true, force: true });
  cpSync(join(starter, 'dist'), 'starter/dist', { recursive: true });
  run('root', '.', ['run', 'test:dev'], 'dev-test');
  run('root', '.', ['run', 'test:browser'], 'browser-test');
  report('All subprocesses passed.');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
