# Third-party notices

AccessReplay is original code under the MIT license in `LICENSE`.

## Runtime dependencies

These packages are installed from the lockfile and are not modified.

| Package | Version | License | Source |
| --- | --- | --- | --- |
| playwright | 1.65.1 | Apache-2.0 | https://github.com/microsoft/playwright |
| @axe-core/playwright | 4.14.0 | MPL-2.0 | https://github.com/dequelabs/axe-core-npm |
| axe-core | 4.14.1 | MPL-2.0 | https://github.com/dequelabs/axe-core |

Playwright's Chromium build is downloaded by `npx playwright install chromium` and is not vendored. axe-core is a supplemental scan for the local fixture runner. It does not decide the public-page findings.

## Public pages that were measured

The survey stores roles, accessible names, and focus facts. It does not copy page HTML or documentation prose.

| Publisher | Licence | Licence URL |
| --- | --- | --- |
| W3C ARIA Authoring Practices Guide examples | W3C Software License | https://www.w3.org/copyright/software-license-2023/ |
| GOV.UK Design System component pages | Open Government Licence v3.0 | https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/ |

The GOV.UK Design System implementation in `govuk-frontend` is MIT licensed. This repository does not vendor that code. The measured pages are the published documentation, whose footer states the Open Government Licence.

## Local fixtures

The shop, journeys, and manual sheet under `fixtures/` are original files in this repository, covered by the MIT license. They are a regression lab for the journey runner. They are not the public findings.

Comparison notes in `docs/overlap.md` name other projects. Those projects are not included in this tree.
