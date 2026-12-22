# NoticePatch repository instructions

## Mission and boundaries

NoticePatch evaluates amendments to structured recruitment notices and explains affected candidate criteria. Read `docs/discovery.md`, `docs/architecture.md`, `docs/acceptance.md` and `PROJECT_STATE.md` before changing scope or contracts.

- Browser-first HTML, CSS and standard JavaScript ES modules. Use the same pure core modules in the browser and Node tests. No runtime LLM, network dependency, paid service, server, framework or package dependency unless the developer approves a concrete need.
- Follow the versioned structured-case contract. Support new cases through data, including validated import. Keep SSC identifiers, dates, source URLs and candidate presets in fixtures. Keep case-specific behavior outside the engine.
- Maintain small readable modules, clear names, immutable input data, explicit errors and deterministic ordering. Use plain data and functions. Use safe own-property lookups and never execute imported code.
- Treat source normalization as manual, cite each original rule and amendment, and identify synthetic data prominently. Imported claims are unverified by the application. Never claim reliable arbitrary-PDF extraction or full recruitment coverage.
- Evaluate only modeled criteria. Missing evidence or candidate information produces unknown; conflicts and stale updates remain visible and block affected conclusions. Never infer overall eligibility, reservation entitlement, or suitability beyond the declared criterion.
- Preserve both rule versions and amendment history, dependency traces and source lineage. Never use publication dates or JSON array order to settle incomparable contradictory patches. Reject malformed input without discarding the currently selected valid case.
- Preserve fixed dates, exact published times and discontinuous application windows. Use the declared timezone contract and explicit boundary tests. Never silently infer a time of day when the document provides a calendar date only.
- Candidate inputs stay in memory. Avoid personal identifiers, documents, analytics and persistence. Use text-only DOM insertion for imported text and validated HTTPS source links.
- Keep Codex session logs, telemetry, credentials, private evidence and unrelated conversations outside Git. Only commit public-safe project work. Never fabricate tests, benchmarks, commits, model settings or evidence provenance.

## Code organization

- `src/core/` pure validate, normalize, replay, resolve, evaluate and compare modules.
- `src/ui/` browser rendering and event wiring. No document access or browser state inside core.
- `cases/` curated JSON data and explicitly marked synthetic cases; a manifest supplies bundled choices.
- `tests/` Node built-in unit, integration, regression and adversarial tests; `tests/fixtures/` includes independent expected cases. `scripts/` holds reproducible local verification tasks.

## Verification commands

Once Build creates the ES-module package and Test creates its tests, use Node 24 (also test a supported current LTS if practical), with no dependency install required.

```sh
node --test
npm test
npm run benchmark
python -m http.server 8000 --bind 127.0.0.1
```

The benchmark is a required reproducible test-stage command with the scope in `docs/acceptance.md`. The last command serves the static demo locally from the repository root. Commands other than Git checks are pending implementation at Plan completion. Do not treat a command that discovers zero tests as successful verification.

Before committing, run appropriate checks, inspect `git diff --check`, review changed paths and update project state. Before shipping, run all checks in a GitHub Actions workflow and smoke-test the exact deployed Pages path (including relative URLs) or offline runnable release. Public publication requires the developer's authorization during Ship.
