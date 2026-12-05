import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { chromium } from 'playwright';
import { parseAriaSnapshot } from '../src/aria-snapshot.mjs';
import { ALLOWED_HOSTS, CATALOG, assertAllowedUrl } from '../src/public-catalog.mjs';
import { summarize } from '../web/summary.mjs';

test('aria snapshots keep the role and the accessible name', () => {
  assert.deepEqual(parseAriaSnapshot('- button "Add Delivery Address"'), {
    role: 'button',
    name: 'Add Delivery Address',
  });
  assert.deepEqual(parseAriaSnapshot('- tab "Maria Ahlefeldt" [selected]'), {
    role: 'tab',
    name: 'Maria Ahlefeldt',
  });
  assert.deepEqual(
    parseAriaSnapshot('- \'link "Open this example in a new tab : accordion"\':\n  - /url: /components/accordion/default/'),
    { role: 'link', name: 'Open this example in a new tab : accordion' },
  );
  assert.deepEqual(parseAriaSnapshot('- button "Skip To Content, shortcut Alt + 0": Skip To Content (Alt+0)'), {
    role: 'button',
    name: 'Skip To Content, shortcut Alt + 0',
  });
  assert.deepEqual(parseAriaSnapshot('- link "ARIA Authoring Practices Guide (APG)":\n  - /url: /WAI/ARIA/apg/'), {
    role: 'link',
    name: 'ARIA Authoring Practices Guide (APG)',
  });
  assert.deepEqual(
    parseAriaSnapshot('- text: The code in this example is not intended for production environments.'),
    { role: 'text', name: 'The code in this example is not intended for production environments.' },
  );
});

test('the public probe refuses hosts outside the allowlist', () => {
  assert.equal(assertAllowedUrl('https://www.w3.org/WAI/ARIA/apg/').hostname, 'www.w3.org');
  assert.equal(assertAllowedUrl('https://design-system.service.gov.uk/components/button/').hostname, 'design-system.service.gov.uk');
  assert.throws(() => assertAllowedUrl('https://example.com/'), /allowlist/);
  assert.throws(() => assertAllowedUrl('http://www.w3.org/WAI/ARIA/apg/'), /non-HTTPS/);
  for (const entry of CATALOG) {
    const url = assertAllowedUrl(entry.url);
    assert.ok(ALLOWED_HOSTS.has(url.hostname));
  }
});

test('the headline is computed from the recorded stops', () => {
  const findings = {
    measuredAt: '2026-12-04T12:00:00.000Z',
    pages: [
      page('govuk-a', 'GOV.UK Design System', ['Accept analytics cookies', 'Reject analytics cookies', 'View cookies', 'Skip to main content']),
      page('govuk-b', 'GOV.UK Design System', ['Accept analytics cookies', 'Reject analytics cookies', 'View cookies', 'Skip to main content']),
      page('apg-a', 'W3C APG', ['Skip To Content, shortcut Alt + 0', 'Home']),
      page('apg-b', 'W3C APG', ['Skip To Content, shortcut Alt + 0', 'Home']),
    ],
    probes: [],
  };
  const summary = summarize(findings);
  assert.equal(summary.uniform, true);
  assert.equal(summary.rowCount, 12);
  assert.match(summary.sentence, /Tab stop 1/);
  assert.match(summary.sentence, /stop 4/);
  assert.equal(summary.figures[0].value, '4');
  assert.equal(summary.figures[1].value, '1');
});

test('committed findings match the catalogue and the docs', async () => {
  const raw = await readFile(new URL('../data/public-findings.json', import.meta.url));
  const findings = JSON.parse(raw.toString('utf8'));
  const summary = summarize(findings);
  assert.equal(findings.schemaVersion, '1.0.0');
  assert.equal(findings.pages.length, CATALOG.length);
  assert.deepEqual(findings.pages.map((item) => item.id), CATALOG.map((item) => item.id));
  let stops = 0;
  for (const page of findings.pages) {
    assert.equal(page.httpStatus, 200);
    assert.equal(new URL(page.finalUrl).hostname, new URL(page.url).hostname);
    assert.ok(page.licence && page.licenceUrl);
    assert.ok(page.stops.length > 0);
    stops += page.stops.length;
    page.stops.forEach((stop, index) => {
      assert.equal(stop.index, index + 1);
      assert.equal(typeof stop.name, 'string');
      assert.equal(typeof stop.role, 'string');
    });
  }
  assert.equal(summary.stopRows, stops);
  assert.equal(summary.rowCount, stops + findings.probes.length);
  assert.ok(findings.probes.length >= 6);
  const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');
  const sources = await readFile(new URL('../docs/data-sources.md', import.meta.url), 'utf8');
  const validation = await readFile(new URL('../docs/validation.md', import.meta.url), 'utf8');
  assert.ok(readme.includes(summary.sentence), 'README is missing the measured headline');
  assert.ok(sources.includes(String(summary.rowCount)), 'data-sources.md is missing the row count');
  assert.ok(validation.includes(String(summary.rowCount)), 'validation.md is missing the row count');
  const digest = createHash('sha256').update(raw).digest('hex');
  assert.ok(sources.includes(digest), 'data-sources.md is missing the findings sha256');
  assert.match(sources, /W3C Software License/);
  assert.match(sources, /Open Government Licence v3\.0/);
  assert.doesNotMatch(validation, /no external dataset|synthetic only/i);
});

function page(id, publisher, names) {
  return {
    id,
    publisher,
    component: id,
    url: 'https://example.invalid/',
    stops: names.map((name, index) => ({ index: index + 1, role: 'link', name, inExample: false })),
  };
}

function serve(directory) {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.mjs': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
  };
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://127.0.0.1');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/accessreplay' || pathname === '/accessreplay/') pathname = '/accessreplay/index.html';
    if (!pathname.startsWith('/accessreplay/')) {
      response.writeHead(404);
      response.end('not found');
      return;
    }
    const relative = pathname.slice('/accessreplay/'.length);
    const file = path.join(directory, relative);
    if (!file.startsWith(directory)) {
      response.writeHead(403);
      response.end('forbidden');
      return;
    }
    try {
      const body = await readFile(file);
      response.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
      response.end(body);
    } catch {
      response.writeHead(404);
      response.end('not found');
    }
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

test('the static demo renders the measured headline under /accessreplay/', async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'accessreplay-demo-'));
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['scripts/export-demo.mjs', directory], { stdio: 'inherit' });
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`export exited ${code}`))));
  });
  const findings = JSON.parse(await readFile(new URL('../data/public-findings.json', import.meta.url), 'utf8'));
  const summary = summarize(findings);
  const server = await serve(directory);
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  try {
    const port = server.address().port;
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto(`http://127.0.0.1:${port}/accessreplay/`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.querySelector('#title').textContent.startsWith('Loading'));
    assert.equal(await page.locator('h1').innerText(), summary.title);
    assert.equal(await page.locator('#lead').innerText(), summary.sentence);
    const second = findings.pages[1];
    await page.selectOption('#page', second.id);
    await page.waitForFunction(
      (expected) => document.querySelector('#page-status').textContent.includes(expected),
      second.component,
    );
    const firstStop = await page.locator('#stops li').first().innerText();
    assert.match(firstStop, new RegExp(second.stops[0].name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(overflow <= 1, `desktop page overflows by ${overflow}px`);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.skip').focus();
    const skipVisible = await page.evaluate(() => {
      const skip = document.querySelector('.skip');
      const rect = skip.getBoundingClientRect();
      return rect.top >= 0 && rect.top < 200;
    });
    assert.equal(skipVisible, true);
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(mobileOverflow <= 1, `mobile page overflows by ${mobileOverflow}px`);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
