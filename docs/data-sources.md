# Data sources

The published numbers come from one Chromium measurement of public pages. The file is `data/public-findings.json`.

| Item | Value |
| --- | --- |
| Measured | 4 December 2026, 23:51:17 UTC |
| Second run | 4 December 2026, 23:54:24 UTC. Same stops and probes. See `docs/validation.md`. |
| Tab-stop rows | 719 |
| Pattern rows | 8 |
| Total rows | 727 |
| Pages | 16 |
| sha256 | `311a1af523c373dca24944f826fd1fa5d9787981bafe3a5b9fa79375fee1faa6` |
| Bytes | 261959 |

A row is one recorded Tab stop, or one pattern probe. The probe does not copy page HTML. Accessible names are short labels from the Chromium accessibility tree, clipped at 160 characters.

## W3C ARIA Authoring Practices Guide

Eight example pages on `www.w3.org`. The pages link `rel="license"` to the W3C Software License.

- Licence: W3C Software License
- Licence URL: https://www.w3.org/copyright/software-license-2023/
- Publisher page: https://www.w3.org/WAI/ARIA/apg/

| Id | Example | URL |
| --- | --- | --- |
| apg-dialog | Modal dialog | https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog/ |
| apg-alertdialog | Alert dialog | https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/examples/alertdialog/ |
| apg-tabs | Tabs with automatic activation | https://www.w3.org/WAI/ARIA/apg/patterns/tabs/examples/tabs-automatic/ |
| apg-accordion | Accordion | https://www.w3.org/WAI/ARIA/apg/patterns/accordion/examples/accordion/ |
| apg-menu-button | Menu button | https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-links/ |
| apg-combobox | Combobox with list autocomplete | https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/ |
| apg-disclosure | Disclosure navigation | https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/ |
| apg-checkbox | Checkbox | https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/examples/checkbox/ |

The disclosure index URL `…/patterns/disclosure/examples/disclosure/` returned HTTP 404 on 4 December 2026. The survey uses the disclosure navigation example instead.

## GOV.UK Design System

Eight component pages on `design-system.service.gov.uk`. The site footer states the Open Government Licence for page content, except where otherwise stated.

- Licence: Open Government Licence v3.0
- Licence URL: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/
- Publisher page: https://design-system.service.gov.uk/

The component implementation in the `govuk-frontend` project is MIT licensed. This repository does not vendor that code. The measurements are of the published pages.

| Id | Component | URL | Example frame |
| --- | --- | --- | --- |
| govuk-accordion | Accordion | https://design-system.service.gov.uk/components/accordion/ | `/components/accordion/default/index.html` |
| govuk-tabs | Tabs | https://design-system.service.gov.uk/components/tabs/ | `/components/tabs/default/index.html` |
| govuk-button | Button | https://design-system.service.gov.uk/components/button/ | `/components/button/default/index.html` |
| govuk-text-input | Text input | https://design-system.service.gov.uk/components/text-input/ | `/components/text-input/default/index.html` |
| govuk-checkboxes | Checkboxes | https://design-system.service.gov.uk/components/checkboxes/ | `/components/checkboxes/default/index.html` |
| govuk-radios | Radios | https://design-system.service.gov.uk/components/radios/ | `/components/radios/default/index.html` |
| govuk-error-summary | Error summary | https://design-system.service.gov.uk/components/error-summary/ | `/components/error-summary/default/index.html` |
| govuk-skip-link | Skip link | https://design-system.service.gov.uk/components/skip-link/ | `/components/skip-link/default/index.html` |

Example-frame paths were read from the first `iframe.app-example__frame` on each documentation page during the run. The absolute URLs are in `exampleUrl` in the JSON.

## What is not a data source

`fixtures/shop` is an original MIT-licensed regression lab for the journey runner. It is not a sample of a real shop, and it is not the source of the 727 rows. Refresh the public file with `node cli.mjs probe-public`. That command is the only supported way to replace these rows.
