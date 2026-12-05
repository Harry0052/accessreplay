# Contributing

Issues and changes are welcome. The project is JavaScript and runs on Node.js 22.

```sh
npm ci
npx playwright install chromium
npm run check
npm test
```

## Two kinds of evidence

The published demo is the public-page survey in `data/public-findings.json`. Refresh it with:

```sh
node cli.mjs probe-public --out data/public-findings.json
```

That command contacts only the allowlisted W3C and GOV.UK pages. Commit the new file only when the run finishes, then update `docs/data-sources.md` and `docs/validation.md` so the row count, sha256, and headline match `web/summary.mjs`. Run the probe a second time before claiming the result is stable, and record where the two runs differ.

`fixtures/shop` is a local regression lab for the journey runner. Keep those files synthetic and listed in `fixtures/manifest.json` with their sha256. Do not describe the shop as a real site. Do not add personal data, credentials, key logs from a person, or copies of a third-party page.

Browser role and name checks are not a claim about screen-reader speech. The manual sheet stays `unreviewed` unless the observation includes the reader, operating system, and version.

## Demo

`node scripts/export-demo.mjs` writes `public-demo/`. Relative URLs are required so the site works at `https://harry0052.github.io/accessreplay/`.
