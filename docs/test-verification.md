# Independent Test stage

## Source audit before benchmark execution

Rechecked the frozen expectations in `docs/acceptance.md` against official SSC material on 22 December 2026. The CGL original was retrieved as a searchable PDF. The two amendments and Selection original were accessible as indexed extracts on the official domain; direct PDF retrieval failed for those URLs in the research interface. The complete two-page suitability table was available in those extracts. No historical portal record was recovered. These are source-text checks, not PDF byte/hash verification.

| Oracle rows | Independent conclusion and qualification |
| --- | --- |
| C01, C10–C16 | Original schedule ends on 22 June at 23:00. Reopening begins on 23 June at 23:00 and ends on 25 June at 23:00. The gap and both inclusive exact endpoints follow the frozen precision convention. The original 21 May opening time is unspecified, so the noon attempt remains unknown. |
| C02, C17–C18 | Online fee deadlines 23 June and 26 June respectively, at 23:00. Exact boundary and one-second-late results agree. Fee exemption, receipt of payment and application completeness are excluded. |
| C03, C19–C20 | Correction moves from 29 June–1 July to 1–3 July, both closing at 23:00. Noon on 30 June is lost; noon on 2 July is gained. Opening hours are unspecified. Only timing is assessed; the original also requires the application and applicable fee to have been received. |
| C04–C06, C21–C24 | Latest application end gives the closing calendar date, 22 to 25 June. Section 6.4 shifts general status where no separate date applies; §6.5 concerns OBC non-creamy-layer status. Status history must cover the date. Certificate issuance alone does not establish status. The EWS financial-year certificate requirement is separate and excluded. |
| C07 | Section 5.6 explicitly gives 22 June 2027 and defines a one-year relationship to application closing. Applying amendment §4 yields 25 June 2027. This is a derived interpretation of the reference deadline, not a separately printed amended date, and excludes the status-at-application alternative and documentary proof. |
| C08–C09, C25–C27 | Age and essential-education dates are explicitly 1 August 2026 and are fixed under amendment §5. The education rows assume the relevant qualification itself; the date alone does not establish its nature or validity. |
| S01–S02 | Rows 1, 2, 11, 12 add HH alone; rows 5–10 add D and HH. Checked all ten post IDs across the two pages. |
| S03–S07 | Row 3 substitutes BL for BA with five other OH codes retained and adds D/HH. Row 4 adds OH codes OL, LC, Dw, AAV; HH codes D, HH; Others codes MD, MI, ASD-M, SLD. |
| S08–S18 | Candidate outcomes follow the exact listed memberships and selected post/group. S17 is unknown because D is outside the modeled OH domain; it would be inappropriate to generalize across groups. S18 is outside scope for the nonselected post. |
| S19 | Original Annexure III directs readers to the post-details portal (p.39); the corrigendum supplies old values for altered groups only. Missing groups remain unknown. Reservation vacancy counts cannot establish suitability. |
| X01–X08, X09–X11 | Fictional expectations independently follow the explicit causal order, version and old-value preconditions, same-target ambiguity, typed references and fixed-date isolation in the architecture. No official source is claimed. |

No corrections to the frozen 53 primary or four quality expectations were required. Source-level ambiguity remains around unspecified opening times, exact endpoint inclusivity (declared normalization), interpretation of the ESM derived deadline, historical portal coverage and unmodeled conditions/later amendments.

### Official references

- [CGL original p.1](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=1), [age p.6](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=6), [ESM p.8](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=8), [status p.11](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=11), [education p.16](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=16), [fees/correction pp.19–20](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=19).
- [CGL reopening §§3–5](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CGLE_Reopen_23062026.pdf#page=1).
- [Selection corrigendum rows 1–10](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_27042026.pdf#page=1), [rows 11–12](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_27042026.pdf#page=2), [Selection original Annexure III](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_RHQ_2026_phase_xiv.pdf#page=39), [post details portal](https://ssc.gov.in/rhq-selection-post/rhq-post-details).

## Previously unseen official holdout

SSC Constable (Driver)-Male in Delhi Police Examination 2025. The original, 24 September, p.1 gives the correction period 23–25 October (end 23:00), with fee deadline 16 October (23:00). The 22 October revised correction notice, §2 row 1, moves correction to 31 October–2 November (end 23:00); §3 preserves other terms. Expected independently before execution:

- 24 October noon: met → unmet.
- 28 October noon: unmet → unmet.
- 31 October noon: unmet → unknown (opening hour unprinted).
- 1 November noon: unmet → met.
- 2 November 23:00:00: unmet → met; one second later unmet → unmet.
- 16 October 23:00 fee cutoff unchanged; 17 October late on both sides.

The case models timing only, with application completion, fee applicability, correction charges and other requirements outside coverage. Fixture under testing only. Official documents identified using indexed page text; direct PDF download/hash was not necessary to transcribe the visible schedule. [Original p.1](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_DPCD_2025.pdf#page=1), [revised notice p.1 row 1](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/important_notice_22102025.pdf#page=1), [p.2 §3](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/important_notice_22102025.pdf#page=2).

## Benchmark methodology

The 53 primary rows are one assertion each, including all posts in grouped rows. The benchmark uses the exact frozen before/after expectations and candidate facts; quality rows S19 and X09–X11 stay in automated tests. Both comparators validate the same normalized input and share candidate validation, original snapshot resolution and criterion evaluator. Latest-write replays all direct replacements in the canonical topological order; it accepts every write even when version or authority is disputed. Expressions reuse their own original resolved values. Direct unknowns remain unknown. This is the specified deterministic baseline, which retains full window and code semantics where direct values suffice. Synthetic X rows measure effective values, blocked statuses, candidate outcomes and the required cycle diagnostic; separate tests enforce provenance.

The comparison is a small fixed scenario benchmark, with correlated rows and intentionally diagnostic synthetic examples. It does not estimate population-level accuracy, PDF extraction, general AI capabilities or other software performance. Holdout and adversarial tests are separate from the 53-row score.
## Measured results

Tested clean commit `ff68dfe2a38b811976da4040897de2fe2f4e85ab` using Node v24.11.1 on Windows. Initial commit `b560cf40959ae38979d215b3e73b52571fd5ff1f` had a clean working tree and its existing suite passed 94/94. Clean post-correction suite passed 124/124 (zero failed, cancelled, skipped or todo). The original 53 primary and four quality rows all passed. New independent tests passed 30/30, including eight official holdout outcomes, eight synthetic replay/calendar scenarios, two duplicate-dependency/invalid-fact tests, eleven hostile JSON/URL tests and one large valid import regression. Browser checks are separate.

| Family | Assertions | NoticePatch pass/fail (accuracy) | Latest-write pass/fail (accuracy) |
| --- | ---: | ---: | ---: |
| CGL | 27 | 27 / 0 (100%) | 20 / 7 (74.1%) |
| Selection Post | 18 | 18 / 0 (100%) | 18 / 0 (100%) |
| Synthetic replay | 8 | 8 / 0 (100%) | 0 / 8 (0%) |
| Total | 53 | 53 / 0 (100%) | 38 / 15 (71.7%) |

Both pass 38 rows (C01–C03, C08–C20, C24–C27 and all S01–S18). Both fail zero; baseline alone passes zero. Engine alone passes C04–C07, C21–C23 and X01–X08. The ten dependency recalculation differences are C04–C07, C21–C23, X01, X05 and X08. X02 and X06 require incomparable-write conflict detection, X03 a stale version check, X04 an old-value precondition, and X07 a cycle diagnosis. X01 and X05 illustrate baseline direct writes can succeed while their dependent rule remains stale; X08 shows unknown propagation. The two engines share direct date/window, code and fact semantics, explaining the equal Selection Post outcomes. See `benchmarks/results.json` for per-row expected values, observed values, pass/fail and failure categories. The result file records the clean code commit at measurement; the later documentation commit adds the artifact.

## Confirmed defects and regression evidence

| Defect | Observed before correction | Root cause and minimal correction | Regression |
| --- | --- | --- | --- |
| Valid large case rejected during evaluation | New test accepted a case with 128 code-set rules and 256 members/domain entries each via `parseCase`, but `evaluateCase` returned LIMIT_EXCEEDED at rule 125's domain. | The JS-object copy capped nodes at 65,536 even though the text parser accepted the same case under the 1 MiB limit. Bound the walk by the shared byte limit, since each JSON node consumes at least one byte. Retain depth and actual UTF-8 size validation. | `tests/independent.test.js` large valid import |
| Prototype-name fact breaks valid activation | In actual Edge, importing a valid date fact with ID `toString` threw `TypeError: value?.replace is not a function`, leaving the import dialog open after activation. | UI blank facts used an ordinary object and inherited a function at that ID. Store candidate facts in a null-prototype object after selecting a profile. | Browser regression imports, checks blank and edits the fact |
| Legal status-period and ordinary fact IDs collide | Edge found two inputs with ID `fact-periods-0-from` after adding one interval when the independent date fact ID was `periods-0-from`. | The ordinary fact and generated interval field namespaces used the same allowed hyphen delimiter. Use a colon (excluded from valid fact IDs) between the interval ID components, retaining HTML label associations. | Browser regression asserts unique IDs and label/control association |

Before correction, the independent Node suite reported 29/30 with the size-limit failure. The corrected browser harness reproduced both UI defects (8 checks passed, 3 failed including the browser-error check). An earlier browser-harness run also contained keyboard dispatch timing failures resolved by using Space and waiting for native activation; these were harness issues, not product defects. Raw initial/failing/final logs remain in the private evidence workspace.

## Browser verification

A real headless Edge 159.0.4402.72 Chromium session used a loopback-only static HTTP server, clean profile, desktop 1440×1000 and mobile 390×844. At the tested clean commit all 12 named checks passed. Root and `/NoticePatch/` were exercised, with server rejecting root-relative requests during the subpath test. All displayed criterion statuses/impacts and rule classifications/values were compared against the engine for the tested input profiles (including the official holdout). Independent assertions covered CGL gap/endpoints, Selection BL/BA, missing scope, propagated conflicts, fixed rules and blank/reset facts. Actual JSON input exercised malformed, duplicate-key, oversized and unsafe/credentialed URLs; valid unrelated case and official holdout import; literal HTML/JS-like text and fresh facts. Source links matched declared document URLs and used credential-free HTTPS, new-tab isolation and locators. Keyboard focus/Space activation and label associations worked; screenshots showed readable status labels and no mobile horizontal overflow. No local/session storage entries or cookies were observed. 36 page requests, all loopback, zero browser exceptions, console errors, failed assets or unexpected external page requests. The test monitored the page's CDP target, not browser-process background traffic.

The measured scripted judge path was **802 ms (0.802 seconds)** from navigation at the local subpath with cache disabled, through default candidate impact, application evidence, dependent category date and fixed age source link visibly in view. The timer included browser rendering and scripted native keyboard interactions; no human participated and no remote PDF download was timed. The separate research audit checked official source contents online. Actual hosted Pages and external PDF navigation were not exercised in the browser. Chrome 159 was installed but both the ordinary and updated executables failed to expose a debugging target; a separate launch diagnosis exited with code -2147483645 and no local connection. A second browser result is unavailable. Screen-reader and full WCAG audit remain out of scope of the performed checks.

## Reproduction

From the repository root with Node 24 and Git, no dependency installation:

```sh
npm test
node --test tests/independent.test.js
npm run benchmark
npm run benchmark --silent -- /path/outside/repository/benchmark.json
git diff --check
```

The benchmark exits nonzero if the engine fails a scored row (baseline failures are reported and expected). A result includes the current Git commit and dirty-tree status; expected measured content can be reproduced on the clean code commit named above. These commands are suitable for read-only CI verification. Workflow implementation and deployed Pages smoke remain for Automate and Ship.

Optional local browser smoke using an installed Chromium browser and a private output directory:

```powershell
node scripts/browser-check.js 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' 'C:\path\outside\repo\browser-evidence'
```

The script serves a strict root/subpath simulation, opens a headless browser with a disposable profile, produces `results.json` and screenshots in the supplied directory, and exits nonzero on failure. Timing varies by machine and is scripted. For manual local inspection, serve `python -m http.server 8000 --bind 127.0.0.1` and open the root URL.

## Remaining review risks

Independent Review should re-examine source provenance and scope (including historical Selection portal data, ESM interpretation, unspecified opening times and any later amendments), benchmark design and shared evaluator limitations, import bounds and UI input/state paths. The source audit did not hash the PDFs, and some direct document retrievals were unavailable. The benchmark is deterministic but small and case-correlated. Verify real deployed Pages, a second browser if available and broader manual accessibility/usability, including human walkthrough if feasible. Private transcript/telemetry and raw browser logs remain outside the repository.
