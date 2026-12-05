export const ALLOWED_HOSTS = new Set([
  'www.w3.org',
  'design-system.service.gov.uk',
]);

export const W3C_LICENCE = 'W3C Software License';
export const W3C_LICENCE_URL = 'https://www.w3.org/copyright/software-license-2023/';
export const OGL_LICENCE = 'Open Government Licence v3.0';
export const OGL_LICENCE_URL = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';

const apg = (entry) => ({
  publisher: 'W3C APG',
  example: 'ex1',
  licence: W3C_LICENCE,
  licenceUrl: W3C_LICENCE_URL,
  ...entry,
});

const govuk = (entry) => ({
  publisher: 'GOV.UK Design System',
  example: 'govuk-iframe',
  licence: OGL_LICENCE,
  licenceUrl: OGL_LICENCE_URL,
  ...entry,
});

export const CATALOG = [
  apg({
    id: 'apg-dialog',
    component: 'Modal dialog',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog/',
  }),
  apg({
    id: 'apg-alertdialog',
    component: 'Alert dialog',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/examples/alertdialog/',
    openerSelector: '#notes_discard',
  }),
  apg({
    id: 'apg-tabs',
    component: 'Tabs with automatic activation',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/',
  }),
  apg({
    id: 'apg-accordion',
    component: 'Accordion',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/accordion/examples/accordion/',
  }),
  apg({
    id: 'apg-menu-button',
    component: 'Menu button',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-links/',
  }),
  apg({
    id: 'apg-combobox',
    component: 'Combobox with list autocomplete',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/',
  }),
  apg({
    id: 'apg-disclosure',
    component: 'Disclosure navigation',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/',
  }),
  apg({
    id: 'apg-checkbox',
    component: 'Checkbox',
    url: 'https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/examples/checkbox/',
  }),
  govuk({
    id: 'govuk-accordion',
    component: 'Accordion',
    url: 'https://design-system.service.gov.uk/components/accordion/',
  }),
  govuk({
    id: 'govuk-tabs',
    component: 'Tabs',
    url: 'https://design-system.service.gov.uk/components/tabs/',
  }),
  govuk({
    id: 'govuk-button',
    component: 'Button',
    url: 'https://design-system.service.gov.uk/components/button/',
  }),
  govuk({
    id: 'govuk-text-input',
    component: 'Text input',
    url: 'https://design-system.service.gov.uk/components/text-input/',
  }),
  govuk({
    id: 'govuk-checkboxes',
    component: 'Checkboxes',
    url: 'https://design-system.service.gov.uk/components/checkboxes/',
  }),
  govuk({
    id: 'govuk-radios',
    component: 'Radios',
    url: 'https://design-system.service.gov.uk/components/radios/',
  }),
  govuk({
    id: 'govuk-error-summary',
    component: 'Error summary',
    url: 'https://design-system.service.gov.uk/components/error-summary/',
  }),
  govuk({
    id: 'govuk-skip-link',
    component: 'Skip link',
    url: 'https://design-system.service.gov.uk/components/skip-link/',
  }),
];

export function assertAllowedUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`Refusing an unreadable URL: ${value}`);
  }
  if (url.protocol !== 'https:') {
    throw new Error(`Refusing a non-HTTPS URL: ${value}`);
  }
  if (!ALLOWED_HOSTS.has(url.hostname)) {
    throw new Error(`Refusing a host outside the public-page allowlist: ${url.hostname}`);
  }
  return url;
}
