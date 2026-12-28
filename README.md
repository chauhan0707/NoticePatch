# NoticePatch

**When a recruitment notice changes, find out which rules changed, which conditions follow those changes, and what that means for a candidate.**

Recruitment authorities publish corrections separately from long original notices. Applicants must reconcile old dates, new windows, linked conditions and post-specific requirements. A summary of the newest notice can omit a dependency. Replacing every date with the newest date can also change a condition the authority explicitly preserved.

NoticePatch is a **versioned recruitment rule-change engine**. It replays structured amendments, recalculates linked conditions and compares the same fictional or self-reported facts against both versions. Every result carries its rule history, source clauses and unresolved issues.

**[Open the live application](https://chauhan0707.github.io/NoticePatch/)** · [Public source repository](https://github.com/chauhan0707/NoticePatch) · [Download main as ZIP](https://github.com/chauhan0707/NoticePatch/archive/refs/heads/main.zip)

The public application and source archive require no login, paid service or runtime API key.

### A real example — SSC CGL 2026

The [original notice](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/Notice_of_adv_cgl_2026.pdf#page=1) and [23 June reopening notice](https://ssc.gov.in/api/attachment/uploads/masterData/NoticeBoards/CGLE_Reopen_23062026.pdf#page=1) illustrate three different effects.

| Rule | Original | Amended | Why |
| --- | --- | --- | --- |
| Application closing | 22 June, 23:00 | 25 June, 23:00 | Direct amendment, with a reopening interval beginning 23 June at 23:00 |
| Relevant category-status reference | 22 June | 25 June | Original §6.4 and amendment §4 link the date to the application closing |
| Essential education cutoff | 1 August | 1 August | The original §8 and amendment §5 retain the fixed date |

A fictional applicant submitting on 24 June at noon gains the modeled application-timing criterion. A qualification obtained on 2 August remains late. An attempt in the gap between windows remains outside both. All dates are 2026, times IST. See the [actual case](cases/ssc-cgl-2026.json) and [source audit](docs/test-verification.md).

## Reviewed runtime and results

[PR #6](https://github.com/chauhan0707/NoticePatch/pull/6) integrated the criterion explanations and the creator evidence reset at `b641813f0b3562c60b1302e9985c3e5c454a90cb`. Changing a populated post or group clears the old suitability codes and clauses. Recheck both notices before accepting a replacement.

Node passed **172/172 tests**, including the **73** independently checked assertions. The frozen comparison scored **53/53 versus 38/53** on 27 CGL and 18 Selection Post assertions derived from actual notices plus eight synthetic replay assertions. These counts measure this fixture set only. The walkthrough has no independent usability score. Verify the source clauses before relying on any modeled criterion. Overall recruitment eligibility remains outside scope.

Use the [runtime ZIP](https://github.com/chauhan0707/NoticePatch/archive/b641813f0b3562c60b1302e9985c3e5c454a90cb.zip) to reproduce this merge. This guide is the only file changed by the documentation PR. See the [corrected-head native review](https://github.com/chauhan0707/NoticePatch/pull/6#issuecomment-8151910667) and [protected verification workflow](.github/workflows/verify.yml).

## Run and verify locally

Requires Node.js 24, npm, Python 3 and a modern browser. Tested on Windows with Node 24.11.1 and Python 3.13.17. No package installation, API key or account is needed to run the application.

Clone the [public repository](https://github.com/chauhan0707/NoticePatch) or extract [the main branch ZIP](https://github.com/chauhan0707/NoticePatch/archive/refs/heads/main.zip). For a pull request, check out its head commit to reproduce that revision. The [historical v0.1.0 release](https://github.com/chauhan0707/NoticePatch/releases/tag/v0.1.0) predates the PDF reader and the current applicant journey.

From the repository or extracted archive root:

~~~sh
npm test
npm run benchmark
python -m http.server 8000 --bind 127.0.0.1
~~~

Downloaded source archives support the same commands. Their benchmark reports `commit` and `dirty` as `null` because Git metadata is absent.

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Keep the server running during exploration. The same application is available on [GitHub Pages](https://chauhan0707.github.io/NoticePatch/).

**Historical delivery at v0.1.0** — 149/149 Node tests, 53/53 frozen primary assertions versus 38/53 for the specified latest-write comparator, 12/12 separate RCF source-derived assertions and 24/24 deployed Edge browser checks on the successful signed-out retry. The v0.1.0 release and initial verified deployment use [commit `9f91ece`](https://github.com/chauhan0707/NoticePatch/commit/9f91eced221a223765eff57dff891752a009da3c). The release ZIP downloaded without authentication and matched SHA-256 `2b358231651698790394f73d679f17f891f0aec0e1a3353e04e78b8c0e15af59`. GitHub Pages publishes `main` from the repository root; subsequent merges can move the live source beyond the fixed release tag. See the [evidence map](docs/engineering-evidence.md) for commands, actual failures and limits.

## Judge walkthrough (about 100 seconds)

**0–40 seconds · SSC CGL.** On a fresh page choose **Try fictional example**. Open **Application timing** to compare the entered time with each schedule and inspect the reopening clause. The June 24 attempt fits only the later window. Compare the linked category cutoff with the fixed age reference. To check a gap, select the June 23 noon example.

**40–60 seconds · Check the dependency.** Inspect the category date moving from 22 to 25 June while education stays at 1 August. At second precision in IST, try 23 June 2026 at 22:59 and 23:00, then 25 June at 23:00 and 23:00:01. The amended rule gives unmet, met, met, unmet.

**60–85 seconds · Selection Post.** Compare ER11526 with BL and BA. Open row 3 to see why the same revision helps one example and hurts the other.

**85–105 seconds · Fictional conflict.** Choose the 16 June attempt. Trace an unresolved dependency and compare it with an unaffected criterion.

Each notice keeps your answers separate from each fictional example in this page’s memory. **Clear notice answers** clears all answers and example edits for the selected notice. Reload to clear all drafts. Activating a replacement import or created case clears that slot’s answers.

| Explore a case | Select or change | Verify |
| --- | --- | --- |
| SSC CGL 2026 | Reopening · 24 June noon; then Gap · 23 June noon | Submission gained in reopened window; gap outside both. Inspect the category cutoff and unchanged education/age dates. |
| SSC Selection Post Phase XIV | ER11526 · BL (gained); then ER11526 · BA (lost) | The revised OH list substitutes BL for BA; OL remains unchanged. Compare corrigendum row 3. |
| SSC Constable Driver 2025 | Unspecified opening · 31 October noon | The opening hour is missing. A known closing time cannot establish this attempt. |
| RCF Management Trainee 2026 | Both timing criteria gained; then After the revised cutoffs | Education timing 1 February → 1 August; application closing 24 August → 10 September, 17:00 IST. Age reference remains 1 February. |
| Fictional conflict | Fictional attempt · 16 June | Competing writes and dependent checks remain unresolved; independent rules remain usable. |
| Create a case / Import JSON | Open the fictional template and follow review to activation | New supported cases use the same engine. Source claims await verification. Invalid imports retain the active case. |

RCF is a historical source-pair comparison with a modeled continuous **scheduled** window. Actual posting time and portal continuity are unverified. Selection's old values come from the corrigendum; the historical portal details were unavailable. The walkthrough uses hypothetical facts and evaluates specific criteria only.

## How it works

~~~mermaid
flowchart LR
  A[Official original and amendments] --> B[Manual or Codex-assisted preparation]
  B --> C[Human source verification]
  C --> D[Structured v1 case JSON]
  D --> E[Validation]
  E --> F[Deterministic replay]
  F --> G[Original and amended dependency resolution]
  H[Same candidate facts] --> I[Criterion comparison]
  G --> I
  I --> J[Impact, diagnostics and source evidence]
~~~

Codex helped research, plan, implement, independently test and review the project. Maintainers can also invoke the reusable repository skill **`$noticepatch-normalize`** to prepare proposed case JSON with a clause review checklist. Review source fidelity before selecting **Import JSON**, choosing a valid local file and explicitly activating it. The application itself uses vanilla JavaScript, HTML and CSS, shared browser/Node core modules and local in-memory facts. It makes no AI inference or automatic document requests. Source links are optional navigation.

Try a new case with [the downloadable example](cases/import-example.json) or [guided creation](docs/guided-case-builder.md). Use the [skill guide](docs/notice-normalization.md) for discovery, invocation, validation and the observed RCF evaluation.

## Why these tests matter

| Frozen assertion family | NoticePatch | Latest-write |
| --- | ---: | ---: |
| CGL (real, 27) | 27/27 | 20/27 |
| Selection Post (real, 18) | 18/18 | 18/18 |
| Real subtotal | 45/45 | 38/45 |
| Synthetic replay (8) | 8/8 | 0/8 |
| Total | **53/53** | **38/53** |

Both engines use the same normalized fixtures and candidate operators. Latest-write applies direct changes and reuses original resolved values for expressions, while NoticePatch resolves dependencies and validates amendment authority and preconditions. Selection Post consists of direct scoped set replacements, explaining the tie. This small fixed benchmark measures the specified rule behaviors on manually normalized examples. [Per-row results](benchmarks/results.json) · [Comparator](scripts/latest-write.js) · [Methodology](docs/test-verification.md)

## Automated correctness and delivery

Every push and pull request runs [NoticePatch verification](.github/workflows/verify.yml) on Ubuntu with Node 24, a read-only contents token and no persisted checkout credentials. From a committed checkout, reproduce the gates with:

~~~sh
npm test
npm run benchmark
node --test tests/oracles.test.js tests/rcf-holdout.test.js
python scripts/verify-release.py
~~~

The benchmark checks each of the 53 frozen C01–C27, S01–S18 and X01–X08 outcomes against the historical source-reviewed report and checks comparator parity. It exits 1 with the affected row and expected/actual values on regression. The snapshot check extracts public tracked files without Git metadata, reruns the documented commands and verifies null commit/dirty metadata.

Historically, a deliberate isolated removal of the before-value precondition caused X04 to fail locally and in the [negative push run](https://github.com/chauhan0707/NoticePatch/actions/runs/51442192140). The correct [push](https://github.com/chauhan0707/NoticePatch/actions/runs/51442102563) and [pull request](https://github.com/chauhan0707/NoticePatch/actions/runs/51442438903) passed all gates with 149 tests and 53/53 vs 38/53 benchmark. Main requires the actual GitHub Actions check **NoticePatch correctness and release**, up-to-date branches and a PR, including administrators, with zero required approvals. See [engineering evidence](docs/engineering-evidence.md#verified-automation).

## Engineering documentation

- [Architecture, schema and behavior contract](docs/architecture.md) — supported types, chronology, dependency resolution, conflicts, candidate semantics and validation.
- [Source preparation and reusable Codex skill](docs/notice-normalization.md) — workflow, RCF evaluation, provenance and limitations.
- [Guided case creation](docs/guided-case-builder.md) — supported form patterns, file export/import and independent fictional example.
- [Judge-verifiable engineering record](docs/engineering-evidence.md) — scoring criteria, lifecycle, commits, reproducible commands, failures and model decisions.
- [Discovery](docs/discovery.md), [frozen acceptance criteria](docs/acceptance.md), [Test audit](docs/test-verification.md) and [Review](docs/review.md) — decisions and evidence established earlier in development.

## Scope and publication

In Create a case, [prepare a deadline from local PDFs](docs/guided-case-builder.md#prepare-a-deadline-from-local-notices). Select one clause and numeric date per notice, then confirm the pages and dates in the guided form. [Mozilla PDF.js](vendor/README.md) ships locally under Apache-2.0. Serve .mjs modules with a JavaScript MIME type.

Human normalization and independent source review are required. There is no universal PDF extraction, live recruitment feed, runtime model, or overall eligibility decision. History is limited to the cited notice pairs, with missing or unsupported information surfaced explicitly. The ESM reference in CGL is a derived date interpretation. The fixed evaluations are small and correlated. Actual Edge coverage includes local and signed-out deployed runs; broader browser and accessibility coverage remains incomplete.

SSC and RCF source material is attributed through official links and clause locators in each JSON case. The repository carries structured interpretations and short paraphrases. The developer authorized this public delivery with no new software license grant. Ship and Automate verification are complete. See the [automation pull request](https://github.com/chauhan0707/NoticePatch/pull/1) and [workflow history](https://github.com/chauhan0707/NoticePatch/actions/workflows/verify.yml).
