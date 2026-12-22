# NoticePatch | Understand-stage discovery

22 December 2026. Scope is the two specified SSC amendment cases. This is a historical case study of the notices at their amendment dates, not a determination of the latest recruitment status.

## Problem and primary user

An SSC recruitment applicant, particularly someone whose post suitability, reservation claim or other time-sensitive condition depends on an amendment, needs to know whether a change affects their application. They must currently connect a notice, its subsequent amendments, the relevant post code and any referenced eligibility dates themselves.

Potential consequences include a missed application or fee window, abandoning a potentially suitable post, making an invalid category claim, or using obsolete dates when checking evidence. The CGL amendment explicitly reports candidate requests after the initial application window closed and says that over 28 lakh applications had already been received. This establishes scale and a real reason for reopening, but does not measure how many applicants missed amendments. [CGL amendment, paragraphs 1–3][CGL-A]

The Selection Post original notice directs applicants to check regional websites and states that the authority scrutinizes eligibility after application. A user needs an explanation of the affected criterion, the original and amended values, relevant unaffected criteria in the supplied data, a source reference and an explicit uncertain outcome when evidence is missing. [Selection original, paragraphs 1–2][SEL-O]

The proposed user needs and consequences are inferred from the notices. No candidate interviews, usability study or outcome measurement has been conducted.

## Case 1 | SSC Selection Post Phase XIV, 27 April 2026

**Verified** from the Eastern Region two-page corrigendum, file S-S.11020/1/2026-Recruitment. It modifies disability-category suitability entries for twelve specific post codes from the notice of 13 April. The old values below are supplied by the corrigendum itself. [Selection amendment, pp. 1–2][SEL-A]

| Post codes | Change recorded in the corrigendum |
| --- | --- |
| ER11126, ER11326, ER14426, ER14526 | HH column changes from No to Yes, with HH listed. |
| ER13026, ER13126, ER13626, ER13926, ER14026, ER14326 | HH column changes from No to Yes, with D and HH listed. |
| ER11526 | OH list substitutes BL for BA, preserving OL, AAV, CP, LC and Dw. The HH column now permits D and HH. |
| ER12726 | Previously negative OH, HH and Other entries become positive for OH codes OL, LC, Dw, AAV, HH codes D, HH, and Other codes MD, MI, ASD-M, SLD. |

The amendment preserves the other provisions of the original notice. It does not itself change application dates, qualifications, age limits or vacancy figures. Post-specific suitability and reservation vacancies are distinct criteria. The original notice lists post details and instructs applicants to consult the official post-details portal for more information. The portal returned no readable detail in this research interface, so the historical pre-amendment suitability entries have not been independently recovered from it. [Selection original][SEL-O] [SSC post-details portal][SEL-P]

**Candidate-impact examples (hypothetical)**

- For ER11526, an applicant with BL gains the listed OH suitability criterion. BA is removed from that list. An applicant with an unaffected code, such as OL, has the same listed suitability before and after.
- For ER11126, an applicant with HH gains a listed suitability criterion. D cannot be assumed to be included merely because both codes appear in other posts.
- For ER12726, assess each explicitly listed subcategory individually. Other criteria require their own evidence.

Use the official disability codes as written until their definitions are confirmed. A suitability result alone cannot establish application eligibility, reservation entitlement or fitness.

## Case 2 | SSC CGL 2026, 23 June 2026 reopening

**Verified** by comparing the original SSC CGL notice published on 21 May with the reopening amendment of 23 June, file HQ-C11018/1/2026-C-1. [CGL original][CGL-O] [CGL amendment][CGL-A]

| Field or rule | Original | Amended or derived | Citation |
| --- | --- | --- | --- |
| Application | 21 May–22 Jun, ending 23:00 | Original window plus reopening 23 Jun 23:00 to 25 Jun 23:00 | Original p. 1, amendment §3 |
| Online fee cutoff | 23 Jun, 23:00 | 26 Jun, 23:00 | Original §10.4, amendment §4 |
| Correction window | 29 Jun–1 Jul, ending 23:00 | 1–3 Jul, ending 23:00 | Original §11, amendment §4 |
| General category-status cutoff, where the closing date controls | 22 Jun | 25 Jun | Original §6.4, amendment §4 |
| OBC non-creamy-layer status | 22 Jun | 25 Jun | Original §6.5, amendment §4 |
| ESM one-year engagement/status deadline | 22 Jun 2027 | 25 Jun 2027 (derived by applying the referenced one-year rule) | Original §5.6, amendment §4 |
| Age assessment date | 1 Aug 2026 | 1 Aug 2026 | Original §5, amendment §5 |
| Essential educational qualification deadline | 1 Aug 2026 | 1 Aug 2026 | Original §§8, 8.5, amendment §5 |

All dates in the table are in 2026 unless otherwise specified. The reopening begins after a gap between the windows. The amendment does not extend every time-dependent requirement. For example, fixed dates for age and education retain their values. The EWS income and asset certificate financial-year requirement (§6.4) is also distinct from the deadline for category status. The original §5.2 codes 10–11 and §5.8 contain further service-related closing-date references worth checking during Plan before making any broader coverage claim.

**Important nuance.** Section 6.4 assesses the actual relevant category status on the crucial date, subject to exceptions. Section 6.5 assesses the OBC non-creamy-layer condition. A certificate’s issue date by itself cannot determine those claims. The ESM derived date is an interpretation of the explicitly stated dependency, pending review during Plan for a fixture containing the full qualification and evidence conditions.

**Candidate-impact examples (hypothetical)**

- A candidate attempting submission on 24 June at noon falls in the reopened window. A submission during the earlier gap still falls outside both stated windows.
- A candidate who meets a relevant closing-date-dependent status condition on 24 June may change from failing that criterion to meeting it, if supported by the necessary facts and evidence.
- A candidate whose educational qualification is obtained on 2 August still misses the specified education date. A date shift based solely on the new closing date would give an incorrect result.

## Alternatives and opportunity

- Recruitment aggregators and news outlets are valuable for discovery and reminders. For example, an accessible CGL news result reported the revised schedule and reason for reopening. The observed article format emphasizes an update; it does not establish a candidate-specific dependency evaluation. No systematic comparison of aggregator offerings was performed. [Careers360 CGL reopening report][NEWS]
- Manual comparison can be accurate and is required for trustworthy fixture preparation. It becomes laborious as post codes, cross-references and multiple amendments accumulate. The original CGL notice spans 132 pages, with relevant rules in several sections.
- Generative document summaries can help explain difficult prose. Their outputs may vary or omit a qualifier. A fluent explanation is insufficient evidence that exact dates, dependencies and conflicts have been applied correctly. No comparative model accuracy or performance measurement has been conducted.

NoticePatch's opportunity is to provide a repeatable evaluation with explicit rule dependencies, candidate-specific outcomes and evidence sufficient for a person to audit the result. Its originality and effectiveness still require demonstration and testing.

## Recommended MVP

Build a small static, responsive browser application using a curated structured representation of the two case studies. A plain JavaScript rule engine shared with Node's built-in test runner is a plausible zero-dependency implementation and permits hosting on GitHub Pages or an offline runnable release. Confirm the approach in Plan.

- Ship one curated original-and-amendment dataset for CGL and one for Selection Post. Label the normalization as manual and covered criteria as partial. Trace each rule to a URL, section or row and page when available.
- Model application windows, typed dates, closing-date references and post-code-specific set substitutions. Recalculate explicit dependencies, preserve fixed-date values and distinguish direct amendments from derived changes.
- Evaluate a small set of candidate facts against the covered criteria before and after amendment. Report each as met, unmet, unknown or conflict, along with gained/lost/unchanged/undetermined impact. Use hypothetical candidate profiles and avoid collecting personal documents.
- Preserve amendment history, both values and evidence. Reject unsupported operations, missing required source references or invalid values. Detect contradictory amendments on the same target or ambiguous ordering, surface the conflicting claims and withhold affected conclusions. Include at least one clearly labeled synthetic conflict case.
- Provide a one-click preset demo, interactive candidate inputs, rule change view and source-linked result. Show the historical snapshot date, scope, and partial evidence status prominently.
- Ship automated tests of cross-reference recalculation, fixed dates, reopening gaps and endpoints, additions/removals, unknown facts, scope isolation, amendment replay and conflicts. Compare a naive latest-value baseline only against newly constructed and independently checked scenarios if time permits.

Out of scope are arbitrary PDF extraction, OCR, nationwide monitoring or scraping, authentication, a database/backend, notifications, broad recruitment coverage, runtime LLM calls and final eligibility certification. Official source normalization is a build-time human-reviewed task. A local browser demo should work without network access except for following source links. Use the remaining 42 hours to prioritize the engine, tests and accessible demo.

## Remaining discovery risks

- Full historical Selection Post details are unavailable here. Source old values directly to the corrigendum and model unknown fields explicitly.
- The two documents do not represent a comprehensive amendment history. Later corrections or external rules may alter any result. The MVP must name its source set and historical scope.
- Date-only and exact-time semantics, timezone, category definitions and coverage of special CGL rules need explicit decisions and fixtures in Plan.
- Establish manually reviewed expected results before coding. Add synthetic cases separately and label their origin in the demo and tests.
- No production code, raw PDF extraction evaluation or new benchmark results exist at the end of this stage.

## Source register

Official SSC documents were accessible through the web research tool on 22 December 2026. The facts above are derived from their text. They have not been downloaded, hashed or independently normalized into fixtures during Understand.

- [SEL-O] SSC Selection Post Phase XIV original, 13 Apr 2026, pp. 1–2 and Annexure III. [Official PDF][SEL-O]
- [SEL-A] SSC Eastern Region suitability corrigendum, 27 Apr 2026, pp. 1–2, rows 1–12. [Official PDF][SEL-A]
- [SEL-P] SSC post-details portal, linked by the original. [Official portal][SEL-P]
- [CGL-O] SSC CGL 2026 original, 21 May 2026, p. 1 and §§5, 6, 8, 10, 11. [Official PDF][CGL-O]
- [CGL-A] SSC CGL reopening amendment, 23 Jun 2026, p. 1, §§1–5. [Official PDF][CGL-A]
- [NEWS] Secondary reporting, used only as an illustrative alternative. [Careers360 article][NEWS]

[SEL-O]: https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_RHQ_2026_phase_xiv.pdf
[SEL-A]: https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/corrigendum_27042026.pdf
[SEL-P]: https://ssc.gov.in/rhq-selection-post/rhq-post-details
[CGL-O]: https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf
[CGL-A]: https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CGLE_Reopen_23062026.pdf
[NEWS]: https://news.careers360.com/ssc-cgl-2026-application-window-reopens-till-june-25-ssc-gov-in-how-to-apply-fee-payment-exam-pattern-more-than-28-lakh-candidates/amp
