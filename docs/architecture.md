# NoticePatch | Architecture and behavior contract (v1)

**Decision, 22 December 2026.** Use static HTML/CSS and JavaScript ES modules. Node's built-in test runner imports the same core as the browser. No dependency build pipeline, service, database, framework or runtime LLM. The stack fits the observed Node 24 environment, costs ₹0 locally and supports a static GitHub Pages demo. `AGENTS.md` records the boundaries.

## Files and flow

| Boundary | Responsibility |
| --- | --- |
| `index.html`, `styles.css`, `src/ui/` | Case picker, import review, candidate fields, before/after views, source and diagnostic expansion |
| `cases/manifest.json`, `cases/*.json` | Reviewed real cases and separate labeled synthetic cases |
| `src/core/validate.js` | Parse, validate and canonicalize the versioned case and candidate facts |
| `src/core/replay.js` | Immutable direct rule snapshots, version preconditions and amendment-order diagnostics |
| `src/core/resolve.js` | Evaluate typed rule values and dependency graph for each snapshot |
| `src/core/evaluate.js` | Evaluate candidate criteria and derive impact; attach reasons and source lineage |
| `src/core/index.js` | Public pure entry points used by UI, tests and baseline runner |
| `tests/`, `scripts/benchmark.js` | Node built-in tests, source-reviewed oracle and comparator |

Data flows from a bundled or imported JSON case through validation, direct amendment replay, independent original/amended dependency resolution, and evaluation of the same candidate facts in both snapshots. The browser renders returned data. The original is never mutated. A caller can reproduce a report using the same case and facts without networking, wall-clock time or random state.

Implemented pure entry points in src/core/index.js are `parseCase(jsonText) -> {case, errors}`, `evaluateCase(case, facts) -> report`, and `validateFacts(case, facts) -> {facts, errors}`. A structurally invalid case cannot produce a normal report. Candidate field errors carry stable codes and paths; affected fields resolve as unknown, while valid fields remain usable. A malformed candidate container is treated as an empty profile with a diagnostic. Validated cases with semantic conflicts can produce partial reports. Include `caseId`, `schemaVersion`, scope, rule history, original and final direct/derived values, check results, evidence IDs and diagnostics in the report. Sort output by stable IDs, except display order explicitly supplied by the UI/data. No hidden mutable caches.

## Structured case schema

The following is the normative v1 field contract. Required fields are listed; `?` denotes optional fields. Objects are strict; arrays of entities use unique case-sensitive IDs matching `[A-Za-z][A-Za-z0-9._-]{0,63}`. Reference IDs must exist within the case. Use nonempty, bounded strings. Dates use the format below. `schemaVersion` is numeric `1`; unsupported versions produce an import error.

| Type | Fields and constraints |
| --- | --- |
| Case | `schemaVersion`, `id`, `title`, `scope` (plain-language historical coverage statement), `asOf` (date), `timeZone` (`Asia/Kolkata` in v1), `documents[]`, `evidence[]`, `original`, `amendments[]`, `factDefinitions[]`, `checks[]` |
| Document | `id`, `title`, `publishedOn`, `origin` (`official` or `synthetic`), `url?`, `description?`. Official requires an HTTPS URL; synthetic may omit it. The origin field describes the supplied claim, not authenticated authority. |
| Evidence | `id`, `documentId`, `locator` (page/section/row), `statement` (short paraphrase), `representation` (`manual-normalization` or `synthetic`). Synthetic representation requires a synthetic document. Official facts originate in the document; their structured representation is manually normalized. |
| Original | `documentId`, `rules[]`. A rule can cite a later corrigendum's explicit old value when the original detail is unavailable. The evidence must state that provenance. |
| Rule | `id`, `label`, `kind` (`date`, `instant`, `windows`, `codeSet`), `value` (tagged value below), `evidenceIds[]` (nonempty), `domain?` (required nonempty unique code list for `codeSet`). Stable type/domain/label across amendments. |
| Amendment | `id`, `documentId`, `after[]` (explicit predecessor amendment IDs), `changes[]`, `summary`. Issued date comes from its document. Every changed rule target is unique within one amendment. |
| Change | `ruleId`, `expectedVersion`, `before` (tagged value), `after` (tagged value), `evidenceIds[]` (nonempty and includes its amendment document). Replacement of an existing direct rule value, with preconditions. IDs are scoped by case, not global. |
| Fact definition | `id`, `label`, `kind` (`date`, `instant`, `code`, `statusHistory`), `options?` (required list of unique codes for `code`). `description?` explains meaning and limits. |
| Candidate facts | Object keyed by declared fact IDs; typed date/instant/code strings, status history arrays, or `null`/absent (unknown). No identity information. Candidate facts are self-reported or hypothetical, not verified documents. |
| Check | `id`, `label`, `ruleId`, `factId`, `operator`, `appliesWhen?` (array of `{factId, equals}` conditions on declared code facts), `evidenceIds[]` (nonempty). The operator must fit both types. Checks define modeled criteria, not entire eligibility. |

All referenced evidence IDs, rule IDs, amendment IDs and fact IDs are validated. The original and amendments must use source dates no later than `asOf`; an explicit predecessor may have the same or an earlier publication date. A case's origin can be mixed when synthetic amendments are deliberately added, but every such item is visibly labeled. Case metadata imported from disk never confers the bundled reviewed status.

### Tagged rule values

Each value contains one `type` and only the specified fields. The enclosing `kind` fixes its result type.

| `kind` | `value` | Result |
| --- | --- | --- |
| `date` | `{type:"literal", value:"2026-08-01"}` | Fixed calendar date |
| `instant` | `{type:"literal", value:"2026-06-26T23:00:00+05:30"}` | Exact local time |
| `date` | `{type:"ref", ruleId:"closing-date"}` | Resolved date of another `date` rule |
| `date` | `{type:"latestWindowEndDate", ruleId:"application-windows"}` | Calendar date of latest exact end in a `windows` rule |
| `date` | `{type:"addCalendarYears", ruleId:"closing-date", years:1}` | Date plus an integer number of calendar years (−100 through 100) |
| `windows` | `{type:"windows", intervals:[{start:{precision:"date",value:"2026-05-21"},end:"2026-06-22T23:00:00+05:30"}]}` | Nonempty ordered set of disjoint windows. Start can instead have `precision:"instant"` and a full instant. |
| `codeSet` | `{type:"codes", members:["BL","OL"]}` | Complete suitability list for this rule's declared group/domain. `[]` is an explicitly negative list; members must be unique and in `domain`. |
| Any | `{type:"unknown", reason:"..."}` | No supported value; cite the scope/source and reason. Never coerce unknown to false or an empty set. |

Only the above types and expressions are supported. The contract intentionally omits arbitrary formulas, scripts, new/delete-rule operations and global text substitutions. All rule IDs (including unknown placeholders if needed) are declared in the original. A case with an unsupported operation is rejected with a diagnostic and a path for manual review.

### Dates and candidate facts

- Strict Gregorian `YYYY-MM-DD`, years 0001–9999. Exact times use `YYYY-MM-DDTHH:mm:ss+05:30` (India standard offset); reject invalid calendar/time components or unsupported offsets. No permissive `Date` parsing or ambient browser timezone. Reference dates use the local calendar day; compare date strings after strict validation and instants by normalized time. Invalid arithmetic or non-leap target for 29 February is unresolved, with an explanation.
- Date-only opening means the exact start time on that day is unspecified. An attempt on that day before the known end is unknown; later days inside the interval can be met. Instant endpoints are inclusive, using the notice's precision as written. No rounding, invented midnight, or connecting gaps between windows. Reject impossible/reversed, overlapping or potentially overlapping declared intervals. Explain the inclusive-boundary and timezone normalization choices in source/fixture notes.
- A `statusHistory` is a list of inclusive non-overlapping `{from, through, status}` date intervals. `status` is `met` or `unmet`; `through` is a supplied date, not presumed continuous forever. Missing coverage is unknown. This can describe category or non-creamy-layer status without equating the certificate issue date with status. A status timeline is a hypothetical or self-reported assertion only.
- Code facts accept only values in the corresponding options. A `codeSet` rule can evaluate only codes in its declared group/domain. A known domain member absent from the sourced complete list is unmet for that criterion. Other codes are unsupported/unresolved, even if they are valid in another group. Scope-specific checks select the relevant post and group.

### Candidate-check operators and impact

| Operator | Rule kind / fact kind | Meaning |
| --- | --- | --- |
| `dateOnOrBefore` | date / date | Fact date is at or before cutoff |
| `instantOnOrBefore` | instant / instant | Fact instant is at or before cutoff |
| `instantInWindows` | windows / instant | Fact falls inside any declared interval, respecting unknown starts |
| `statusAt` | date / statusHistory | Explicit status covering reference date |
| `codeInSet` | codeSet / code | Fact code appears in the complete declared list and supported domain |

For applicability, any known mismatch yields `notApplicable`; all conditions matching allows evaluation; otherwise the check is `unknown`. When applicable, a blocked rule is `conflict` if it or a dependency is conflicted and `unknown` if unresolved for other reasons. A missing/invalid required fact is unknown with a field diagnostic. All other outcomes are `met` or `unmet`. A false condition takes effect only on explicitly supplied facts. A status check uses the relevant interval even when other intervals are unknown. If the case has scoped checks and none match the selected scope, emit a generic unknown scope-coverage result separately from its not-applicable checks. This handles unmodeled post/group combinations and missing scope facts for any case.

Compare the same facts on both snapshots. `unmet -> met` is **gained**; `met -> unmet` is **lost**; `met -> met` and `unmet -> unmet` are **unchanged**. Any applicable unknown/conflict is **unresolved**. A check outside scope on both snapshots is not applicable. Report rule-level value changes separately from criterion impact. There is no aggregate eligibility flag or eligibility score. Show the case's modeled and missing coverage.

Each check reports its decision basis for both snapshots. Window and status comparisons retain the matched interval when available. Missing scope values, absent facts, unsupported codes, gaps in a history and unknown opening hours remain distinct. The UI formats these results alongside the resolved rule and the answer. Report metadata does not change the v1 input format or the outcome categories.

## Amendment replay and resolution

1. Validate the amendment DAG from explicit `after` IDs. Reject unknown predecessors, duplicate IDs and cycles. Publication dates constrain causal claims but cannot decide authority or simultaneous amendments. Use a stable topological order, breaking independent ties by publication date and ID for display only. An empty `after` means the amendment has no declared predecessor. Distinct rule writes in incomparable amendments commute.
2. Direct version token for an original rule is `original:<ruleId>`; an accepted replacement produces `<amendmentId>:<ruleId>`. Tokens identify rule definitions, not computed values. The version map is built from original and declared changes. `expectedVersion` must match the active rule version and `before` must equal the current canonical direct value, including its expression. A non-original expected version must be from a causal predecessor. Apply only replacements of the same kind and code domain. Store explicit before/after, actor document, evidence and outcome in audit history.
3. For every pair of incomparable amendments changing the same rule, mark the target conflicted before accepting any of those writes. Even equal overlapping replacements have ambiguous version authority in v1. Preserve all competing claims. If ordered preconditions are stale, inconsistent or point to an unavailable version, flag `STALE_VERSION`, `BEFORE_MISMATCH` or `INCOMPARABLE_BASE` on the target. An affected target remains blocked through subsequent updates in v1. The last confirmed value may be shown labeled as historical, never used as the final value. Other independent targets in the amendment can proceed; diagnose every operation. No automatic winner or recovery from a disputed target. A human can review and correct the source-linked case and reimport it; unresolved evidence stays unresolved.
4. Resolve both original and amended snapshots independently. Evaluate only typed references. Build a dependency graph and use cycle detection plus memoized resolution; missing referenced IDs or incompatible referenced kinds are structural errors at validation. A cycle in valid definitions is `DEPENDENCY_CYCLE` and every member/dependent is unknown, while unrelated rules remain available. A conflicted upstream dependency propagates conflict. An explicit unknown upstream or invalid date arithmetic propagates unknown with trace. If multiple reasons apply, conflict takes precedence over unknown and all reasons are visible.
5. Compare direct and resolved values. Canonical equality compares tag-specific fields, code sets sorted/unique, and chronological non-overlapping window lists without depending on object-key/input order. Preserve original source evidence, replacement evidence, and references recursively through dependency paths. In particular, a dependent rule can have the same definition version and a different resolved value. Its report exposes both evaluated values with the changed upstream rule and evidence. Evaluate check applicability and candidate criterion results only after this resolution step.

## Validation and import workflow

Use a bounded import (`<= 1 MiB` UTF-8, at most 128 rules, 64 amendments, 256 changes, 256 evidence references and 128 checks, with finite arrays/string sizes); impose a nesting-depth limit of 32 before recursive processing. Validate JSON syntax, unique JSON object member names, strict shape/enums/types, date ranges, IDs, reference integrity, duplicate targets, source evidence, version syntax, DAG, bounds and dangerous keys (`__proto__`, `prototype`, `constructor`). The duplicate-key preflight must reject ambiguous last-key-wins parsing. Use safe own-property lookup and null-prototype maps or Maps where appropriate. For structural errors return path/code/message and leave last valid UI state intact. Semantic problems (stale, incomparable, rule dependency cycles, unsupported facts) are reported on affected rules/checks. Reject source URLs with credentials, unsafe schemes or invalid syntax. Do not render imported markup, fetch network data, or execute script from case data.

Guided path for source preparation and import:

1. Download or inspect official original and amendments outside the application. Identify document, page/section/row, stable rule ID, exact value precision and source references. Use the downloadable supported JSON template/sample from the app or the repository case example.
2. Add original values and applicable checks; declare dependencies deliberately (closing-date reference versus fixed date). Verify old and new values, version and amendment predecessors against the official source, and keep synthetic records labeled.
3. Choose a local JSON file. Show validation errors or a review summary with source list, direct changes, version preconditions, covered rules and conflict/unknown warnings. Require an explicit `Use this case` action on a valid candidate case. It is labeled **Imported · sources declared by importer**. The evaluator does not authenticate or download source claims.
4. Load the reviewed case using the same core as bundled data, use the guided case download to retain a structured case, and use a fresh or sample candidate profile. New valid structured cases require no engine modifications. Invalid import must not replace an already loaded case. Broader extraction is a future optional preparation tool.

## Bundled scope and judge workflow

- CGL original + 23 June reopening, scope limited to application/fee/correction windows, closing-date-based status and OBC non-creamy-layer cutoffs, fixed age/education dates, and derived §5.6 ESM timing reference. A full age/post/relaxation eligibility calculator is excluded. The ESM derived cutoff is a date expression, not a complete ESM assessment.
- Selection Post Phase XIV Eastern Region corrigendum for all twelve affected post codes, with one set per affected category group. The old values are stated by the corrigendum; the historical portal's detailed records remain unverified. Missing groups and codes outside the supported domain stay unknown. Do not model vacancy entitlement or general post eligibility. Use only covered suitability values.
- SSC Constable Driver 2025 original and correction notice, covering eight held-out timing expectations and an unknown opening hour. RCF Management Trainee 2026 original and August corrigendum, with qualification and application timing, fixed age reference, and explicitly disclosed continuity/history limits. See the [review](review.md) and [RCF source guide](notice-normalization.md).
- One visibly synthetic contradictory/stale amendment case and a synthetic template for imports. Real case inputs stay separate from synthetic amendments. See the independently checkable oracles in `docs/acceptance.md`.

Start with CGL and blank facts. A single action loads a fictional June 24 submission. The original and amended deadlines, reopening boundary, linked and fixed dates are visible together. Selection Post demonstrates a suitability gain and loss by changing BL to BA for ER11526 in OH. Results link to clause evidence and the rule history. Each in-memory case entry owns separate drafts for personal answers and each example. Imported IDs cannot select another entry’s drafts. Clearing a notice drops all of its drafts. Reloading drops every entry. The local browser harness measures automated interactions. A timed human walkthrough remains pending.

### Applicant guidance and privacy

The browser calls `guidance(case, report, facts, unknown)` in [guidance.js](../src/ui/guidance.js) after evaluation. It formats the evaluator’s decision basis, matched period or window, diagnostic claims, applicability and statuses. It labels a gap only after an outside-window decision with exact surrounding endpoints. The three milestones require a retained original interval and one additional interval with an exact start. Other schedules use the full comparison. No wall clock or live-availability conclusion is involved.

[Assistance](../src/ui/assistance.js) displays the first answered or source-blocked condition, then prioritizes input errors, losses, source limitations, unmet and missing conditions. Duplicate scope prompts share one action. These counts describe displayed outcomes and work remaining, separate from the rule counts. Rows retain the report and lazily build source evidence when opened. No submitted text becomes markup.

The optional unknown marker is a per-entry, per-profile set. It changes the order of prompts only. Editing removes the marker. The core still sees an absent value. Replacing the active profile rebuilds the help content on demand. Users can cancel a clear, restore a fictional preset alone or clear all answer drafts for a notice. All state is in page memory.

## Local setup and verified delivery

The implemented `package.json` has `type: module`, `test` as `node --test`, `benchmark` as `node scripts/benchmark.js`, private package and no dependencies. Serve locally via `python -m http.server 8000 --bind 127.0.0.1`. Relative module/data links must work under `/NoticePatch/`; no client routing or deployment secrets. Keep assets local. Ship has verified the [public Pages application](https://chauhan0707.github.io/NoticePatch/) and [runnable source release](https://github.com/chauhan0707/NoticePatch/releases/tag/v0.1.0). Automate remains pending. The planned push/PR workflow will run Node tests and the benchmark with minimal read-only contents permission.

### Guided case creation

A bounded browser form can construct a new v1 case from two user-described sources and the supported date or suitability patterns. It passes generated JSON through the existing parser and validator, evaluates the same core for review, and uses the existing activation pathway. Consult [the guided case workflow](guided-case-builder.md) for controls, supported shapes, independent expected outcomes and verification. The schema and engine contracts above remain applicable.

## Reproduce the architecture

~~~text
Official documents → manual/Codex-assisted preparation → source review
    → v1 case JSON → parseCase/validateCase
    → replay original and amended direct definitions
    → resolve each snapshot's dependencies
    → evaluate the same candidate facts
    → criterion impacts, rule history, evidence and diagnostics
~~~

The core shares deterministic behavior between the Node suite and browser. The browser's structured importer and guided builder use these same entry points. The source URLs and locators are declared data; the browser does not retrieve or authenticate notices. Candidate facts stay in memory, and the app stores no applicant files. The only network activity required is static asset delivery; source navigation is optional. Codex preparation and development assistance occur outside runtime.

For actual commands and review evidence, use the [engineering evidence record](engineering-evidence.md), [skill guide](notice-normalization.md) and [guided builder](guided-case-builder.md). The [downloadable JSON](../cases/import-example.json) is a complete fictional structured example.
