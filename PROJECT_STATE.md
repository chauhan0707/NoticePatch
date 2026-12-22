# NoticePatch | Project state

22 December 2026, India Standard Time. Understand and Plan complete. Next stage is Build.

## Current status

- Individual competition entry, internal submission target 28 December 2026 and final deadline 29 December 2026. Initial development estimate 42 hours and additional spending ₹0, developer-reported. The remaining-hours allocation below is an estimate, not measured time consumed.
- Persistent local Git repository on `main` initialized on 22 December. Initial discovery commit `33da7c9d33ece5918a77d03113ff9756728540b5` preserves the original discovery byte content. No remote, publication, production implementation, application tests, benchmark runs or deployment yet.
- Official-source research supports both historical SSC cases. `docs/discovery.md` is preserved. `docs/architecture.md` defines v1 data contracts and pure deterministic engine behavior, and `docs/acceptance.md` specifies independently checked expected cases and release gates before implementation.
- Browser-first JavaScript ES modules, HTML/CSS, Node built-in testing, GitHub Pages and GitHub Actions are accepted project architecture. Manually verified structured data and validated import define MVP input, with wider document extraction deferred.
- Original Task 01 artifacts and its completed user-facing transcript, tool activity and recorded turn usage have been preserved in a private directory outside Git. Task 01 and Task 02 were completed in the same Codex thread as distinct turns; task-specific originals and telemetry are kept private.

## Environment and outstanding risks

Windows with PowerShell, Git 2.47.1, Python 3.13.17, Node v24.11.1 and npm available. Git was initialized and committed using the existing user identity. GitHub CLI is unavailable on PATH; GitHub access/Pages account and public deployment are untested. Local static delivery and Node verification need no paid dependency. The workspace's shell network is restricted.

The developer reports a separate-account Python experiment on 21 December, with 10 passing tests, 58/58 assertions over 17 scenarios and a naive baseline of 49/58. The preliminary work is unverified, was not imported, and establishes no PDF-extraction reliability. Independently assemble all source data and tests in this repository. [The organizer's public page](https://www.geeksforgeeks.org/build-with-codex) does not establish whether the previous experiment or cross-account evidence is eligible. Check the actual invitation/rules, disclose provenance and confirm the required Evidence Pack file format/limit before submission.

Historical full Selection Post portal records were unavailable; the corrigendum explicitly states old and corrected values. All data is scoped to the named historical original and amendment. Any additional post cancellations, later amendments, wider legal qualifications or whole-candidate determination remain outside v1. The CGL ESM deadline is a derived date interpretation, separate from status/evidence entitlement. Confirm fixture transcription, date precision and code domains during Build.

## Execution budget and evidence

Plan for 34 hours of remaining work plus a 2-hour contingency, against the initially reported ~42 hours. This is a conservative planning allocation, not a claim that six hours were spent. The judging rubric is developer-reported (Lifecycle 30, Capability 25, model/effort 20, engineering 15, problem/originality 10); no scores estimated.

| Stage / time | Deliverable and completion gate | Judging criteria and tangible evidence | Codex use / suggested effort |
| --- | --- | --- | --- |
| Build — 16 h | 3 h schema/validation, 5 h deterministic replay/resolution/evaluation, 3 h curated fixtures and golden smoke checks, 5 h browser UI/import. Two real and one synthetic case working locally. | Engineering, problem depth, lifecycle. Incremental commits, schemas, fixture/source reviews, screenshots. | Repository instructions, terminal/edit/test, High for correctness core; Medium for focused UI and fixture entry. |
| Test — 6 h | Golden unit/integration/adversarial tests, baseline command, initial read-only GitHub Actions verification workflow and browser smoke. All oracle gates passing or explicitly fix/retest. | Engineering, lifecycle, model discipline. Test and benchmark output with actual commit, failures/fixes. | Node runner, terminal, browser if useful; High for difficult regression diagnosis, Medium for routine runs. |
| Review — 3 h | Independent review pass against contract, source and privacy check, fix confirmed issues. | Engineering, lifecycle, capability fit. Review findings, fixes and re-run. | Codex review capability when available, manual diff inspection; High for review. |
| Document — 3 h | README, demo walkthrough, supported schema/import guide, limitations, evidence-pack compilation. | Lifecycle, model discipline, problem originality. Reviewed docs and private pack. | Medium for documentation and evidence organization, potentially Low for short formatting summaries if available. |
| Ship — 4 h | Public GitHub repo and GitHub Pages deployment when authorized, recorded clean checkout and exact live URL. Offline release fallback. | Working result, lifecycle, capability use. Commit/release/URL, actual smoke evidence. | Git and deployment tools with approval as needed; Medium. |
| Automate — 2 h | Complete and verify GitHub Actions push/PR checks, run status and logs; reproducible baseline/verification. Consider evidence-pack size check only if helpful. | Lifecycle, capability fit. Workflow and successful run (or honest blocker). | Terminal, workflow authoring, review; Medium. |
| Reserve — 2 h | Critical bug, hosting failure, pack size, submission check. | Finish required deliverables. | Match effort to actual problem. |

Target daily checkpoints around 22–23 December core, 24–25 December UI/tests, 26 December review/document, 27 December ship/automation and 28 December submission buffer. Actual availability and progress determine compression. If time tight, cut cosmetic features, optional exports and broad cases. Keep two verified cases, supported imports, source traces, conflicts, tests and the runnable demo. Record actual model/effort from logs per task, with rationale, without assuming suggested settings were used. Skills are useful only when their real task fit improves delivery (for example browser use for smoke checking or document tooling for a required PDF Evidence Pack).

## Next task — Task 03 Build, core before UI

1. Open Codex on this local repo root; consult `AGENTS.md`, architecture and acceptance oracles. Confirm clean Git status and the initial Plan commit.
2. Create `package.json` (ES modules, no dependencies), core modules and Node tests. Implement strict bounded parsing/validation first, then stable version-aware replay, graph resolution and criterion comparison. Build a minimal synthetic fixture and verify malformed, stale, conflict and dependency cases against X oracles. Pure engine should evaluate unfamiliar valid cases without edits.
3. Independently normalize original and amended CGL and Selection Post data against the official clauses and transcribe C/S expected outcomes. Verify both direct and derived results, then commit. Do not import the other account's prototype.
4. Implement browser interactions and guided file import using the same core. Stop scope expansion until the real-case demo and verification contracts work. Reserve full test/benchmark, review, docs, deployment and CI verification for the scheduled stages.

## Lifecycle

| Stage | State |
| --- | --- |
| Understand | Complete |
| Plan | Complete |
| Build | Next |
| Test | Pending |
| Review | Pending |
| Document | Pending |
| Ship | Pending |
| Automate | Pending |
