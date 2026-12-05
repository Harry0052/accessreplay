const SKIP_NAME = /skip to (main )?content/i;

export function skipStop(page) {
  const index = page.stops.findIndex((stop) => SKIP_NAME.test(stop.name || '') && stop.name.length < 80);
  return index === -1 ? null : index + 1;
}

function same(values) {
  return values.length > 0 && values.every((value) => value != null && value === values[0]);
}

function quote(value) {
  return `“${value}”`;
}

export function summarize(findings) {
  const pages = findings.pages || [];
  const probes = findings.probes || [];
  const gov = pages.filter((page) => page.publisher.startsWith('GOV.UK'));
  const apg = pages.filter((page) => page.publisher.startsWith('W3C'));
  const stopRows = pages.reduce((total, page) => total + page.stops.length, 0);
  const govFirst = gov.map((page) => page.stops[0]?.name || '');
  const govSkip = gov.map((page) => skipStop(page));
  const apgSkip = apg.map((page) => skipStop(page));
  const uniform = gov.length > 0
    && apg.length > 0
    && same(govFirst)
    && govFirst[0] !== ''
    && same(govSkip)
    && govSkip[0] > 1
    && same(apgSkip)
    && apgSkip[0] === 1;

  const mobile = probes.find((probe) => probe.id === 'govuk-accordion-mobile');
  const reject = probes.find((probe) => probe.id === 'govuk-reject-cookies');
  let title = 'Measured keyboard entry points';
  let sentence = `Across ${pages.length} public pages, GOV.UK skip-link stops were ${govSkip.map((item) => item ?? 'not found').join(', ') || 'not found'} and W3C skip-link stops were ${apgSkip.map((item) => item ?? 'not found').join(', ') || 'not found'}.`;
  const figures = [];
  if (uniform) {
    title = 'The skip link is not the first stop';
    sentence = `On all ${gov.length} GOV.UK Design System component pages measured here, a fresh Chromium profile reaches ${quote(govFirst[0])} on Tab stop 1. “Skip to main content” is stop ${govSkip[0]}. On all ${apg.length} W3C APG example pages, Tab stop 1 is ${quote(apg[0].stops[0].name)}.`;
    if (mobile && mobile.skipStop === govSkip[0] && mobile.firstName === govFirst[0]) {
      sentence += ` The same first stop and the same skip-link stop were measured again at a ${mobile.viewport.width} pixel width on the accordion page.`;
    }
    const at55 = gov.filter((page) => page.tabsToExample === 55);
    const not55 = gov.filter((page) => page.tabsToExample !== 55);
    if (at55.length >= 6 && not55.every((page) => page.tabsToExample === 56)) {
      sentence += ` From the top of the page, without using that skip link, the example's first control is Tab stop 55 on ${at55.length} of the GOV.UK pages`;
      if (not55.length > 0) {
        sentence += ` and stop ${not55[0].tabsToExample} on ${not55.map((page) => page.component).join(' and ')}`;
      }
      sentence += '.';
    }
    figures.push(
      {
        value: String(govSkip[0]),
        caption: `GOV.UK skip link, all ${gov.length} pages`,
      },
      {
        value: '1',
        caption: `W3C APG skip link, all ${apg.length} pages`,
      },
    );
    if (at55.length >= 6 && not55.every((page) => page.tabsToExample === 56)) {
      figures.push({
        value: '55',
        caption: `Tabs to the example on ${at55.length} GOV.UK pages, skip link not used`,
      });
    }
  }

  let nuance = '';
  if (reject && Number.isInteger(reject.skipStop)) {
    nuance = `On the accordion page only, activating ${quote(reject.rejectedLabel)} and tabbing from the top again put the skip link at stop ${reject.skipStop}${reject.firstName ? `, with ${quote(reject.firstName)} first` : ''}. The count above is the first visit, before that choice.`;
  }

  const measured = findings.measuredAt
    ? new Date(findings.measuredAt).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
    : 'an unrecorded date';

  return {
    title,
    sentence,
    nuance,
    figures,
    uniform,
    rowCount: stopRows + probes.length,
    stopRows,
    probeRows: probes.length,
    pageCount: pages.length,
    govCount: gov.length,
    apgCount: apg.length,
    measuredLabel: measured,
    source: `Sources: W3C ARIA Authoring Practices Guide examples (${findings.pages?.find((page) => page.publisher.startsWith('W3C'))?.licence || 'W3C Software License'}) and GOV.UK Design System component pages (${findings.pages?.find((page) => page.publisher.startsWith('GOV.UK'))?.licence || 'Open Government Licence v3.0'}). Measured ${measured}. ${stopRows} tab-stop rows and ${probes.length} pattern rows.`,
  };
}
