# Changelog

## 0.2.0

- Measure 16 public pages in Chromium: eight W3C APG examples and eight GOV.UK Design System component pages. The committed survey has 719 tab stops and 8 pattern probes (727 rows).
- Replace the published demo. It now shows those measurements, including the first-visit result that “Skip to main content” is Tab stop 4 on every measured GOV.UK page.
- Keep the local fixture shop as a labelled regression lab for the journey runner.
- Add a GitHub Pages workflow, issue and pull request templates, Dependabot, and a pre-commit config.

## 0.1.0

First release of the fixture journey runner.

- Replay a declared keyboard journey in Chromium and compare role, accessible name, focus, status text, and app state with run ids omitted.
- Seeded shop builds for a missing accessible name, focus left on the document body after Escape, a tab loop, an application timeout, an unsupported speech observation, and a wrong-origin redirect.
- `node cli.mjs demo` writes `reports/demo/summary.html` and `reports/demo/summary.json`. The manual screen-reader sheet ships unreviewed.
- Reject unapproved actions and external URLs before a browser starts.
