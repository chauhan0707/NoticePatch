# NoticePatch | Acceptance, verification and benchmark plan

These are pre-implementation expected outcomes independently transcribed and reasoned from the official clauses below on 22 December 2026. The expected results are an oracle to implement in tests. There are no executed application tests or benchmark scores yet. Candidate rows are hypothetical; synthetic amendment cases are explicitly separate.

## A. Source-linked golden outcomes

### CGL 2026 rules

The 21 May original and 23 June reopening define the following snapshot oracle. Dates are ISO calendar dates; all exact times below use `+05:30` as the stated normalization assumption. The 23 June change contains a new window after the original ended, and §4 ties the new closing date to previously dependent criteria.

| ID | Rule | Original | Amended | Evidence |
| --- | --- | --- | --- | --- |
| C01 | Application windows | Date-only 2026-05-21 start; 2026-06-22 23:00 end | Preserve original; append 2026-06-23 23:00 to 2026-06-25 23:00 | O p.1, A §3 |
| C02 | Online fee cutoff | 2026-06-23 23:00 | 2026-06-26 23:00 | O §10.4, A §4 |
| C03 | Correction window | Date-only 2026-06-29 start; 2026-07-01 23:00 end | Date-only 2026-07-01 start; 2026-07-03 23:00 end | O §11, A §4 |
| C04 | Closing date (calendar day, from latest application-window end) | 2026-06-22 | 2026-06-25 | O p.1, A §§3–4 |
| C05 | General category status cutoff | 2026-06-22 | 2026-06-25 | O §6.4, A §4 |
| C06 | OBC non-creamy-layer status cutoff | 2026-06-22 | 2026-06-25 | O §6.5, A §4 |
| C07 | ESM §5.6 derived engagement/status reference | 2027-06-22 | 2027-06-25 | O §5.6, A §4 |
| C08 | Fixed age assessment date | 2026-08-01 | 2026-08-01 | O §5, A §5 |
| C09 | Fixed essential education date | 2026-08-01 | 2026-08-01 | O §§8, 8.5, A §5 |

O = [official CGL original](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=1). A = [official reopening](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CGLE_Reopen_23062026.pdf#page=1). [Status §6.4–6.5 (p.11)](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=11), [ESM §5.6 (p.8)](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=8), [age §5 (p.6)](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=6), [education §8.5 (p.16)](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=16). Source text and cross-references were rechecked during Plan. C07 is the derived calendar-year reference described in §5.6; the full entitlement and documentary-evidence requirements are excluded. Fixed reference dates do not establish actual age or educational eligibility for a specific post.

For candidate rows, `M` = met, `U` = unmet, `?` = unknown, `X` = conflict, `N` = not applicable. `G` = gained, `L` = lost, `=` = unchanged, `R` = unresolved. Each row compares the same fact in both snapshots against one named criterion. Times in these 2026 rows are local IST, written to the second where needed.

| ID | Criterion and hypothetical candidate fact | Original | Amended | Impact |
| --- | --- | --- | --- | --- |
| C10 | Application at Jun 24 12:00 | U | M | G |
| C11 | Application at Jun 23 12:00 (gap) | U | U | = |
| C12 | Application at Jun 23 23:00:00 (reopen start) | U | M | G |
| C13 | Application at Jun 25 23:00:00 | U | M | G |
| C14 | Application at Jun 25 23:00:01 | U | U | = |
| C15 | Application at Jun 22 23:00:00 | M | M | = |
| C16 | Application at May 21 12:00 (opening time unknown) | ? | ? | R |
| C17 | Fee payment at Jun 26 23:00:00 | U | M | G |
| C18 | Fee payment at Jun 26 23:00:01 | U | U | = |
| C19 | Correction attempt Jun 30 12:00, assess timing only | M | U | L |
| C20 | Correction attempt Jul 2 12:00, assess timing only | U | M | G |
| C21 | Eligible category status timeline Jun 1–23 unmet; Jun 24–30 met, assess cutoff criterion only | U | M | G |
| C22 | OBC non-creamy-layer status timeline Jun 1–23 unmet; Jun 24–30 met, applicant claims OBC | U | M | G |
| C23 | OBC status known met through Jun 22 only; no coverage for Jun 25, applicant claims OBC | M | ? | R |
| C24 | Missing relevant category-status history | ? | ? | R |
| C25 | Relevant essential qualification completion Aug 2 | U | U | = |
| C26 | Relevant essential qualification completion Aug 1 | M | M | = |
| C27 | Qualification completion date missing | ? | ? | R |

Timing checks assess timing alone. No case assumes the actual applicant submitted successfully or satisfies the notification's other criteria. An issue date without status evidence must not auto-populate the C21/C22 timeline.

### Selection Post Phase XIV

These group-specific listed suitability values are taken from the two-page [27 April Eastern Region SSC corrigendum](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_27042026.pdf#page=1). It explicitly provides the prior and corrected values. See also the [13 April original notice](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_RHQ_2026_phase_xiv.pdf#page=1), which refers to the official post-details portal. The full historical portal entry remains unavailable. A set is complete only within its listed group; the domain is restricted to supported codes evidenced by the amendment across that group. The earlier negative entries are represented using empty sets, not unknown.

| ID | Post(s), group | Original list | Amended list | Corrigendum row(s) |
| --- | --- | --- | --- | --- |
| S01 | ER11126, ER11326, ER14426, ER14526; HH | empty | HH | 1, 2, 11, 12 |
| S02 | ER13026, ER13126, ER13626, ER13926, ER14026, ER14326; HH | empty | D, HH | 5–10 |
| S03 | ER11526; OH | OL, BA, AAV, CP, LC, Dw | OL, BL, AAV, CP, LC, Dw | 3 |
| S04 | ER11526; HH | empty | D, HH | 3 |
| S05 | ER12726; OH | empty | OL, LC, Dw, AAV | 4 |
| S06 | ER12726; HH | empty | D, HH | 4 |
| S07 | ER12726; Others | empty | MD, MI, ASD-M, SLD | 4 |

S01/S02 each verify every listed post, not just a representative. Preserve letter case as supplied (for example `Dw`). No legal disability code definitions or entitlement conclusions are assumed.

| ID | Post, group, hypothetical candidate code | Original | Amended | Impact |
| --- | --- | --- | --- | --- |
| S08 | ER11526, OH, BL | U | M | G |
| S09 | ER11526, OH, BA | M | U | L |
| S10 | ER11526, OH, OL | M | M | = |
| S11 | ER11526, HH, D | U | M | G |
| S12 | ER11126, HH, HH | U | M | G |
| S13 | ER11126, HH, D | U | U | = |
| S14 | ER12726, OH, LC | U | M | G |
| S15 | ER12726, Others, SLD | U | M | G |
| S16 | ER12726, Others, code missing | ? | ? | R |
| S17 | ER11526, OH, a valid-looking code outside the supported OH domain | ? | ? | R |
| S18 | ER11126, HH check when candidate selects ER11326 | N | N | N |
| S19 | Selected post/group has no covered original or amended suitability evidence | ? | ? | R |

S19 is a coverage result, not an invented rule for every missing group. A previously absent group must show explicit unknown coverage, with no false negative or overall eligibility inference. Treat nonmatching scope as not applicable; unknown scope must not silently match.

## B. Synthetic replay and adversarial oracles

Use a separate synthetic notice with date rule `deadline = 2026-06-10`, `dependent = ref(deadline)`, and another fixed date rule `fixed = 2026-08-01`. Candidate fact for the timing checks is 2026-06-16. Synthetic amendment A sets deadline to Jun 15, B to Jun 20, with explicit before/after and evidence. All dates and documents here are fictional; build variants with distinct IDs.

| ID | Input | Expected final result |
| --- | --- | --- |
| X01 | A then B; B declares A predecessor and correct version/value (Jun 15) | deadline Jun 20; dependent Jun 20; deadline check U→M (G) |
| X02 | Independent A and B both start from original deadline | deadline and dependent conflict; deadline check U→X (R); both sources preserved; fixed unchanged |
| X03 | B after A but expects original version | stale deadline and dependent conflict; last confirmed Jun 15 labeled historical; check U→X (R) |
| X04 | B after A expects A version but claims wrong old value (Jun 10) | `BEFORE_MISMATCH`; deadline and dependent conflict; check U→X (R) |
| X05 | A changes deadline, independent B changes fixed date to Aug 2 | deadline/dependent Jun 15; fixed Aug 2; no conflict; deadline check U→U (=) |
| X06 | A and B both change same rule to Jun 15 with no causal ordering | overlapping lineage conflict even when values agree; no winner; check U→X (R) |
| X07 | A replaces deadline with `ref(dependent)` | `DEPENDENCY_CYCLE` on both evaluated amended dates; check U→? (R); fixed unchanged |
| X08 | A replaces deadline with explicit unknown | dependent unknown, check U→? (R); fixed unchanged |
| X09 | Permute the JSON amendment order of X02 and X05 | identical evaluated values, versions, conflict diagnostics and traces after canonical ordering |
| X10 | B references a noncausal expected version | incomparable base diagnostic; affected target blocked; unrelated rules still evaluated |
| X11 | A third replacement attempts to override a previously conflicted target | conflict persists, update recorded without silently resolving it |

Additional tests (structural validation rejection unless noted):

- Wrong schema version, invalid JSON, duplicate keys, duplicate document/rule/evidence/amendment/check/fact identifiers, duplicated same-rule change, missing source or source reference, unsafe URL and prototype keys.
- Invalid date/time, leap date, bad UTC offset, reversed or potentially overlapping windows, unknown enum/malformed value, incompatible check kind, dangling rule reference and wrong dependency target kind.
- Amendment DAG missing predecessor, cycle or impossible chronological predecessor; unknown expected-version token is a semantic stale diagnostic, not accepted as a new rule. A valid expression cycle is a semantic unknown as in X07.
- `addCalendarYears` on Feb 29 into non-leap year yields unknown with explanation, fixed rule expressions leave unrelated values intact. Missing facts, conflicting status intervals (field invalid → unknown), unsupported codes and malformed candidate input are never converted into unmet or met by default.
- Import an otherwise valid, entirely new case using different source IDs, rule IDs, dates and code domain. Evaluate it without a core-code change. Check the input case is byte-equivalent under canonical serialization after evaluation; repeat results are identical. Invalid import leaves current case unchanged.
- Treat imported HTML/JS-looking labels as text; reject executable/credentialed URLs and oversized cases. Check candidate data never enters persistence or outbound calls.

## C. Verification design

| Layer | Verify | Evidence to capture |
| --- | --- | --- |
| Unit | Date/window math and precision; canonical equality; versions/order; cycle detection; scoped codes; fact/status handling and impact mapping | Node test output, independent expected values |
| Integration | Two real cases plus synthetic replay, provenance traces, valid new case import path using shared core | Source-linked golden fixtures, named test results |
| Regression | All C, S and X oracle rows, direct/derived distinction, fixed dates, stale and conflicting updates, unknown coverage | `node --test`, assertion IDs, commit |
| Adversarial | Invalid/hostile structured inputs and permutations, dependency propagation, incompatible inputs, safe DOM rendering | Targeted checks with failure codes, no false result |
| Demo smoke | Served browser case flows, source links, responsive/keyboard interaction, valid/invalid import, Pages subpath | Manual checklist, observed timings, screenshot or small recording |

Every direct rule's effective value carries source references. A derived cutoff must show its original clause reference and the amended upstream rule and source; unaffected fixed cutoffs retain their original evidence. Synthetic diagnostics must identify the affected rule, competing or stale versions and supporting synthetic sources. Test these provenance and safety properties regardless of benchmark score.

## D. Fair baseline comparison

Freeze the listed expected outputs before implementing comparable engines; corrections must be source-backed, committed and explained. Use identical valid inputs, candidate facts, common structural validator, date/code/check evaluator and output comparison. A baseline simulates an ordinary latest-write field update:

1. Canonically replay amendment direct replacements in the same stable topological order, ignoring version/value preconditions and competing same-target writes; keep the last direct write. Independent tie order is publication date then ID.
2. Literal dates/instants, windows, code sets and explicit unknowns use their final direct values. Dependent expression rules reuse the original snapshot's resolved values; no dependency propagation or conflict/stale detection. Evaluate candidate results using the shared operators. Structural invalid inputs are rejected by both.
3. Predefine the primary accuracy rows as C01–C27, S01–S18 and X01–X08. One score per row, pass only when all asserted rule values or criterion outcomes/impact match the stated oracle (for grouped S rows, every post must match). For X conflict rows compare conflict/unknown outcome and blocked value as specified; detailed provenance remains a separate mandatory test. For X07 also assert the required cycle status; no fabricated conflict diagnostics for baseline. S19 and X09–X11 are extra quality tests with separate reporting. Freeze and report any exclusions explicitly before executing.
4. Run one command `npm run benchmark` to emit per-ID expected, engine, baseline and pass/fail plus counts by real and synthetic family, totals and exact commit. Do not tune score after seeing outcomes. Report cases where both succeed or fail, and preserve the raw output. Do not use the previous account's 58/58 or 49/58 figures.

The comparison can show correctness of the implemented version/dependency mechanisms on this fixed, small oracle. It cannot establish population accuracy, extraction reliability, general chatbot superiority, or real recruitment decisions. No benchmark score is claimed at Plan completion.

## E. MVP and judge acceptance gates

| Gate | Pass condition |
| --- | --- |
| Engine | All C and S rows and synthetic X cases pass, including exact boundary times and unaffected rules. No false definitive result on conflict or missing facts. Repeatable, immutable, data-driven shared core. |
| Data | Each modeled rule/patch maps to evidence with exact official URL and locator or clearly synthetic origin. Cover all 12 affected Selection Post codes and the CGL rules above, with explicit coverage limitations. |
| Import | New supported case works from JSON without engine changes. Show review preview before activation. Invalid input yields specific errors, retains prior case and cannot execute markup or script. |
| First use | A judge can use the preset CGL case from initial page load, see a gained submission-window result and downstream vs fixed date contrast, and open an official source within roughly 60 seconds. Measure by starting at a clean default page and timing the scripted path, not by estimation. |
| Interactive | Switch to Selection Post and change ER11526 BL to BA to see suitability gained then lost. Open a synthetic conflict to see both competing updates and unresolved impact. Candidate changes update locally. |
| Visibility | Source, historical scope and uncertainty are visible next to results. No all-criteria eligibility statement. Inputs work with keyboard and narrow viewport, and labels/statuses are understandable without relying on color. |
| Release/CI | `node --test` and benchmark run from a clean checkout with Node, no dependency install. GitHub Actions automation verifies on PR/push. Pages HTTPS URL works at actual repo subpath or provide offline runnable release and exact local start command. No credentials/private evidence in Git history, deployed files or public release. |
| Competition | Public repo, meaningful commit history, AGENTS.md, tests, working demo or runnable release, and private single-file Codex Evidence Pack within reported 10 MB limit (check actual format and bytes). |

**60-second walkthrough (target)**: 0–10s see default case and result; 10–25s inspect application and category changes; 25–35s open a fixed-date comparison and source; 35–50s select Selection Post and change sample code; 50–60s view conflict or uncertainty example. Core path completes upon the source reference; remaining time shows breadth when possible. Use historical language and mock facts throughout.
