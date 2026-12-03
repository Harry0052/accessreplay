# Data and evidence

The demo contains measurements from this repository's Chromium keyboard playback, not hand-entered example results: the seven same-origin MIT-licensed repository fixtures are run during each export and checked against the separately authored hand oracle. The shop itself is a purposely limited, noncommercial fixture. It is not a sample of real shoppers, a purchase service, or a population-level accessibility report.

[W3C ARIA APG: Modal Dialog Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) is a linked external reference for focus entry, Escape, and returning focus to the invoker. No W3C assets or documentation prose are redistributed. Remote websites are never replayed.

Reproduce with `npm run build:demo` after installing the locked dependencies and Chromium per the README. The result includes untouched JSON/HTML reports and reduced checkpoint evidence used by the browser viewer. The manual screen-reader review remains separately required.
