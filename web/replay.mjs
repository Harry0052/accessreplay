import { summarize } from './summary.mjs';

function element(name, className, text) {
  const node = document.createElement(name);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function factList(facts) {
  const list = element('dl', 'facts');
  for (const fact of facts || []) {
    list.append(element('dt', '', fact.name), element('dd', '', String(fact.value)));
  }
  return list;
}

function render(findings) {
  const summary = summarize(findings);
  document.querySelector('#title').textContent = summary.title;
  document.querySelector('#lead').textContent = summary.sentence;
  document.title = `AccessReplay — ${summary.title}`;
  const figures = document.querySelector('#figures');
  figures.replaceChildren();
  for (const figure of summary.figures) {
    const block = element('p', 'figure');
    block.append(element('strong', '', figure.value), element('span', '', figure.caption));
    figures.append(block);
  }
  const nuance = document.querySelector('#nuance');
  nuance.hidden = !summary.nuance;
  nuance.textContent = summary.nuance;
  document.querySelector('#source').textContent = summary.source;
  document.querySelector('#method').textContent = findings.method || '';

  const pages = document.querySelector('#pages');
  pages.replaceChildren();
  for (const page of findings.pages) {
    const card = element('article', 'page-card');
    const heading = element('h3');
    const link = element('a', '', page.component);
    link.href = page.url;
    heading.append(link);
    card.append(
      element('p', 'publisher', page.publisher),
      heading,
      element('p', '', `First stop: ${page.stops[0]?.name || 'none'}`),
      element('p', '', `Skip link: stop ${skipLabel(page)}`),
      element('p', '', page.reachedExample
        ? `Example at stop ${page.tabsToExample}: ${page.exampleFirstName || 'unnamed'}`
        : 'Example not reached within the tab cap'),
    );
    pages.append(card);
  }

  const select = document.querySelector('#page');
  select.replaceChildren();
  for (const page of findings.pages) {
    const option = element('option', '', `${page.publisher} — ${page.component}`);
    option.value = page.id;
    select.append(option);
  }
  const sourceLink = document.querySelector('#source-link');
  const status = document.querySelector('#page-status');
  const stops = document.querySelector('#stops');

  function show(id) {
    const page = findings.pages.find((item) => item.id === id) || findings.pages[0];
    sourceLink.href = page.url;
    sourceLink.textContent = `Open ${page.component} on ${page.publisher}`;
    status.textContent = page.reachedExample
      ? `${page.component}: ${page.stops.length} tab stops recorded, example at stop ${page.tabsToExample}.`
      : `${page.component}: ${page.stops.length} tab stops recorded. The example was not reached.`;
    stops.replaceChildren();
    for (const stop of page.stops) {
      const item = element('li');
      if (stop.inExample) item.classList.add('in-example');
      item.append(element('span', 'idx', String(stop.index)));
      const body = element('span', 'stop-body');
      const name = stop.name || (stop.embedHost ? `No accessible name (${stop.embedHost})` : 'No accessible name');
      const role = stop.tag === 'IFRAME' && stop.role && stop.role !== 'iframe'
        ? `iframe · ${stop.role}`
        : (stop.role || 'no role');
      body.append(element('span', 'role', role), element('span', 'name', name));
      item.append(body);
      if (stop.inExample) item.append(element('span', 'badge', 'example'));
      else if (/skip to (main )?content/i.test(stop.name) && stop.name.length < 80) item.append(element('span', 'badge', 'skip'));
      stops.append(item);
    }
  }

  select.addEventListener('change', () => show(select.value));
  if (findings.pages[0]) show(findings.pages[0].id);

  const probes = document.querySelector('#probes');
  probes.replaceChildren();
  for (const probe of findings.probes) {
    const card = element('article', 'probe');
    card.append(element('h3', '', probe.label), factList(probe.facts));
    probes.append(card);
  }
}

function skipLabel(page) {
  const index = page.stops.findIndex((stop) => /skip to (main )?content/i.test(stop.name || '') && stop.name.length < 80);
  return index === -1 ? 'not in the recorded stops' : String(index + 1);
}

async function init() {
  const title = document.querySelector('#title');
  try {
    const response = await fetch('./findings.json', { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`Findings request returned ${response.status}`);
    render(await response.json());
  } catch {
    title.textContent = 'The measurement file did not load.';
    document.querySelector('#lead').textContent = 'findings.json is missing or unreadable. Rebuild the demo from data/public-findings.json.';
  }
}

if (typeof document !== 'undefined') init();
