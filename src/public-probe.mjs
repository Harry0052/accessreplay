import { createRequire } from 'node:module';
import { chromium } from 'playwright';
import { parseAriaSnapshot } from './aria-snapshot.mjs';
import { CATALOG, assertAllowedUrl } from './public-catalog.mjs';

const catalogById = new Map(CATALOG.map((entry) => [entry.id, entry]));

const require = createRequire(import.meta.url);
const playwrightVersion = require('playwright/package.json').version;

export const MAX_TABS = 80;
export const STOPS_AFTER_EXAMPLE = 5;
export const DESKTOP_VIEWPORT = { width: 1280, height: 900 };
export const MOBILE_VIEWPORT = { width: 390, height: 844 };
const NAME_LIMIT = 160;

function clip(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, NAME_LIMIT);
}

async function readFocus(page) {
  const info = await page.evaluate(() => {
    function betweenExample(el) {
      const start = document.getElementById('ex_start_sep');
      const end = document.getElementById('ex_end_sep');
      if (!start || !end || !el || el.ownerDocument !== start.ownerDocument) return false;
      const after = start.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING;
      const before = end.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING;
      return Boolean(after && before);
    }
    function deepest(doc, depth) {
      let el = doc.activeElement;
      let guard = 0;
      while (el && el.shadowRoot && el.shadowRoot.activeElement && guard < 6) {
        el = el.shadowRoot.activeElement;
        guard += 1;
      }
      if (el && el.tagName === 'IFRAME' && el.contentDocument && depth < 4) {
        const inner = deepest(el.contentDocument, depth + 1);
        if (inner && !inner.isBody) {
          const exampleFrame = el.classList.contains('app-example__frame') || !!el.closest('.app-example');
          return {
            ...inner,
            viaIframe: true,
            exampleFrame,
            iframeTitle: el.getAttribute('title') || '',
            inExample: inner.inExample || exampleFrame,
          };
        }
      }
      const cs = el ? getComputedStyle(el) : null;
      const width = cs ? Number.parseFloat(cs.outlineWidth) || 0 : 0;
      const rect = el ? el.getBoundingClientRect() : null;
      const onScreen = !!rect && rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < window.innerHeight;
      return {
        tag: el ? el.tagName : '',
        isBody: !el || el === doc.body || el === doc.documentElement,
        isIframe: !!el && el.tagName === 'IFRAME',
        iframeTitle: el && el.tagName === 'IFRAME' ? (el.getAttribute('title') || '') : '',
        embedHost: el && el.tagName === 'IFRAME' && el.src ? (() => { try { return new URL(el.src).hostname; } catch { return ''; } })() : '',
        inExample: !!(el && (el.closest && el.closest('#ex1, #ex_alertdialog') || betweenExample(el))),
        exampleFrame: !!(el && el.tagName === 'IFRAME' && (el.classList.contains('app-example__frame') || el.closest('.app-example'))),
        viaIframe: false,
        outline: !!(cs && cs.outlineStyle !== 'none' && width > 0),
        boxShadow: !!(cs && cs.boxShadow && cs.boxShadow !== 'none'),
        onScreen,
      };
    }
    return deepest(document, 0);
  });

  const ax = await snapshotInFocusedFrame(page);
  let role = ax?.role || '';
  let name = clip(ax?.name || '');
  if (!ax && info.isIframe) {
    role = 'iframe';
    name = clip(info.iframeTitle);
  } else if (!ax && info.isBody) {
    role = 'body';
  }

  return {
    role,
    name,
    tag: info.tag,
    inExample: !!info.inExample,
    exampleFrame: !!info.exampleFrame,
    viaIframe: !!info.viaIframe,
    iframeTitle: info.viaIframe || info.isIframe ? clip(info.iframeTitle) : '',
    embedHost: info.embedHost || '',
    outline: !!info.outline,
    boxShadow: !!info.boxShadow,
    onScreen: !!info.onScreen,
    isBody: !!info.isBody,
  };
}

async function openPage(context, url) {
  const allowed = assertAllowedUrl(url);
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const response = await page.goto(allowed.href, { waitUntil: 'load', timeout: 45000 });
  const status = response?.status() ?? 0;
  if (status !== 200) {
    throw new Error(`${url} returned HTTP ${status || 'no response'}`);
  }
  const finalUrl = assertAllowedUrl(page.url()).href;
  const ready = allowed.hostname === 'www.w3.org'
    ? '#ex1, #ex_alertdialog, #ex_start_sep'
    : /\/index\.html(?:$|\?)/.test(allowed.pathname)
      ? 'button, a, input, [role="tab"]'
      : 'a[href="#main-content"]';
  await page.locator(ready).first().waitFor({ state: 'attached', timeout: 10000 });
  await page.waitForTimeout(400);
  return { page, finalUrl, httpStatus: status };
}

async function snapshotInFocusedFrame(page) {
  let chosen = page.mainFrame();
  for (const frame of page.frames()) {
    const active = await frame.evaluate(() => {
      const el = document.activeElement;
      return !!(el && el !== document.body && el !== document.documentElement && el.tagName !== 'IFRAME');
    }).catch(() => false);
    if (active) chosen = frame;
  }
  const count = await chosen.locator(':focus').count().catch(() => 0);
  if (count < 1) return null;
  return parseAriaSnapshot(await chosen.locator(':focus').nth(count - 1).ariaSnapshot());
}

function publishStop(stop, index) {
  return {
    index,
    role: stop.role,
    name: stop.name,
    tag: stop.tag,
    inExample: !!stop.inExample,
    viaIframe: !!stop.viaIframe,
    iframeTitle: stop.iframeTitle || '',
    embedHost: stop.embedHost || '',
    outline: !!stop.outline,
    boxShadow: !!stop.boxShadow,
    onScreen: !!stop.onScreen,
  };
}

async function measureTabs(page, exampleKind) {
  const stops = [];
  let exampleAt = null;
  for (let index = 1; index <= MAX_TABS; index += 1) {
    await page.keyboard.press('Tab');
    const stop = await readFocus(page);
    if (exampleKind === 'govuk-iframe') stop.inExample = stop.viaIframe && stop.exampleFrame;
    const isBody = stop.isBody || stop.role === 'body';
    stops.push(publishStop(stop, index));
    if (stop.inExample && exampleAt === null) exampleAt = index;
    if (isBody && index > 1) break;
    if (exampleAt !== null && index >= exampleAt + STOPS_AFTER_EXAMPLE) break;
  }
  return { stops, exampleAt };
}

async function measurePage(browser, entry, viewport) {
  const context = await browser.newContext({ viewport, locale: 'en-GB' });
  try {
    const opened = await openPage(context, entry.url);
    const counts = await opened.page.evaluate(() => ({
      navLinks: document.querySelectorAll('nav a').length,
      links: document.querySelectorAll('a').length,
    }));
    let exampleUrl = null;
    if (entry.example === 'govuk-iframe') {
      const src = await opened.page.locator('iframe.app-example__frame').first().getAttribute('src');
      if (src) exampleUrl = assertAllowedUrl(new URL(src, opened.finalUrl).href).href;
    }
    const { stops, exampleAt } = await measureTabs(opened.page, entry.example);
    const exampleStop = exampleAt ? stops[exampleAt - 1] : null;
    return {
      id: entry.id,
      publisher: entry.publisher,
      component: entry.component,
      url: entry.url,
      finalUrl: opened.finalUrl,
      httpStatus: opened.httpStatus,
      title: clip(await opened.page.title()),
      licence: entry.licence,
      licenceUrl: entry.licenceUrl,
      domNavLinks: counts.navLinks,
      domLinks: counts.links,
      exampleUrl,
      reachedExample: exampleAt !== null,
      tabsToExample: exampleAt,
      exampleFirstName: exampleStop?.name || '',
      stops,
    };
  } finally {
    await context.close();
  }
}

async function firstStops(browser, url, viewport, limit) {
  const context = await browser.newContext({ viewport, locale: 'en-GB' });
  try {
    const opened = await openPage(context, url);
    const stops = [];
    for (let index = 1; index <= limit; index += 1) {
      await opened.page.keyboard.press('Tab');
      stops.push(publishStop(await readFocus(opened.page), index));
    }
    return { page: opened.page, context, stops, finalUrl: opened.finalUrl };
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function patternProbes(browser, byId) {
  const probes = [];
  const dialogPage = byId.get('apg-dialog');
  const tabsPage = byId.get('apg-tabs');
  const accordionPage = byId.get('apg-accordion');
  const alertPage = byId.get('apg-alertdialog');
  const govAccordion = byId.get('govuk-accordion');
  const govTabs = byId.get('govuk-tabs');

  probes.push(await dialogProbe(browser, dialogPage, 'apg-dialog-escape', '[role="dialog"]', 'W3C modal dialog: Enter, then Escape'));
  probes.push(await dialogProbe(browser, alertPage, 'apg-alertdialog-escape', '[role="alertdialog"], [role="dialog"]', 'W3C alert dialog: Enter, then Escape'));
  probes.push(await tabsProbe(browser, tabsPage));
  probes.push(await accordionProbe(browser, accordionPage.url, '#ex1 button', 'apg-accordion-toggle', 'W3C accordion: Enter on the first header'));
  if (govAccordion?.exampleUrl) {
    probes.push(await accordionProbe(browser, govAccordion.exampleUrl, 'button', 'govuk-accordion-toggle', 'GOV.UK accordion example: Enter on the first button'));
  }
  if (govTabs?.exampleUrl) probes.push(await govTabsProbe(browser, govTabs.exampleUrl));
  probes.push(await rejectProbe(browser, govAccordion.url));
  probes.push(await mobileProbe(browser, govAccordion.url));
  return probes;
}

async function dialogProbe(browser, entry, id, dialogSelector, label) {
  const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT, locale: 'en-GB' });
  try {
    const opened = await openPage(context, entry.url);
    const openerSelector = catalogById.get(entry.id)?.openerSelector || '#ex1 button';
    const opener = opened.page.locator(openerSelector).first();
    await opener.waitFor({ timeout: 8000 });
    const openerName = clip(parseAriaSnapshot(await opener.ariaSnapshot()).name);
    const openerRole = parseAriaSnapshot(await opener.ariaSnapshot()).role;
    await opener.focus();
    await opened.page.keyboard.press('Enter');
    await opened.page.waitForTimeout(250);
    const inside = await readFocus(opened.page);
    const focusEnteredDialog = await opened.page.evaluate((selector) => {
      const el = document.activeElement;
      return !!(el && el.closest(selector));
    }, dialogSelector);
    await opened.page.keyboard.press('Escape');
    await opened.page.waitForTimeout(250);
    const back = await readFocus(opened.page);
    const returned = back.name === openerName && back.role === openerRole;
    return {
      id,
      pageId: entry.id,
      url: entry.url,
      label,
      openerName,
      focusEnteredDialog,
      focusedRole: inside.role,
      focusedName: inside.name,
      escapeReturnedToOpener: returned,
      returnedRole: back.role,
      returnedName: back.name,
      facts: [
        { name: 'Opener', value: `${openerRole || 'control'} ${openerName}` },
        { name: 'Focus after Enter', value: `${inside.role || 'control'} ${inside.name}`.trim() },
        { name: 'Focus inside the dialog', value: focusEnteredDialog ? 'yes' : 'no' },
        { name: 'Focus after Escape', value: `${back.role || 'control'} ${back.name}`.trim() },
        { name: 'Returned to the opener', value: returned ? 'yes' : 'no' },
      ],
    };
  } finally {
    await context.close();
  }
}

async function tabsProbe(browser, entry) {
  const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT, locale: 'en-GB' });
  try {
    const opened = await openPage(context, entry.url);
    const tab = opened.page.locator('#ex1 [role="tab"]').first();
    await tab.waitFor({ timeout: 8000 });
    await tab.focus();
    const beforeName = clip(parseAriaSnapshot(await tab.ariaSnapshot()).name);
    const beforeSelected = await tab.getAttribute('aria-selected');
    await opened.page.keyboard.press('ArrowRight');
    await opened.page.waitForTimeout(200);
    const after = await readFocus(opened.page);
    const afterSelected = await opened.page.evaluate(() => document.activeElement?.getAttribute('aria-selected') || '');
    return {
      id: 'apg-tabs-arrow',
      pageId: entry.id,
      url: entry.url,
      label: 'W3C automatic tabs: Arrow Right',
      beforeName,
      beforeSelected,
      afterName: after.name,
      afterRole: after.role,
      afterSelected,
      moved: after.name !== beforeName,
      facts: [
        { name: 'Focused tab before Arrow Right', value: `${beforeName} (aria-selected=${beforeSelected})` },
        { name: 'Focused control after Arrow Right', value: `${after.role} ${after.name}`.trim() },
        { name: 'aria-selected after Arrow Right', value: afterSelected || 'absent' },
        { name: 'Accessible name changed', value: after.name !== beforeName ? 'yes' : 'no' },
      ],
    };
  } finally {
    await context.close();
  }
}

async function accordionProbe(browser, url, selector, id, label) {
  const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT, locale: 'en-GB' });
  try {
    const opened = await openPage(context, url);
    const button = opened.page.locator(selector).first();
    await button.waitFor({ timeout: 8000 });
    await button.focus();
    const name = clip(parseAriaSnapshot(await button.ariaSnapshot()).name);
    const before = await button.getAttribute('aria-expanded');
    await opened.page.keyboard.press('Enter');
    await opened.page.waitForTimeout(200);
    const after = await button.getAttribute('aria-expanded');
    return {
      id,
      url,
      label,
      buttonName: name,
      expandedBefore: before,
      expandedAfter: after,
      changed: before !== after,
      facts: [
        { name: 'Button', value: name },
        { name: 'aria-expanded before Enter', value: before ?? 'absent' },
        { name: 'aria-expanded after Enter', value: after ?? 'absent' },
        { name: 'Value changed', value: before !== after ? 'yes' : 'no' },
      ],
    };
  } finally {
    await context.close();
  }
}

async function govTabsProbe(browser, url) {
  const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT, locale: 'en-GB' });
  try {
    const opened = await openPage(context, url);
    const tab = opened.page.locator('[role="tab"]').first();
    await tab.waitFor({ timeout: 8000 });
    await tab.focus();
    const beforeName = clip(parseAriaSnapshot(await tab.ariaSnapshot()).name);
    const beforeSelected = await tab.getAttribute('aria-selected');
    await opened.page.keyboard.press('ArrowRight');
    await opened.page.waitForTimeout(200);
    const after = await readFocus(opened.page);
    const afterSelected = await opened.page.evaluate(() => document.activeElement?.getAttribute('aria-selected') || '');
    return {
      id: 'govuk-tabs-arrow',
      url,
      label: 'GOV.UK tabs example: Arrow Right',
      beforeName,
      beforeSelected,
      afterName: after.name,
      afterRole: after.role,
      afterSelected,
      moved: after.name !== '' && after.name !== beforeName,
      facts: [
        { name: 'Focused tab before Arrow Right', value: `${beforeName} (aria-selected=${beforeSelected})` },
        { name: 'Focused control after Arrow Right', value: `${after.role} ${after.name}`.trim() },
        { name: 'aria-selected after Arrow Right', value: afterSelected || 'absent' },
        { name: 'Accessible name changed', value: after.name !== beforeName ? 'yes' : 'no' },
      ],
    };
  } finally {
    await context.close();
  }
}

function skipIndex(stops) {
  const index = stops.findIndex((stop) => /skip to (main )?content/i.test(stop.name || '') && stop.name.length < 80);
  return index === -1 ? null : index + 1;
}

async function rejectProbe(browser, url) {
  const context = await browser.newContext({ viewport: DESKTOP_VIEWPORT, locale: 'en-GB' });
  try {
    const opened = await openPage(context, url);
    const button = opened.page.getByRole('button', { name: 'Reject analytics cookies' });
    await button.waitFor({ timeout: 8000 });
    const rejectedLabel = clip(parseAriaSnapshot(await button.ariaSnapshot()).name);
    await button.click();
    await opened.page.waitForTimeout(400);
    const stops = [];
    for (let index = 1; index <= 6; index += 1) {
      await opened.page.keyboard.press('Tab');
      const stop = await readFocus(opened.page);
      stops.push(publishStop(stop, index));
    }
    return {
      id: 'govuk-reject-cookies',
      url,
      label: 'GOV.UK accordion page after Reject analytics cookies',
      rejectedLabel,
      firstName: stops[0]?.name || '',
      skipStop: skipIndex(stops),
      stops,
      facts: [
        { name: 'Choice activated', value: rejectedLabel },
        { name: 'First Tab stop afterwards', value: stops[0]?.name || 'none' },
        { name: 'Skip-link stop afterwards', value: String(skipIndex(stops) ?? 'not in the first 6') },
      ],
    };
  } finally {
    await context.close();
  }
}

async function mobileProbe(browser, url) {
  const held = await firstStops(browser, url, MOBILE_VIEWPORT, 6);
  try {
    return {
      id: 'govuk-accordion-mobile',
      url,
      label: 'GOV.UK accordion page, 390 pixel width, first six Tab stops',
      viewport: MOBILE_VIEWPORT,
      firstName: held.stops[0]?.name || '',
      skipStop: skipIndex(held.stops),
      stops: held.stops,
      facts: held.stops.map((stop) => ({ name: `Stop ${stop.index}`, value: `${stop.role} ${stop.name}`.trim() })),
    };
  } finally {
    await held.context.close();
  }
}

async function once(label, fn) {
  try {
    return await fn();
  } catch (error) {
    try {
      return await fn();
    } catch (second) {
      const reason = second instanceof Error ? second.message : String(second);
      throw new Error(`${label} failed: ${reason}`, { cause: second });
    }
  }
}

export async function runPublicProbe({ catalog = CATALOG, log = () => {} } = {}) {
  for (const entry of catalog) assertAllowedUrl(entry.url);
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const pages = [];
    for (const entry of catalog) {
      log(`measuring ${entry.id}`);
      const measured = await once(entry.id, () => measurePage(browser, entry, DESKTOP_VIEWPORT));
      pages.push(measured);
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    log('measuring pattern probes');
    const byId = new Map(pages.map((page) => [page.id, page]));
    const probes = await once('pattern probes', () => patternProbes(browser, byId));
    return {
      schemaVersion: '1.0.0',
      measuredAt: new Date().toISOString(),
      runtime: {
        node: process.version,
        playwright: playwrightVersion,
        chromium: browser.version(),
        viewport: DESKTOP_VIEWPORT,
        locale: 'en-GB',
        maxTabs: MAX_TABS,
        stopsAfterExample: STOPS_AFTER_EXAMPLE,
        storage: 'fresh context per page, no cookies',
      },
      method: 'From a fresh Chromium context, press Tab from the document start. Role and accessible name come from Playwright ariaSnapshot on the focused node, which reads the Chromium accessibility tree. On W3C APG pages the example region is #ex1. On GOV.UK pages the example is the first focus inside iframe.app-example__frame. Recording stops five stops after the example, at 80 tabs, or when focus returns to the body. This is not a conformance audit and it does not record a screen reader.',
      pages,
      probes,
    };
  } finally {
    await browser.close();
  }
}
