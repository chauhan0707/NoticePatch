# NoticePatch v1 mapping and verification

The maintained contract is `docs/architecture.md` (Structured case schema, Tagged rule values, Dates and candidate facts, Candidate-check operators and impact, Amendment replay). Inspect `cases/import-example.json` for a minimal valid case, `cases/ssc-driver-2025.json` for windows and retained terms, and `cases/ssc-selection-xiv.json` for scoped code sets. The implementation in `src/core/validate.js` is the validator.

Use schemaVersion 1 and Asia/Kolkata only for sources compatible with that timezone. Document origins and evidence representations are existing enums. AI-assisted evidence may use manual-normalization as the structured-representation label; the proposal's review status is established outside JSON, and imported source claims are unverified. Document exact provenance limitations in descriptions/scope and review notes.

- Calendar cutoff: date/literal and dateOnOrBefore with a date fact.
- Exact cutoff: instant/literal and instantOnOrBefore, using the stated local time and +05:30 only when justified.
- Application or correction interval: windows/intervals and instantInWindows. Preserve gaps, inclusive stated endpoints, and date-only start precision if no opening hour is given. For an extension, distinguish an inferred continuous scheduled window from confirmed portal availability. Disclose missing intervening notices or opening/reopening times and do not fill unsupported gaps. Never invent a midnight or closing time.
- Unchanged fixed reference dates can be represented as rules without checks. Do not fabricate a candidate age calculation, threshold, degree equivalence or unsupported condition.
- Explicit dependent date: ref, latestWindowEndDate or addCalendarYears only where source wording supports the expression. A statusAt fact requires supplied status history, not just a certificate issue date.
- Complete suitability list: codeSet/codes with an explicit domain and codeInSet. Limit applicable checks to the actual post/category with code fact conditions. Unknown coverage stays unknown.
- Amendment replacements target original rule IDs and use original:<ruleId> as initial expectedVersion. For later changes use the predecessor version only with explicit causal support. Preserve incomparable claims and check semantic diagnostics; do not invent causal order.
- Unsupported operations or unclear values: stop and clarify, or declare an unknown rule if supported and useful. Keep omissions visible in scope. Never add invented schema fields.

## Run the same validator as the browser

From repository root in Node 24, replace the file and facts with the proposal path and fictional facts. The example case path is a positional argument; quote paths as needed.

```sh
node --input-type=module -e "import {readFileSync} from 'node:fs'; import {parseCase,evaluateCase} from './src/core/index.js'; const r=parseCase(readFileSync(process.argv[1],'utf8')); if(!r.case){console.error(r.errors);process.exit(1)} console.log(JSON.stringify(evaluateCase(r.case,{}),null,2))" cases/import-example.json
npm test
npm run benchmark
```

Inspect rule snapshots, diagnostics, evidence lineage and check statuses. A structural pass can coexist with unknown/conflict results. For each modeled criterion, evaluate fictional facts at relevant original/amended boundaries, outside bounds and with missing facts. Verify the source interpretation separately. Preserve the original proposal and correction notes when the caller requests evaluation.

Do not place an unreviewed proposal in cases/manifest.json or label it as a reviewed case. The user can activate it via Import JSON after seeing source claims and scope. Bundle eligibility requires independent human or engineering source review, a justified scope, passing shared validation and candidate comparisons.
