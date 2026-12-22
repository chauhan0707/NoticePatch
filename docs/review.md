# Independent engineering and product review

23 December 2026 (IST). Review began at clean commit `cd0450cbcc27423022ba550977f32026216d273a`. The two prior benchmark scores and 124 tests were independently rerun before editing. The initial record and failing/observed reproductions were preserved privately. The installed `codex review` command was attempted with read-only instructions, but access to its state database and app-server initialization failed. The findings and subsequent corrections are from direct review in the current Codex conversation, Node probes, Edge inspection and official-source research.

## Findings and dispositions

The file and line references below point to the initial reviewed commit unless marked otherwise. No critical defect was confirmed.

| Severity | Finding and impact | Reproduction and disposition |
| --- | --- | --- |
| High | Non-string check operator accepted through property-key coercion (`src/core/validate.js:194–200`, `src/core/evaluate.js:16–23`). The report could have absent statuses and a misleading comparison explanation. | Replace the library template check operator with `["dateOnOrBefore"]`, then evaluate with a valid date fact. Parsing initially succeeded and both statuses were absent. Now both object/text inputs reject it as WRONG_KIND. Node and browser regressions pass. |
| High | Eager creation of hidden evidence/details amplified valid imports (`src/ui/app.js:92–111,135–179,203–211`, `src/ui/render.js:64–74`). This could freeze or exhaust a browser tab during activation or fact edits. | A 62,517-byte import created 2,048 evidence cards and 10,875 main descendants with no detail open in Edge. A legal 956,885-byte shape implied 131,072 hidden cards. Details now materialize on expansion and are removed on collapse. The larger browser regression activates with zero hidden cards, exposes 512 cards on one row, removes them on close and keeps them absent during a fact edit. |
| Medium | Newly added status periods defaulted to Met (`src/ui/facts.js:39–71`), allowing a satisfied criterion from dates alone. | A new interval with two dates now remains unknown until Met or Unmet is explicitly selected. Browser regression covers the blank and selected states. |
| Medium | Repeated freezing of shared diagnostic/dependency objects amplified a legal conflict-heavy case (`src/core/values.js:52–57`; found in supplemental probing). | 181,888-byte case with 64 overlapping claims and 127 dependent rules. A local Node run took 2,376 ms; with a per-freeze WeakSet, the same case took 160 ms, retaining 128 conflicts and 16,383 diagnostics. One observation each; the regression checks propagation, shared references and deep immutability without a machine-specific time threshold. |
| Medium | The amended ESM value was presented without an explicit interpretation label (`cases/ssc-cgl-2026.json:61–65,209–219`). | The original one-year relationship and amendment are source-supported, but the new calculated ESM date is not separately printed. Updated the label and evidence description, retaining the original expression and frozen C07 result. |
| Medium | Initial desktop and mobile openings buried amendment value and candidate consequences below notice history (`index.html:24–41`, `src/ui/app.js:29–58,184–199`). | New engine-derived opening comparison, counts, example dependency and current profile narrative, with focused evidence navigation. History and full evaluation remain accessible. |
| Low / limitation | Benchmark rows are small and correlated, and its latest-write comparator shares validation and criterion operators. | Frozen expectations and comparator remain unchanged. The score supports the specified replay/dependency distinction only. |
| Low / limitation | Official source scope and browser coverage are incomplete. | Historical source set is labeled. No recovered historic Selection portal detail, official PDF hashes, second working browser, screen-reader audit or deployed Pages result. |

Read-only review also inspected amendment ordering, stale and incomparable versions, conflict propagation, date and time precision, discontinuous windows, candidate scope and suitability, unsafe keys/URLs, text insertion, fact storage, static paths, setup and all test and benchmark modules. No other confirmed correctness or code-execution defect was identified. Candidate facts are held by the local page. Imported source claims remain unverified by the application.

## Rechecked sources and the third case

- The CGL original lists the application close on 22 June and the reopening notice changes it to 25 June, both at 23:00 IST under the declared normalization. The latter also shifts closing-date-linked eligibility dates. Section 5.6 of the original provides the printed 22 June 2027 ESM date and its one-year relationship. The derived 25 June 2027 interpretation excludes the original status-at-application route, documentary proof and full ESM assessment. [Original schedule](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=1), [original section 5.6](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=8), [reopening notice](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CGLE_Reopen_23062026.pdf#page=1).
- Selection corrigendum row 3 confirms BL replaces BA for ER11526 OH and the HH list expands. The corrected table gives the former values; the historical detailed portal remains unrecovered. [Corrigendum](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_27042026.pdf#page=1).
- SSC Constable (Driver)-Male in Delhi Police 2025 was a held-out case in Test. Original p.1 and p.9 establish the old correction window, fee cutoff and timing-related preconditions. Amendment p.1 row 1 shifts the correction window to 31 October through 2 November, ending 23:00, and p.2 section 3 preserves the remaining terms. The same fixture has moved to `cases/ssc-driver-2025.json`. A fee-retention evidence item and three fictional profiles were added. All eight prior timing expectations remain the same and pass. This is now a bundled historical timing demonstration and remains outside the 53-row benchmark. [Original schedule](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_DPCD_2025.pdf#page=1), [original fee and correction conditions](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_DPCD_2025.pdf#page=9), [revised schedule](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/important_notice_22102025.pdf#page=1), [preserved terms](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/important_notice_22102025.pdf#page=2).

These checks used official indexed page text. Direct retrieval of several full PDFs was unsuccessful in the research interface. The source register and cases retain official URLs and locators; source byte hashes and subsequent notice history remain unverified.

## Measured verification

Clean product commit `eecb5a2542f3e827d7073240e47601402f619a3f`, Node v24.11.1 and Edge 159.0.4402.72.

| Check | Initial | Reviewed product |
| --- | ---: | ---: |
| Complete Node suite | 124 / 124 | 127 / 127 |
| Independent and review tests | 30 prior independent | 32 / 32 |
| Frozen NoticePatch benchmark | 53 / 53 | 53 / 53 |
| Frozen latest-write comparator | 38 / 53 | 38 / 53 |
| Named browser checks | 12 / 12 | 15 / 15 |
| Driver timing expectations | 8 / 8 | 8 / 8 |

Review correction commits: `1ecdd71849c325f11197a0592cd5bed631fc272f` and `cb2bf326f02c9ee3da2fafbfe0c3bdc2cbb03822`. The distinct presentation and third-case commit is the product commit above. Repository-local author identity verified for these commits. No frozen row, expected outcome or comparator behavior was changed.

Edge used actual Chromium browsing with a disposable profile, loopback root and strict `/NoticePatch/` project subpath. At 1366×768 the default overview ended near y=428 and showed the source-linked 22 → 25 June closing-date story, three direct changes, four dependent changes, the changed category cutoff and a fictional profile summary. At 390×844 viewport and scroll widths matched; no horizontal overflow of checked controls. Keyboard activation, labeled controls, visible 3px focus, literal hostile input, safe links, invalid-import state retention, explicit period status, on-demand evidence, all bundled cases and structured imports passed. The clean Edge run had 56 page requests, zero failed or external page requests and zero console errors/exceptions. Checked browser storage and cookie counts were zero. Contrast ratios for the principal text and status palette were sampled, with foreground/background ratios above 5.5:1. A final accessibility follow-up increases the dark topbar focus ring contrast to 5.93:1 and input/profile boundaries to sampled contrast ratios above 3:1 against adjacent fills. No comprehensive accessibility or cross-browser claim is made. Chrome failed to expose a debugging target before application navigation. Screenshots and raw measurements are privately archived. Automated interaction timings are harness measurements; human usability remains unmeasured.

## Local reproduction and human walkthrough

From the repository root:

```sh
npm test
node --test tests/independent.test.js tests/review-regressions.test.js
npm run benchmark
git diff --check
python -m http.server 8000 --bind 127.0.0.1
```

Browser automation is optional and uses Node 24 and an installed Chromium executable.

```powershell
node scripts/browser-check.js 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' 'C:\path\outside\repo\browser-evidence'
```

Human walkthrough to execute in a desktop browser at http://127.0.0.1:8000/:

1. Read the CGL opening comparison. Confirm the application deadline changes from 22 to 25 June, the 24 June profile gains application timing and the category cutoff changes.
2. Use Tab to reach the supporting-evidence button and press Enter. Confirm the rule shows both application windows, the gap, source clause and official link. Inspect an unchanged fixed date in the full rules list.
3. In the profile picker choose the 23 June noon gap, then clear facts. Observe the unmet boundary case and missing-fact unknown results. Switch to Selection Post; change BL to BA for ER11526, seeing gained then lost suitability.
4. Choose the Constable Driver case and select the 31 October opening profile. Check that timing is unresolved because the opening hour is missing. Select the 1 November example to confirm gained correction timing.
5. In the synthetic case inspect the conflicting claims and unaffected fixed rule. Import the supplied library JSON example; check review, explicit activation, fresh facts and the 18 September result. Resize to approximately 390px and repeat key interactions.

Record human observations separately, including any confusing language or failed interaction. No human-completion duration was measured during Review.

## Release readiness

Reachable tracked history and local ignored-file coverage were inspected. No confirmed credential, private transcript, API key or personal applicant data was found. The only email-like source matches were deliberately fake URL validation examples. Two unreachable historical commits match the trees of the corrected identity commits; those objects are not reachable from main. Other unreachable blobs had no recognized credential or session-log markers. Git author identity is the developer-confirmed public identity; private conversation/evidence workspaces are outside Git.

No third-party runtime library or external asset is required. Curated source facts point to official notices and are manually normalized. The review found no confirmed critical/high code or source-security blocker. Publication is still a separate stage, with public repository authorization, exact hosted Pages smoke, public documentation and CI execution pending. Confirm the competition evidence format/eligibility with the organizer, and decide code license and attribution language before release. Optional future quality work includes assistive technology manual testing, independent second-browser verification, broader independent cases and an additional comparator. Source coverage and the derived ESM interpretation remain explicitly limited.
