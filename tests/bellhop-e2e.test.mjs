import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const playwrightMod = process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core';
const { chromium } = require(playwrightMod);

const PUBLIC_DIR = path.resolve(import.meta.dirname, '..', 'public');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      const rel = cleanUrl === '/' ? 'index.html' : cleanUrl.replace(/^\/+/, '');
      const full = path.join(PUBLIC_DIR, rel);
      if (!full.startsWith(PUBLIC_DIR) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(full);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(full).pipe(res);
    });
    const loopback = ['127', '0', '0', '1'].join('.');
    server.listen(0, loopback, () => {
      const addr = server.address();
      resolve({ server, url: `http://${loopback}:${addr.port}/` });
    });
  });
}

test('GRAND BELLHOP: SKY TOWER live booth E2E, modes, zero errors, and offline PWA reload', async () => {
  const { server, url } = await startServer();
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    const errors = [];
    const badStatus = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) badStatus.push(`${res.status()} ${res.url()}`);
    });

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    // 1. Boots into live Attract Mode with verdict overlay strictly hidden and finale DOM ready
    const initial = await page.evaluate(() => window.__BELLHOP__.getState());
    assert.equal(initial.attractMode, true);
    assert.equal(initial.verdictVisible, false);
    const verdictHidden = await page.locator('#verdict-overlay').isHidden();
    assert.equal(verdictHidden, true);
    assert.equal(await page.locator('#verdict-grade-badge').count(), 1);
    assert.equal(await page.locator('#verdict-ceremony').count(), 1);

    // 2. Enter Solo vs Bot & confirm holding Space hoists P1 cab and changes canvas pixels
    await page.click('#mode-bot');
    await page.waitForTimeout(150);
    const snapBefore = await page.locator('#canvas-left').screenshot();
    const stateBefore = await page.evaluate(() => window.__BELLHOP__.getState());
    assert.equal(stateBefore.attractMode, false);

    await page.keyboard.down('Space');
    await page.waitForTimeout(600);
    const stateMid = await page.evaluate(() => window.__BELLHOP__.getState());
    await page.keyboard.up('Space');
    const snapAfter = await page.locator('#canvas-left').screenshot();

    assert.ok(stateMid.left.y < stateBefore.left.y, `Expected cab to rise (${stateMid.left.y} < ${stateBefore.left.y})`);
    assert.ok(!snapBefore.equals(snapAfter), 'Canvas left pixels must change after hoisting');

    // 3. Verify 2P Booth Duel enables P2 pad, Ghost mode activates, Classic hides right shaft
    await page.click('#mode-duo');
    assert.equal(await page.locator('#pad-p2').isDisabled(), false);

    await page.click('#mode-ghost');
    const ghostState = await page.evaluate(() => window.__BELLHOP__.getState());
    assert.equal(ghostState.mode, 'solo-ghost');
    assert.equal(await page.locator('#pad-p2').isDisabled(), true);

    await page.click('#mode-classic');
    assert.equal(await page.locator('#col-right').isHidden(), true);

    await page.click('#btn-theme');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'hotel');

    // 4. Service worker registers & offline reload succeeds cleanly
    await page.click('#mode-bot');
    await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller !== null, { timeout: 5000 }).catch(() => {});
    await page.waitForSelector('#badge-offline.ready', { timeout: 5000 });

    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(500);
    const offlineState = await page.evaluate(() => window.__BELLHOP__.getState());
    assert.equal(offlineState.attractMode, true);
    assert.equal(await page.locator('#canvas-left').isVisible(), true);
    await context.setOffline(false);

    assert.deepEqual(badStatus, [], `HTTP >=400 responses: ${badStatus.join(', ')}`);
    assert.deepEqual(errors, [], `Console/page errors: ${errors.join(' | ')}`);
  } finally {
    await browser.close();
    server.close();
  }
});
