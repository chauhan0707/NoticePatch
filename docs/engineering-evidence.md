# Engineering evidence for judges

NoticePatch was built to reconcile recruitment rule versions and expose the candidate consequences of amendments. The project uses case-independent deterministic evaluation plus Codex-assisted preparation for supported structured data. This record connects the implemented behavior and documented workflow to verifiable artifacts. The [public repository](https://github.com/chauhan0707/NoticePatch), [deployed application](https://chauhan0707.github.io/NoticePatch/) and [runnable v0.1.0 release](https://github.com/chauhan0707/NoticePatch/releases/tag/v0.1.0) are verified. Automation is verified through real GitHub Actions runs and main branch protection.

## Applicant guidance verification

Developer feedback about the number of controls led to a mobile reproduction. On a fresh 390 × 844 CGL view the example button began below the fold. Focusing the entire result container could land below the verdict. The new entry path prioritizes personal details, scrolls directly to the heading and separates outcome guidance from rule totals.

[Guidance tests](../tests/guidance.test.js) add 13 checks to the existing 172. They cover the gap and endpoints, remaining uncertainty, actions for invalid histories, missing answers, suitability changes and original versus linked dates. The [browser harness](../scripts/browser-check.js) opens the new disclosures before testing their contents, verifies keyboard navigation from help, checks cancellation and one-example restoration, and guards against overflow from long imported titles. The first navigation run passed 20 of 27. Seven tests relied on old selectors, text, focus colors or immediately visible details. After adapting the interactions all 27 passed. Three additional scenarios bring Chrome verification to 30 of 30. These are automated observations. Physical devices, screen readers and human comprehension remain unverified.

## Reproduce the current checkout

The historical release below predates local PDF preparation. Use the [main branch archive](https://github.com/chauhan0707/NoticePatch/archive/refs/heads/main.zip) for the integrated application or check out a specific PR head for proposed changes. The [decision tests](../tests/decision.test.js) cover the relationship between each result and its explanation. The [browser checks](../scripts/browser-check.js) exercise keyboard input, correction of invalid histories, draft isolation, evidence resets, download and reimport. The frozen benchmark has a separate scope.

From the root (Node 24, npm, Python 3 and Git):

~~~sh
npm test
node --test tests/oracles.test.js tests/rcf-holdout.test.js
npm run benchmark
python scripts/verify-release.py
git diff --check
python -m http.server 8000 --bind 127.0.0.1
~~~

The independent command includes 13 RCF tests (one structural/replay check and 12 expectation rows). Run the snapshot check in a Git checkout. It tests the committed tree at HEAD. The full suite includes those tests. The frozen benchmark prints exact expected/actual values, categories, per-row pass/fail, family totals, Node version, commit and dirty-worktree status. Source archives without Git metadata report `null` for the last two fields; the release tag identifies their source. To save machine-readable output outside the repository:

~~~sh
node scripts/benchmark.js ../noticepatch-benchmark.json
~~~

Optional actual browser verification on Windows with installed Edge; choose a writable private output directory outside the repository.

~~~powershell
node scripts/browser-check.js 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' '..\noticepatch-browser-evidence'
~~~

The harness starts its own loopback server, uses a disposable browser profile, tests strict project subpath and root paths, and saves named results, screenshots and downloaded case files. To verify a deployed project, pass its credential-free HTTPS URL ending in `/NoticePatch/` as the third argument. This targets the public application directly and checks for unexpected requests, request methods and submitted data. The [reviewed application commit](../PROJECT_STATE.md) `7f0f881f4f3d7c31945be9ac7ef3bb55745f7475` passed 149/149 Node tests, 53/53 frozen primary assertions versus 38/53 baseline, 12/12 RCF assertions and 24/24 actual Edge 159 checks (66 local requests, zero page errors or unexpected external requests). Task 07 reran the actual Edge harness with the same 24/24 result, 66 local requests and zero errors, and rechecked the Python local server, skill validator and CLI discovery. Browser output is a bounded automated observation, including 1366×768 and 390×844. The prior Chrome attempt failed to expose a debugging target before navigation. Full cross-browser, assistive-technology and human usability verification remain incomplete.

## Verified public delivery

The public source, application and release can be inspected without an account. GitHub Pages publishes `main` from `/` with `.nojekyll` and HTTPS. The initial successful deployment and fixed release tag both identify [commit `9f91ece`](https://github.com/chauhan0707/NoticePatch/commit/9f91eced221a223765eff57dff891752a009da3c); subsequent documentation commits on main can advance the Pages deployment without changing the application.

- Signed-out clone at the release commit: 23 commits, 52 tracked files, 149/149 Node tests and 53/53 vs 38/53; the public Git tree matched.
- Signed-out live checks returned HTTP 200 for 23 deployed assets, all byte-identical to the verified commit. Edge 159 first passed 23/24 checks with an initial-load wait timeout; a new signed-out profile passed 24/24, 65 requests, zero page errors or unexpected requests. Automated walkthrough time on the passing run was 832 ms, with desktop and mobile coverage. Fictional candidate facts were used.
- [Release archive](https://github.com/chauhan0707/NoticePatch/releases/download/v0.1.0/NoticePatch-v0.1.0.zip) returned HTTP 200 without credentials; SHA-256 `2b358231651698790394f73d679f17f891f0aec0e1a3353e04e78b8c0e15af59` (156,544 bytes). The separately extracted matching archive passed all 149 tests, 53 frozen rows against 38 comparator rows and 24 local Edge checks. The release source is fixed at v0.1.0; there is no dependency installation or paid runtime service.

To repeat the deployed browser verification from the repository root on Windows:

~~~powershell
node scripts/browser-check.js 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' '..\noticepatch-deployed-evidence' 'https://chauhan0707.github.io/NoticePatch/'
~~~

## What differentiates the engine

| Approach | What it provides | Additional NoticePatch capability |
| --- | --- | --- |
| Document summarization | A readable account of document text | Structured before/after rule values, specified predicate semantics and explicit uncertainty |
| Text comparison | Visibility into changed wording | Computed impact on linked conditions whose wording may stay the same |
| Recruitment alerts | Discovery of new postings and updates | Candidate-specific comparison of the same facts across both historical snapshots |
| Naive latest-write processing | Latest direct values under an ordering convention | Version/old-value preconditions, explicit chronology, conflict propagation and typed dependency recalculation |

These are conceptual comparisons of techniques. No representative market survey or generative model comparison was run. The frozen [acceptance criteria](acceptance.md), [oracle](../scripts/benchmark-oracle.js) and [comparator](../scripts/latest-write.js) evaluate one specific processing baseline on the same manually normalized cases and facts. The comparator validates inputs, resolves the original snapshot, applies direct replacements in canonical topological order regardless of version or disputed authority, and reuses original expression values. Direct unknowns, windows, scoped code lists and candidate operators retain their semantics. It does not test raw document reading, summarization, other products or other AI models.

| Population | Engine | Latest-write | Key distinction |
| --- | ---: | ---: | --- |
| Real CGL, 27 rows | 27 | 20 | C04–C07, C21–C23 required linked date/status recalculation |
| Real Selection, 18 rows | 18 | 18 | Direct code-list replacements and shared scope/operators |
| Real subtotal, 45 rows | 45 | 38 | Seven linked-rule differences |
| Synthetic replay, 8 rows | 8 | 0 | Conflict, stale versions, old value mismatch, cycle, linked changes and unknown propagation |
| Total, 53 rows | 53 | 38 | 15 engine-only passes, 38 shared passes, zero shared failures or baseline-only passes |

Each row is one assertion, sometimes grouped across multiple posts. Four additional frozen quality rows and later holdouts are tested outside this score. CGL and Selection are two historical real case families; the deliberately diagnostic synthetic family has eight rows. Manual normalization and correlated rows limit statistical generalizability. Reproducing the score verifies the particular contract and dataset. [Full results](../benchmarks/results.json) · [Method and independent source audit](test-verification.md)

## Lifecycle record

| Stage | Artifact to inspect | Judge-verifiable result and remaining limit |
| --- | --- | --- |
| Understand | `f9e64bd`, [discovery](discovery.md) | Source-linked recruitment failure mode, user scope; opportunity based on selected notices |
| Plan | `154233f`, [architecture](architecture.md), [acceptance](acceptance.md) | State, version and check semantics and 53 primary + 4 quality expectations specified before implementation |
| Build | `6b249ce`, `b560cf4`, [core](../src/core/index.js), [UI](../src/ui/app.js), [manifest](../cases/manifest.json) | Shared pure modules and static application; run local demo and Node suite. Manual data preparation |
| Test | `ff68dfe`, [independent tests](../tests/independent.test.js), [verification](test-verification.md) | Three actual defects fixed; source-derived Driver holdout and frozen comparison. No universal source-completeness claim |
| Review | `1ecdd71`, `cb2bf32`, `eecb5a2`, [review record](review.md); `d3cca4f`, `1340c1b` | Typed input, performance, provenance, UI and dialog regressions corrected; guided and skill workflows independently reviewed |
| Document | [README](../README.md), this record, [skill guide](notice-normalization.md), [engineering contract](../AGENTS.md) | Local commands, source trace, methods, limitations and genuine artifacts exposed |
| Ship | [Public repository](https://github.com/chauhan0707/NoticePatch), [live app](https://chauhan0707.github.io/NoticePatch/), [v0.1.0](https://github.com/chauhan0707/NoticePatch/releases/tag/v0.1.0) | Verified public source, signed-out 24/24 deployed Edge checks on retry and byte-verified runnable download |
| Automate | [PR #1](https://github.com/chauhan0707/NoticePatch/pull/1), [CI workflow](../.github/workflows/verify.yml), [pass](https://github.com/chauhan0707/NoticePatch/actions/runs/51442438903), [controlled failure](https://github.com/chauhan0707/NoticePatch/actions/runs/51442192140) | Exact frozen rows, full tests, independent holdouts, runnable snapshot and enforced main check |

Use `git show <commit>` to inspect a historical change after obtaining the repository. The listed commits are reachable from the reviewed application commit. Raw private logs, generated proposals and experiment artifacts are preserved in the developer's evidence workspace for the submission pack; public readers can reproduce current behavior and inspect code/history.

## Five scoring criteria

Weights are supplied in the competition task brief. The [organizer's public page](https://www.geeksforgeeks.org/build-with-codex) describes building and submitting a working project; confirm detailed submission rules in the invitation.

| Criterion | Evidence | Verification and limits |
| --- | --- | --- |
| Lifecycle coverage and depth (30) | Stage table, incremental history, independent oracles, review fixes, this documentation | Compare Plan and Test commits via Git; eight lifecycle stages evidenced including public delivery and actual CI protection |
| Codex capability use and fit (25) | [AGENTS.md](../AGENTS.md), [skill](../.agents/skills/noticepatch-normalize/SKILL.md), [skill review](notice-normalization.md), [browser harness](../scripts/browser-check.js) | Repository instructions, source research, code/terminal/test work, browser CDP, explicit skill invocation and skill-creator validation. Reusable preparation workflow; no runtime model |
| Model and reasoning-effort discipline (20) | Observed choices below, bounded retrieval experiment, private completed-turn records | Match effort to task, independent source checks and evidence-based no-go. No comparative model cost/performance claim |
| Working result and engineering craft (15) | [validate](../src/core/validate.js), [replay](../src/core/replay.js), [resolve](../src/core/resolve.js), [evaluate](../src/core/evaluate.js), [results](../benchmarks/results.json) | Run tests/benchmark/Edge, inspect history and conflict/unknown in app. 149 tests and 53-row fixed benchmark; coverage is finite |
| Problem worth solving and originality (10) | [CGL](../cases/ssc-cgl-2026.json), [Selection](../cases/ssc-selection-xiv.json), [RCF](../cases/rcf-mt-2026.json) | Source-linked direct amendments, dependent conditions, unchanged references and bidirectional candidate impact. Historical modeled criteria, no claim of marketplace exclusivity |

## Failure and recovery evidence

| Observed issue or decision | Correction, verification and evidence |
| --- | --- |
| Independent Test: valid large import accepted by text parser then rejected by object path; 29/30 independent tests | Shared byte bound fixed in `ff68dfe`; large valid import regression in [independent.test.js](../tests/independent.test.js). Two additional Edge defects (inherited fact ID and collision with generated status-period ID) fixed in same commit; [actual details](test-verification.md). |
| Review: coercible non-string operator and hidden source DOM amplification | `1ecdd71` rejects invalid operators and renders evidence lazily. Edge observed 2,048 hidden evidence cards before; afterward zero until expansion. [Review and regression](review.md). |
| Review: conflict-heavy valid case took 2,376 ms | `cb2bf32` memoizes freezing shared references. Same 181,888-byte case took 160 ms, preserving 128 conflicts and 16,383 diagnostics. Single local timing observations, no timing threshold or general speed claim. [Regression](../tests/review-regressions.test.js). |
| Dedicated `codex review` initialization failed with state DB/access denied | Structured independent review using repository contracts, terminal probes, Node and actual Edge instead. Review finding record and the above actual commits establish the alternative. |
| Guided case date semantics/source-trust review | `d3cca4f` clarifies on-or-before and user-declared evidence labels. [Guided tests](../tests/guided-case.test.js), local 22/22 Edge after integration. |
| Skill creator validator failed on Python 3.13 with missing PyYAML | Installed Python 3.12 environment ran the same validator successfully; checked again after review. [Skill workflow](notice-normalization.md). |
| Task 06F: rapid close/reopen wiped guided draft or chosen import file | Strengthened harness observed 21/24 before correction, including both races and portable source-scope failure. `1340c1b` guards close-event reset and clarifies source scope. 24/24 after with zero page errors. [Browser harness](../scripts/browser-check.js); inspect that commit's actual diff. |

### AI feasibility experiment, 06D (private reproducibility artifacts)

A pre-registered, source-grounded browser retrieval experiment froze 22 queries over 58 candidate excerpts from six SSC PDFs, then compared BM25 with pinned quantized MiniLM (`Xenova/all-MiniLM-L6-v2`, revision `751bff37182d3f1213fa05d7196b954e230abad9`, Transformers.js 3.8.1). The freeze SHA-256 was `8f63fdac131ff53391c76a2f1b043ea7c83522fc95c8ab61e933b12b25dbd22b`. It was a separate task from the engine benchmark.

| Real positive queries | BM25 | MiniLM |
| --- | ---: | ---: |
| Top-1, 14 queries | 9/14 | 7/14 |
| Hit@3, 14 queries | 10/14 | 11/14 |
| Direct-query hit@3, 10 queries | 9/10 | 8/10 |

The predeclared gate required at least two net additional correct real hit@3 results and no substantial drop in top-1. Net improvement was one, with degradation on direct queries. New hits were contextual Selection pointers; actual old post detail was unavailable. Both methods forced irrelevant suggestions on six negative controls. In Edge, actual WASM inference worked: 46.21 MB raw assets, 6.27 s cold network first query and 17.9 ms median warm query in that environment. The accuracy gate failed. **NO-GO** for production integration. The stable application remained at `a705690`. Private plan, frozen input and hashes, lexical/semantic output, per-query comparison, scripts and actual browser timings are retained for the submission Evidence Pack. No MiniLM assets or prototype code are part of the app, and the evaluation is small with manual relevance judgments.

## Model and effort record

Local named-turn metadata records GPT-6.2 Sol (`gpt-6.2-sol`) throughout the following stages. Effort is observed, with task-specific rationale. The table reports settings and their fit; there was no controlled experiment across alternative models or effort levels.

| Task | Actual effort | Work and rationale |
| --- | --- | --- |
| Understand / Plan | Medium / High | Source discovery; deeper planning for typed contracts, freeze and sequencing |
| 03 core Build / 04 browser Build | Medium / Medium | Implement in modules using established contract; local deterministic tests and browser iterations |
| 05 Test / 06 Review | High / High | Independent adversarial reasoning, failure diagnosis, correctness and performance review |
| 06B guided workflow / 06C independent review | Medium / High | Bounded implementation with shared core; independent semantic and UI verification |
| 06D model feasibility | Medium | Bounded frozen comparison and measured gate, avoiding speculative integration |
| 06E skill and native/forward evaluation / 06F independent review | Medium / High | Reusable preparation workflow and separate source/evidence, privacy and dialog review |
| 07 Document | Medium | Synthesize existing contracts, independently check commands, source links, claims and release evidence |
| 08 Ship (two turns) | Medium | Verify publication safety, authenticate intended account, publish, test signed-out delivery and reproduce runnable source archive |
| 09 Automate | Medium | Implement bounded regression verification, observe deliberate negative and correct remote runs, protect main and verify delivery |

Private completed-turn projections preserve exact observed model, effort, timestamps and last available direct cumulative usage. Cached input is included in input; reasoning tokens are included in output. Distinguish per-turn and cumulative thread totals and treat interim snapshots as interim. High effort was applied to complex independent review and Medium to bounded synthesis and implementation. The evidence supports deliberate task selection and the measured NO-GO decision. It does not establish that different settings would have been worse or more expensive.

## Sources and publication boundaries

The source inventory and clause-level evidence live in each case JSON. The [Test audit](test-verification.md) and [RCF guide](notice-normalization.md) explain source limits. Task 06D later obtained and inspected all six original SSC PDFs and recorded byte hashes privately. Task 07 web recheck retrieved the CGL original, RCF listing including the corrigendum and both RCF PDFs. This web interface could not reopen the CGL amendment, Selection original/corrigendum/portal or Driver original/amendment; their prior official copies and locators are retained. Dynamic source histories may change. None of this establishes completeness of the authorities' later notice history.

The project uses manually normalized or Codex-assisted structured data, supported typed rules and fictional profiles. It has no general PDF extraction, runtime AI, age/degree equivalence calculation or overall candidate eligibility decision. A human must establish original and amendment authority, complete history, source fidelity and actual candidate facts. Unknown and conflict results are deliberately explicit. The ESM date is derived, the Selection old portal tables are missing, and RCF schedule continuity and corrigendum posting time are uncertain.

The repository contains source references, short structured paraphrases and synthetic data. Raw notice files, private transcripts, model telemetry, credentials and personal candidate records belong outside Git. The application runs locally without candidate persistence or outbound requests during measured browser checks; following a source link visits that authority. The developer authorized public delivery and no new software license. CI is an enforced release gate for main.

## Verified automation

The [workflow](../.github/workflows/verify.yml) executes on every push and pull request. Ubuntu 24.04 complements the prior Windows verification. Node 24, npm and Python use the existing dependency-free project; the job has a ten-minute timeout, `contents: read`, checkout credential persistence disabled, package-manager caching disabled and full SHA pins to the official checkout v7.0.1 and setup-node v7.1.0 releases. GitHub Actions logs show Contents: read. The workflow has no deployment step, secret inputs or paid service.

| Actual run | Trigger / commit | Conclusion |
| --- | --- | --- |
| [51442102563](https://github.com/chauhan0707/NoticePatch/actions/runs/51442102563) | push / `d2ad762` | Success; all steps |
| [51442192140](https://github.com/chauhan0707/NoticePatch/actions/runs/51442192140) | isolated negative push / `3807543` | Failure; test, benchmark and independent assertions each exit 1 |
| [51442438903](https://github.com/chauhan0707/NoticePatch/actions/runs/51442438903) | PR / `d2ad762` | Success; all steps |
| [51443393050](https://github.com/chauhan0707/NoticePatch/actions/runs/51443393050) | protected negative PR / `3807543` | Failure; required check blocked merge |

The [historical report](../benchmarks/results.json) stores the 53 exact primary IDs and expected/baseline observations independently audited during Task 05. The current benchmark evaluates each row using the live engine and comparator, demands the original IDs and per-row expected and comparator parity, and reports failing assertion IDs and values on stderr with exit code 1. The original oracle and comparator are unchanged. The existing separate Node assertions include four additional quality expectations and 12 RCF holdout rows plus structural/replay checks. The latest-write comparator isolates the added value of causal replay, dependency recalculation and precondition checks on these fixed fixtures. It shares input normalization, candidate operators and some validation with the engine. A tie on direct Selection Post sets is expected; scores do not establish performance against other software or new notice histories.

To reproduce the archived-source gate from a clean committed tree, run `python scripts/verify-release.py`. It uses Git archive and Python's standard-library temporary directory/ZIP extraction. It verifies the file inventory against HEAD, ensures no .git metadata, executes `npm test` and `npm run benchmark`, and checks null commit/dirty fields. Both positive Linux runs passed 149/149 and 53/53 vs 38/53 inside a fresh 54-file snapshot. This specifically covers the real Task 08 downloaded-archive failure caused by absent Git metadata. The released v0.1.0 tag stays fixed.

The deliberate negative control at [commit 3807543](https://github.com/chauhan0707/NoticePatch/commit/3807543e911418699aa964f4dfca63f995751a7a) removed the single before-value comparison from replay. All frozen expectations stayed intact. X04 correctly expects blocked deadline and dependent rule, with candidate result unresolved. The mutation incorrectly reported both resolved to 2026-06-20 and a gained result. Actual negative test output was 148/149 and the benchmark 52/53 (baseline 38/53), with exit 1. The remote benchmark and independent steps ran despite the earlier test failure. The correct branch and PR retain the precondition.

[PR #1](https://github.com/chauhan0707/NoticePatch/pull/1) preserves the automation and documentation commits. The official [@codex review request](https://github.com/chauhan0707/NoticePatch/pull/1#issuecomment-8009539428) was posted. The connected Codex diagnostics action reported the GitHub connection changed or unavailable, and after more than five minutes GitHub showed zero reactions, reviews and inline findings. The structured independent review checked frozen files and engine invariants against AGENTS, action pins against official tags, actual permissions, isolated branch ancestry, step conclusions, exact X04 diagnostics and archive output. Native review is credited only if an actual response appears.

GitHub's authenticated branch-protection response verified main requires a PR and the real **NoticePatch correctness and release** status from the GitHub Actions app, strictly up to date, with enforcement for administrators, zero required approving reviews, no force pushes or deletion. The isolated [negative PR #2](https://github.com/chauhan0707/NoticePatch/pull/2) reported mergeable with no conflict but mergeable_state blocked after the [required check failed](https://github.com/chauhan0707/NoticePatch/actions/runs/51443393050); it was closed unmerged. The [workflow history](https://github.com/chauhan0707/NoticePatch/actions/workflows/verify.yml) exposes main execution and future runs. This protects against the verified regressions in the covered scope. Changes to the verification logic or both historical oracle representations still require careful review; no finite suite proves all behaviors.
