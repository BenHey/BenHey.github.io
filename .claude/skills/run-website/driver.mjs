#!/usr/bin/env node
// Drive the locally served Jekyll site with headless Chrome over the DevTools
// protocol (no npm deps: uses Node's built-in WebSocket/fetch, Node >= 22).
//
//   node .claude/skills/run-website/driver.mjs [path ...] [--base URL] [--out DIR] [--full]
//
// Screenshots are capped at 2000px tall unless --full.
// For each path: screenshots at desktop/light, desktop/dark, mobile(390px)/light,
// reports JS console errors, failed same-origin requests, and horizontal overflow.
// On "/" it also clicks the theme toggle and checks <html data-theme> flips.
// Exit code 1 if any page had errors, a failed request, overflow, or a broken toggle.

import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  if (i < 0) return dflt;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const BASE = opt('--base', 'http://127.0.0.1:4000').replace(/\/$/, '');
const OUT = opt('--out', join(tmpdir(), 'website-shots'));
const FULL = args.includes('--full') && args.splice(args.indexOf('--full'), 1);
const MAX_H = FULL ? 16000 : 2000; // tall full-page shots are unreadable when viewed
const CHROME = process.env.CHROME ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PATHS = args.length ? args : ['/', '/blog/', '/news/', '/news/announcement_1/', '/does-not-exist/'];
const VIEWS = [
  { name: 'desktop-light', width: 1280, height: 900, mobile: false, scheme: 'light' },
  { name: 'desktop-dark', width: 1280, height: 900, mobile: false, scheme: 'dark' },
  { name: 'mobile-light', width: 390, height: 844, mobile: true, scheme: 'light' },
];

mkdirSync(OUT, { recursive: true });
const profile = mkdtempSync(join(tmpdir(), 'website-chrome-'));
const port = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 100 && !wsUrl; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    wsUrl = list.find((t) => t.type === 'page')?.webSocketDebuggerUrl;
  } catch { /* not up yet */ }
  if (!wsUrl) await sleep(100);
}
if (!wsUrl) { console.error('Chrome did not expose a DevTools page'); process.exit(2); }

const ws = new WebSocket(wsUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let nextId = 0;
const pending = new Map();
const listeners = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id && pending.has(m.id)) {
    const { resolve, reject } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? reject(new Error(m.error.message)) : resolve(m.result);
  } else if (m.method) listeners.forEach((f) => f(m));
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId;
  pending.set(id, { resolve, reject });
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) =>
  (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');
await send('Log.enable');

let problems = [];
let warnings = [];
const origin = new URL(BASE).origin;
const reqUrls = new Map();
listeners.push((m) => {
  if (m.method === 'Runtime.exceptionThrown') problems.push(`JS exception: ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push(`console.error: ${m.params.args.map((a) => a.value ?? a.description).join(' ')}`);
  if (m.method === 'Network.requestWillBeSent') reqUrls.set(m.params.requestId, m.params.request.url);
  if (m.method === 'Network.responseReceived') {
    const { url, status } = m.params.response;
    if (status >= 400 && url.startsWith(origin) && m.params.type !== 'Document')
      (url.endsWith('/favicon.ico') ? warnings : problems).push(`HTTP ${status}: ${url}`);
  }
  if (m.method === 'Network.loadingFailed' && !m.params.canceled) {
    const url = reqUrls.get(m.params.requestId) || '?';
    if (url.startsWith(origin)) problems.push(`load failed (${m.params.errorText}): ${url}`);
  }
});

const navigate = async (url) => {
  const loaded = new Promise((r) => listeners.push(function f(m) {
    if (m.method === 'Page.loadEventFired') { listeners.splice(listeners.indexOf(f), 1); r(); }
  }));
  const res = await send('Page.navigate', { url });
  await loaded;
  await sleep(150); // let theme.js DOMContentLoaded handler + fonts settle
  return res;
};
const shot = async (file) => {
  const { data } = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true,
    clip: await evaluate(`({x:0,y:0,width:document.documentElement.clientWidth,height:Math.min(document.documentElement.scrollHeight,${MAX_H}),scale:1})`) });
  await writeFile(file, Buffer.from(data, 'base64'));
};

let failed = false;
for (const path of PATHS) {
  const slug = path.replace(/[^a-z0-9]+/gi, '_').replace(/^_|_$/g, '') || 'home';
  for (const v of VIEWS) {
    problems = [];
    warnings = [];
    await send('Emulation.setDeviceMetricsOverride', { width: v.width, height: v.height, deviceScaleFactor: 1, mobile: v.mobile });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: v.scheme }] });
    await navigate(BASE + path);
    const info = await evaluate(`({ status: performance.getEntriesByType('navigation')[0]?.responseStatus,
      title: document.title, h1: document.querySelector('h1')?.textContent.trim(),
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      bg: getComputedStyle(document.body).backgroundColor })`);
    if (info.overflow > 0) problems.push(`horizontal overflow of ${info.overflow}px`);
    const file = join(OUT, `${slug}--${v.name}.png`);
    await shot(file);
    if (path === '/' && v.name === 'desktop-light') {
      const before = await evaluate(`document.documentElement.dataset.theme || '(unset)'`);
      await evaluate(`document.querySelector('.theme-toggle').click()`);
      const after = await evaluate(`document.documentElement.dataset.theme`);
      const bg = await evaluate(`getComputedStyle(document.body).backgroundColor`);
      await shot(join(OUT, `${slug}--toggled-dark.png`));
      if (after !== 'dark' || bg === info.bg) problems.push(`theme toggle broken (before=${before} after=${after} bg=${bg})`);
      else console.log(`  theme toggle: ${before} -> ${after}, bg ${info.bg} -> ${bg}`);
      await evaluate(`localStorage.removeItem('theme')`);
    }
    const expect404 = path.includes('does-not-exist');
    const statusOk = expect404 ? info.status === 404 : info.status === 200;
    if (!statusOk) problems.push(`unexpected HTTP ${info.status}`);
    const mark = problems.length ? 'FAIL' : 'ok  ';
    if (problems.length) failed = true;
    console.log(`${mark} ${path} [${v.name}] ${info.status} "${info.title}" h1="${info.h1}" -> ${file}`);
    for (const p of problems) console.log(`       - ${p}`);
    for (const w of warnings) console.log(`       ~ warning: ${w} (check the <link rel="icon"> tags)`);
  }
}

ws.close();
chrome.kill();
await sleep(200);
rmSync(profile, { recursive: true, force: true });
console.log(failed ? '\nSome checks FAILED' : '\nAll checks passed');
process.exit(failed ? 1 : 0);
