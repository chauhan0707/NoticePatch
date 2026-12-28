# NoticePatch

**What changed for your application?** Choose a recruitment notice and compare one set of answers with the original and revised requirements. NoticePatch shows what changed for you, which details are missing and where to check the source.

The examples are historical. NoticePatch cannot tell you that a portal is open today or decide overall eligibility. It checks only the conditions shown.

> This walkthrough describes the applicant-guidance branch. To reproduce it, run this checkout locally. The published site follows protected main.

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

## Historical v0.2.0 runtime and results

[PR #6](https://github.com/chauhan0707/NoticePatch/pull/6) integrated the criterion explanations and the creator evidence reset at `b641813f0b3562c60b1302e9985c3e5c454a90cb`. Changing a populated post or group clears the old suitability codes and clauses. Recheck both notices before accepting a replacement.

Node passed **172/172 tests**, including the **73** independently checked assertions. The frozen comparison scored **53/53 versus 38/53** on 27 CGL and 18 Selection Post assertions derived from actual notices plus eight synthetic replay assertions. These counts measure this fixture set only. The walkthrough has no independent usability score. Verify the source clauses before relying on any modeled criterion. Overall recruitment eligibility remains outside scope.

Use the [runtime ZIP](https://github.com/chauhan0707/NoticePatch/archive/b641813f0b3562c60b1302e9985c3e5c454a90cb.zip) to reproduce this merge. PR #7 updated the release walkthrough. See the [corrected-head native review](https://github.com/chauhan0707/NoticePatch/pull/6#issuecomment-8151910667) and [protected verification workflow](.github/workflows/verify.yml).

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

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/). Keep the server running during exploration. The published version is available on [GitHub Pages](https://chauhan0707.github.io/NoticePatch/).

**Historical delivery at v0.1.0** — 149/149 Node tests, 53/53 frozen primary assertions versus 38/53 for the specified latest-write comparator, 12/12 separate RCF source-derived assertions and 24/24 deployed Edge browser checks on the successful signed-out retry. The v0.1.0 release and initial verified deployment use [commit `9f91ece`](https://github.com/chauhan0707/NoticePatch/commit/9f91eced221a223765eff57dff891752a009da3c). The release ZIP downloaded without authentication and matched SHA-256 `2b358231651698790394f73d679f17f891f0aec0e1a3353e04e78b8c0e15af59`. GitHub Pages publishes `main` from the repository root; subsequent merges can move the live source beyond the fixed release tag. See the [evidence map](docs/engineering-evidence.md) for commands, actual failures and limits.

## Check your own details

1. Pick your recruitment and choose **Check my details**. Enter only facts you know. Times use India Standard Time (IST), including seconds near a deadline. Open **What should I enter?** for guidance or choose **I don’t know**. A blank or unknown answer cannot fail a requirement.
2. Use **See results**. Each comparison uses the same answers for both versions. Look at the first result and next steps. **Go to answer** returns to a missing field. Overlap and date errors point to the specific controls. Correct entries against your records. Editing an answer cannot change what happened.
3. Open **Why & sources** or any requirement to see the answer, both rules and supporting pages. **Help with results** offers guided questions for this case. A missing hour or disputed amendment requires source clarification. Supplying more personal details cannot settle it.

Answers stay in this tab. The selector in **Your details** keeps each fictional example separate from personal entries. Switching examples changes the entire profile. To vary one fact, edit the field in a fictional example, then choose **Restore original example**. **Clear notice answers** asks before removing all drafts for the selected notice. Reload clears every draft. Replacing an imported or created case resets its answers.

If a recruitment is missing, **Use my documents** opens [guided preparation](docs/guided-case-builder.md). The creator supports one inclusive date or one post and group’s suitability list. PDF suggestions are limited, and both sources need human review. **Import JSON** activates a separately prepared case after review. Downloads contain case information only.

## Judge walkthrough (about 85 seconds)

**0–20 seconds · Find the gap.** Choose SSC CGL 2026. The original window closed at 23:00 IST on 22 June. The additional window ran from 23 June at 23:00 through 25 June at 23:00. Choose **Try fictional example**. Noon on 24 June newly fits. The correction attempt no longer fits.

**20–40 seconds · Check the source.** Choose **Why & sources** under Application timing. Inspect the two intervals and the reopening notice §3. Return to the result and switch to the 23 June noon example. That attempt fell in the gap. A single extended deadline would miss this distinction.

**40–65 seconds · Find the missing fact.** Switch back to the reopening example. Expand **Also check**. The qualification was completed after the fixed 1 August cutoff. Under OBC status, choose **Go to answer**. A period covering 25 June is needed because the status date followed the closing date. The result stays unresolved without that information.

**65–85 seconds · See the limits.** Select the fictional conflict and try its example. Compare the two proposed dates under **Help with results**. The linked date also remains unresolved. The independent check still works. Reuse the same case with different answers without reading or extracting the notices again.

| Explore a case | Select or change | Verify |
| --- | --- | --- |
| SSC CGL 2026 | Reopening · 24 June noon; then Gap · 23 June noon | Submission gained in reopened window; gap outside both. Inspect the category cutoff and unchanged education/age dates. |
| SSC Selection Post Phase XIV | ER11526 · BL (gained); then ER11526 · BA (lost) | The revised OH list substitutes BL for BA; OL remains unchanged. Compare corrigendum row 3. |
| SSC Constable Driver 2025 | Unspecified opening · 31 October noon | The opening hour is missing. A known closing time cannot establish this attempt. |
| RCF Management Trainee 2026 | Both timing criteria gained; then After the revised cutoffs | Education timing 1 February → 1 August; application closing 24 August → 10 September, 17:00 IST. Age reference remains 1 February. |
| Fictional conflict | Fictional attempt · 16 June | Competing writes and dependent checks remain unresolved; independent rules remain usable. |
| Use my documents / Import JSON | Open the fictional template and follow review to activation | New supported cases use the same engine. Source claims await verification. Invalid imports retain the active case. |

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

In **Use my documents**, [prepare a deadline from local PDFs](docs/guided-case-builder.md#prepare-a-deadline-from-local-notices). Select one clause and numeric date per notice, then confirm the pages and dates in the guided form. [Mozilla PDF.js](vendor/README.md) ships locally under Apache-2.0. Serve .mjs modules with a JavaScript MIME type.

Human normalization and independent source review are required. There is no universal PDF extraction, live recruitment feed, runtime model, or overall eligibility decision. History is limited to the cited notice pairs, with missing or unsupported information surfaced explicitly. The ESM reference in CGL is a derived date interpretation. The fixed evaluations are small and correlated. Actual Edge coverage includes local and signed-out deployed runs; broader browser and accessibility coverage remains incomplete.

SSC and RCF source material is attributed through official links and clause locators in each JSON case. The repository carries structured interpretations and short paraphrases. The developer authorized this public delivery with no new software license grant. Ship and Automate verification are complete. See the [automation pull request](https://github.com/chauhan0707/NoticePatch/pull/1) and [workflow history](https://github.com/chauhan0707/NoticePatch/actions/workflows/verify.yml).
