# Foundations

- [Playwright](https://github.com/microsoft/playwright), Apache-2.0: the existing runner requires native Tab/Enter/Escape behavior and Chromium DOM/accessibility evidence. Retain the checked-in lockfile. Its [ARIA snapshot](https://playwright.dev/docs/aria-snapshots) API is useful for richer full-tree comparisons, but a targeted focused-node query is easier to explain and keeps the existing normalized contract stable.
- [axe-core](https://github.com/dequelabs/axe-core), MPL-2.0: supplemental automated checks, not the focus-sequence oracle. The Playwright documentation distinguishes [automated scans from manual assessment](https://playwright.dev/docs/accessibility-testing).
- [Pa11y](https://github.com/pa11y/pa11y) and [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci): valuable aggregate checks, but don't replace the step-specific focus/name comparator. No new runtime dependency needed for the viewer.
- [Node test runner](https://nodejs.org/api/test.html): retain existing assertions instead of adding a second runner.
