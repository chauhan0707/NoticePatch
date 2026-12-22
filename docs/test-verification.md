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
