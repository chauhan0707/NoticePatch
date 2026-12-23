# Codex-assisted notice preparation

NoticePatch includes a repository-scoped Codex skill, `noticepatch-normalize`, for turning official recruitment notices and amendments into proposed version 1 case JSON. Codex assists with source review, clause mapping, structured preparation and running the same validator and evaluator used by the browser. A reviewer must verify the actual source clauses before accepting any proposal.

## Use the skill

1. Open this repository as the Codex working directory. The skill lives in `.agents/skills/noticepatch-normalize/` and is included in the checkout. Codex supports this repository skill discovery location. In a different checkout of NoticePatch, copy the whole skill folder to the same relative directory if needed.
2. In Codex, select or mention `$noticepatch-normalize`. Ask it to prepare a proposed case from the official original and amendment URLs or downloaded notices. Supply documents and public source details only. If skill selection is unavailable, explicitly ask Codex to read and follow `.agents/skills/noticepatch-normalize/SKILL.md` and its linked reference.
3. Review issuer, notice number, chronology, URLs, original and changed values, clauses, retained conditions, unsupported requirements and fictional boundary test results. The skill generates a JSON proposal and review notes. Schema validity establishes structure and supported semantics. Source claims still require independent verification.
4. Serve NoticePatch locally over HTTP or open a hosted instance, choose **Import JSON**, select the proposed UTF-8 JSON, and inspect the preview. Activate after source review. Enter hypothetical or self-reported candidate facts in the browser. Candidate values remain in memory and are excluded from case files.

The installed CLI also supports explicit invocation. From the repository root, use the same existing ChatGPT login and a private output location authorized for writing. The following PowerShell example shows the invocation shape (replace the source paths and output directory).

```powershell
codex exec --sandbox workspace-write --add-dir 'C:\path\private-output' 'Use $noticepatch-normalize to prepare proposed JSON and review notes from these official notice files: C:\path\original.pdf and C:\path\amendment.pdf. Save the proposal to C:\path\private-output.'
```

Repository discovery was observed with installed Codex CLI 0.180.0-alpha.5 using the local `codex debug prompt-input` command. The native CLI then completed a separate explicit invocation. If the CLI cannot initialize in a restricted environment, use the explicit skill path in an authorized Codex session.

Example prompt for Codex:

> Use $noticepatch-normalize to prepare a proposed NoticePatch case from these official original and amended recruitment notices. Save the proposed JSON and a clause-level review checklist. Use fictional facts for validation, preserve ambiguities, and report any unsupported rules.

The browser bundles reviewed historical examples and a labeled synthetic conflict example. Created and imported cases display user-declared, unverified source claims, including Codex-assisted proposals. The browser runs deterministic local evaluation. Codex-assisted preparation takes place in Codex outside the browser application.

The v1 contract and existing verification commands are in [architecture.md](architecture.md). The skill uses public source evidence and supported v1 rule expressions only. Numeric qualification thresholds, complete age eligibility, arbitrary extraction, and overall employment determinations are outside this workflow.

Reference: [Codex skill structure, discovery and invocation](https://developers.openai.com/codex/skills/).

## Reviewed non-SSC demonstration

Select **RCF Management Trainee 2026** in Explore a case. The retrieved Advertisement 16022026 uses 1 February 2026 as both education and age reference dates. Its 24 August 2026 corrigendum moved the qualification cutoff to 1 August and extended the online application closing time to 10 September 17:00. The age reference remains fixed. The retrieved advertisement prints an opening of 8 August 08:00 and a closing of 24 August 17:00; the official recruitment listing and another official PDF corroborate this schedule. No earlier conflicting schedule or intervening amendment was established in the inspected sources. Complete historical version coverage remains unverified. Source sections and scope appear in the case. Times use IST and inclusive exact endpoints.

The case is downloadable from [rcf-mt-2026.json](../cases/rcf-mt-2026.json) for import. The initial fictional profile shows both timing criteria gained. The other profiles show original-boundary and late-boundary outcomes. Actual qualification, submission completion, age calculation, and wider eligibility require additional evidence or unsupported v1 rules. The scheduled extension is modeled as continuous because the amendment extends the closing date and retains other terms. Actual portal continuity and posting time were not established. The inclusive interpretation and IST normalization are v1 conventions applied to the notice wording and Indian recruitment context.

Official sources: [original PDF, pp. 48, 68–69](https://rcfltd.com/files/MT%202026(1).pdf#page=48) and [official recruitment page, 24 August 2026 corrigendum, points 1–2 and concluding paragraphs](https://rcfltd.com/hrrecruitment/recruitment-1). The original PDF was downloaded and relevant pages inspected. The corrigendum was retrieved as an excerpt of a dynamic official HTML page. This is a historical snapshot of this pair of documents through 24 August 2026. A [second official PDF](https://www.rcfltd.com/files/DETAILED%20ADVT%20-MT%202026.pdf#page=68) corroborates the printed before schedule.

Twelve source-derived rule and candidate expectations were frozen before two separate evaluations using the source excerpts, one native CLI invocation and one explicit-path forward test. Both first proposals passed all 12 on the existing engine. The recorded inputs and commands show no reading of the expected answers before generation, although the shared evidence directory was accessible and the forward test listed the expectation filenames. Strict evaluation blindness cannot be established. Engineering review clarified provenance, submission wording, extension assumptions and retained-term evidence before bundling. The same 12 assertions passed after review. The expectations are available at [tests/fixtures/rcf-2026-expectations.json](../tests/fixtures/rcf-2026-expectations.json) and run with `npm test`. This is a single-case workflow evaluation. Three additional self-designed synthetic controls exercised missing identity, unsupported conditions and embedded instructions; their limited observations do not establish general extraction accuracy or injection resistance.
