# Security

AccessReplay has no accounts and does not send journey files or keystrokes to a service.

Two separate browser paths exist:

- The fixture runner serves `fixtures/shop` on `127.0.0.1` and aborts any request whose origin is not that server.
- The public probe opens only `https://www.w3.org` and `https://design-system.service.gov.uk`, from the allowlist in `src/public-catalog.mjs`. It uses a fresh browser context per page and types no personal data.

## Reporting

Report a vulnerability through a private GitHub security advisory on this repository:

https://github.com/Harry0052/accessreplay/security/advisories/new

Please do not file a public issue that includes an exploit. The advisory can describe the affected version, the input, and the impact.

## Scope

In scope: journey parsing, the local fixture server, origin checks, the public-page allowlist, report paths, and the Chromium runner in this repository.

Out of scope: vulnerabilities in W3C or GOV.UK sites, screen-reader products, and the Playwright or axe-core projects themselves. Those projects have their own reporting routes.
