# Validation

The published demo is a measurement of public pages. The local shop is a separate regression lab. Neither result is a conformance audit, and neither one records a screen reader.

## Public pages

Measured twice on 4 December 2026.

| Item | Run A (published) | Run B |
| --- | --- | --- |
| measuredAt | 2026-12-04T23:51:17.894Z | 2026-12-04T23:54:24.396Z |
| Pages | 16, all HTTP 200 | 16, all HTTP 200 |
| Tab-stop rows | 719 | 719 |
| Pattern rows | 8 | 8 |
| Total rows | 727 | 727 |

After `measuredAt` was removed, the two JSON documents were identical. That is 0 differing tab stops out of 719 and 0 differing pattern probes out of 8.

| Item | Value |
| --- | --- |
| Host | Linux 6.12.115+ x86_64 |
| Node.js | v22.23.5 |
| Playwright | 1.65.1 |
| Chromium | 159.0.8154.6, headless |
| Desktop viewport | 1280 by 900 |
| Locale | en-GB |
| Storage | Fresh browser context for every page. No cookies. |

Each page is opened, then Tab is pressed from the document start. Role and accessible name come from Playwright's `ariaSnapshot` of the focused node. On W3C pages the example is the region between `#ex_start_sep` and `#ex_end_sep` (and `#ex1` or `#ex_alertdialog` where those ids exist). On GOV.UK pages the example is the first focus inside `iframe.app-example__frame`. Recording stops five stops after that example, at 80 tabs, or when focus returns to the body. Every one of the 16 pages reached its example inside that cap.

### Headline

On all 8 GOV.UK pages the first Tab stop was “Accept analytics cookies” and “Skip to main content” was stop 4. On all 8 W3C pages stop 1 was “Skip To Content, shortcut Alt + 0”. The same GOV.UK prefix was measured again at 390 by 844 pixels on the accordion page only.

Without using the skip link, the example's first control was Tab stop 55 on 7 GOV.UK pages and stop 56 on Error summary. The first example names were “Show all sections”, “Past day”, “Save and continue”, “What is the name of the event?”, “Waste from animal carcasses”, “England”, “Enter your full name”, and “Skip to main content”.

Choosing “Reject analytics cookies” on the accordion page, then tabbing from the top, put “change your cookie settings” first and the skip link at stop 3. The stop-4 result is the banner before that choice. The other seven GOV.UK pages were not remeasured after the banner was dismissed.

### Pattern probes

| Probe | Observed |
| --- | --- |
| W3C modal dialog, Enter then Escape | Focus moved to textbox “Street:” inside the dialog. Escape returned to button “Add Delivery Address”. Returned to the opener: yes. |
| W3C alert dialog, Enter then Escape | Enter on button “Discard” moved focus to button “No” inside the dialog. Escape moved focus to textbox “Notes”, not back to “Discard”. Returned to the opener: no. |
| W3C automatic tabs, Arrow Right | “Maria Ahlefeldt” (`aria-selected=true`) moved to tab “Carl Andersen” (`aria-selected=true`). |
| W3C accordion, Enter | “Personal Information” changed `aria-expanded` from `true` to `false`. |
| GOV.UK accordion example, Enter | “Show all sections” changed `aria-expanded` from `false` to `true`. |
| GOV.UK tabs example, Arrow Right | “Past day” (`aria-selected=true`) moved to tab “Past week” (`aria-selected=true`). |

The alert-dialog result is this example on this date. It is not a claim about every alert dialog.

### Limits that are not results

- No screen reader was driven. NVDA, JAWS, and VoiceOver speech were not measured. The manual fixture sheet is still `unreviewed`.
- Firefox and WebKit were not measured.
- A focused cross-origin iframe keeps the DOM tag `IFRAME`. The role and name stored for it are the first node of its accessibility snapshot. On the modal-dialog page those names included “Warning! Unapproved Report” and assistive-technology report links, from embeds on `aria-at.w3.org`. Those embeds were not opened as survey pages, and that host is not on the navigation allowlist.
- Inside the GOV.UK accordion example, “Show all sections” had a CSS outline and a box-shadow while focused. The next four section buttons had `outline` none and `box-shadow` none. Background colour was not compared, so this is not a focus-visibility pass or fail.
- Viewports other than 1280×900, plus one 390-pixel prefix on the accordion page, were not measured. The 55-tab count is the wide layout.

## Fixture lab

`fixtures/shop` is original and synthetic. It checks that the journey runner names a seeded fault. It is not the public survey and it is not a sample of a real site.

Re-measured on this host on 4 December 2026:

```sh
node cli.mjs demo --out /tmp/accessreplay-fixture-demo
```

Exit 0 in 9.672 seconds. The hand oracle matched: control passed, focus-mutant failed at `escape-cart`, name-mutant failed at `reach-checkout`, tab-loop hit `tab_limit`, timeout stayed `application_timeout`, unsupported stayed `unsupported_observation`, and redirect was `wrong_origin` for `https://example.com`. The manual sheet was `unreviewed`.

The 0.1.0 note of 10.689 seconds was a different host. The checked budget is still 90 seconds, in `test/demo.test.mjs`.

`npm audit --omit=dev` was not re-run as a release gate for 0.2.0. `npm ci` on this host reported 0 vulnerabilities on 4 December 2026.
