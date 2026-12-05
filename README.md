# AccessReplay

[![CI](https://github.com/Harry0052/accessreplay/actions/workflows/ci.yml/badge.svg)](https://github.com/Harry0052/accessreplay/actions/workflows/ci.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-14352b)](LICENSE)

**Live demo:** [https://harry0052.github.io/accessreplay/](https://harry0052.github.io/accessreplay/)

The Pages site is built by [`.github/workflows/pages.yml`](.github/workflows/pages.yml) and served from `/accessreplay/`. Until that workflow has run on `main`, use `npm run build:demo` and open the generated `public-demo/` directory. An earlier copy of the fixture viewer remains at [https://accessreplay-demo.harrymalhi.chatgpt.site](https://accessreplay-demo.harrymalhi.chatgpt.site).

Language: JavaScript (Node.js 22).

![The AccessReplay demo on a desktop width, showing the measured skip-link stops](docs/screenshot-desktop.png)

![The same demo at a 390 pixel width](docs/screenshot-mobile.png)

On all 8 GOV.UK Design System component pages measured here, a fresh Chromium profile reaches “Accept analytics cookies” on Tab stop 1. “Skip to main content” is stop 4. On all 8 W3C APG example pages, Tab stop 1 is “Skip To Content, shortcut Alt + 0”. The same first stop and the same skip-link stop were measured again at a 390 pixel width on the accordion page. From the top of the page, without using that skip link, the example's first control is Tab stop 55 on 7 of the GOV.UK pages and stop 56 on Error summary.

On the accordion page only, activating “Reject analytics cookies” and tabbing from the top again put the skip link at stop 3, with “change your cookie settings” first. The count above is the first visit, before that choice.

That is 727 rows: 719 tab stops and 8 pattern probes, from 16 public pages on 4 December 2026. Sources, licences, and the file hash are in [docs/data-sources.md](docs/data-sources.md). The two-run comparison is in [docs/validation.md](docs/validation.md).

## Architecture

```mermaid
flowchart LR
  subgraph survey [Public survey]
    catalog[Allowlisted W3C and GOV.UK URLs]
    probe[Chromium keyboard probe]
    json[data/public-findings.json]
    site[Static Pages site]
  end
  subgraph lab [Local regression lab]
    shop[Original fixture shop]
    runner[Journey runner]
  end
  catalog --> probe --> json --> site
  shop --> runner
```

The probe only opens `https://www.w3.org` and `https://design-system.service.gov.uk`. The journey runner still serves the fixture shop on `127.0.0.1` and rejects every other origin. The shop is not the source of the numbers above.

## Install

```sh
npm ci
npx playwright install chromium
```

Tested on Linux x86_64 with Node.js 22 and Playwright 1.65.1. macOS and Windows were not measured.

## Survey and demo

```sh
node cli.mjs probe-public --out data/public-findings.json
npm run build:demo
python3 -m http.server 8080 --directory public-demo
```

`probe-public` rewrites the measurement file. `build:demo` copies the committed file into `public-demo/` with the static viewer. Asset URLs are relative, so the same build works at the site root and at `/accessreplay/`.

## Local regression lab

`node cli.mjs demo` replays one keyboard journey against `fixtures/shop` and checks a hand oracle. The shop, the journeys, and the manual sheet are original files in this repository. They are not a real shop and they are not included in the 727 rows.

On 4 December 2026 that command exited 0 in 9.672 seconds: the control passed, and the seeded focus, name, tab-loop, timeout, unsupported-speech, and wrong-origin cases were named at the expected step. The screen-reader sheet stayed `unreviewed`. Details are in [docs/validation.md](docs/validation.md).

```sh
npm test
node cli.mjs validate fixtures/journeys/checkout.journey.json
```

## Licence

MIT. See [LICENSE](LICENSE). Dependency licences and the licences of the measured pages are in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Changes are in [CHANGELOG.md](CHANGELOG.md).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
