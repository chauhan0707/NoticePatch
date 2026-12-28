# Guided case creation

NoticePatch retains its reviewed opening examples and structured import. Choose **Use my documents** below the case picker to prepare a new case locally. Start with empty fields or load the visibly fictional example. Enter the original notice and amendment titles, publication dates, source type and URLs where relevant. Provide the original and revised rule, clause locators and short statements from the notices. Add any supported linked or fixed condition and name the candidate facts to compare. Review the resolved before/after values and declared sources. A valid case can be downloaded during review or after activation and reimported through Import JSON.

Changing a populated rule pattern or deadline type asks before discarding its values, clauses, notes and candidate labels. Changing an existing post or category group also prompts before clearing its code lists, supported codes, evidence, notes and candidate label. Cancelling retains the previous selection and its details. Document identities stay in place. Review the title and both documents again when changing the subject. Structural validation cannot check whether a clause actually supports the values you enter.

## Supported patterns

- One application closing date or correction closing date, with inclusive calendar-date comparisons; extensions and shortened deadlines both work. Use this only when the notice gives a cutoff at day precision. One optional condition directly references the same closing date; another optional condition retains an independent literal date. The user must establish these relationships from the notices.
- One post and category group with a complete original and revised suitability code list and a user-defined supported code domain. Comma-separated codes preserve case. A single hyphen in either list means explicitly none listed. Post, group and candidate code are explicit facts; missing facts leave the criterion unresolved.

Each guided case represents one original and one amendment, as of the amendment publication date. The builder has no controls for full windows, exact times, multiple amendments, cross-post edits, calendar-year offsets, status timelines, arbitrary formulas or unknown-rule definitions. Wider supported v1 structures remain available via validated JSON import. Case information is entered manually or transferred from selected PDF clauses, sources declared by the user remain unverified, and fictional sources are visibly marked. The builder does not determine full eligibility.

The form translates fixed local identifiers and user-provided strings into v1 documents, evidence, original rules, amendments, fact definitions and checks. It calls the same bounded JSON parser and validator as imports, evaluates the validated case for review, and activates it through the existing shared analysis UI. Candidate values are entered after activation and never included in the case JSON. Pausing the draft or unsuccessful validation retains the previous case and candidate facts. One most recently activated created case and one imported case can remain in the picker during the session. Download a case to keep it for reuse. No runtime dependency, service, source fetch or persistence was added.

## Independent acceptance case

Expected outcomes were defined before implementation and testing. The following notices and dates are fictional and the test is separate from the frozen 53-row benchmark.

The Northbank archivist notice (1 October 2026) and revision (8 October) provide these conditions.

| Rule | Original | Amended | Candidate fact | Expected impact |
| --- | --- | --- | --- | --- |
| Application deadline | 12 Oct | 19 Oct | Submitted 17 Oct | Unmet → met, newly satisfied |
| Certificate cutoff (same closing date) | 12 Oct | 19 Oct | Obtained 19 Oct | Unmet → met, newly satisfied |
| Education cutoff (fixed) | 15 Oct | 15 Oct | Completed 16 Oct | Unmet → unmet, unchanged |

Education completion on the 15th is met under both versions. Blank facts are unresolved. The linked date carries the original condition clause and both original and amended deadline references. The fixed rule retains its original clause. The browser test builds the case through form controls, downloads its JSON before and after activation, imports the downloaded file, and re-enters identical candidate facts. It checks independently expected statuses, exact rule values and the same shared engine-rendered results.

Separate Northbank technician suitability case, post NT-4 and Vision group, changes A,C to B,C within domain A,B,C. With that post and group selected, A is lost, B gained, C unchanged. Missing code or scope stays unresolved.

## Reproduction

From the repository root with Node 24:

```sh
npm test
npm run benchmark
python -m http.server 8000 --bind 127.0.0.1
```

Run the complete browser harness using an installed Chromium browser and an empty private evidence directory. It exercises file download, reimport, keyboard and control labels, desktop and narrow mobile flows, required/invalid fields, unsafe URLs, hostile markup, source declaration, cancellation, local-only requests and empty app storage.

```powershell
node scripts/browser-check.js 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe' 'C:\path\outside\repo\browser-evidence'
```

The impact report export was deferred. The reusable v1 JSON export contains case identity, rules and source claims without candidate values.

## Prepare a deadline from local notices

In Create a case expand **Prepare a deadline from two local PDFs**. Use current Edge over localhost or HTTPS. Choose two public notices with selectable text. Review possible application deadlines beside each filename and page. Use a quote to load the page and choose its date explicitly. Check the full PDF for exceptions, competing dates and times. Matching looks for English application or registration closing cues near numeric dates across extracted pages. It shows at most twelve excerpts per file in page order. Excerpts can be incomplete or misleading. The matcher skips unrecognized continuations and timed endings. Do not use a calendar date to represent a printed hour. There is no automatic choice or source verification. Edit the filename-based document titles before sharing and supply publication dates and links yourself.

Choose application or correction before selecting evidence. Changing this choice clears both quotes and dates. For corrections, missed matches or incomplete quotes, search the extracted pages by word or printed date. Open a matching page in each document, highlight the entire operative clause, choose **Keep selected text**, then choose the date. Numeric day/month/year with matching dots, slashes or hyphens is supported. Check ambiguous dates manually. Replace the draft only after checking both clauses. Pause draft or Escape keeps the draft in this tab until activation, replacement, discard or reload. Discard draft asks before clearing everything. Clear PDFs cancels both readers and removes selections. Replacing the draft clears files and copies the selected evidence into the form. Changing pages removes the affected selection.

Enter the official document names, publication dates and HTTPS references yourself. Compare the transferred page numbers, clauses and dates against the originals. Correct garbled text or partial selections and describe scope limits. Review retained conditions separately. Confirm the review screen before using the case. Source type is your declaration. Downloads include the selected excerpts, so review them before sharing.

Each file has a 16 MiB limit, 80 pages, 800,000 extracted characters and a 30 second reader timeout. Check page numbering against printed labels. Text order and glyphs can be wrong. Use manual creation for scans, encryption, missing fonts or unsupported patterns. The [local reader](../vendor/README.md) loads only on demand. Serve .mjs as JavaScript. Files and answers stay in browser memory.
