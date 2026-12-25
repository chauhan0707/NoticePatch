# Mozilla PDF.js

Pinned [pdfjs-dist 6.5.438](https://registry.npmjs.org/pdfjs-dist/6.5.438), Apache-2.0. Copyright Mozilla Foundation and contributors. The two build modules and LICENSE are unchanged copies. Keep their headers, attribution and [license](LICENSE) with all distributions. The package has no top-level NOTICE. Excluded assets include the viewer, optional fonts, CMaps and WebAssembly.

To reproduce in an empty directory run npm pack pdfjs-dist@6.5.438 --ignore-scripts and compare the tarball SHA-512 (base64) with vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA== before extracting package/build/pdf.mjs, package/build/pdf.worker.mjs and package/LICENSE. Preserve module bytes.

Reviewed the [GitHub advisory feed](https://api.github.com/advisories?ecosystem=npm&affects=pdfjs-dist) on 25 December 2026. The pinned version exceeds the affected ranges for CVE-2018-5158, CVE-2024-4367 and CVE-2026-16633 [fixed in 6.2.108](https://github.com/advisories/GHSA-hq66-cqwq-w95j). Recheck on updates and repeat the Edge checks. Only text content is requested. The parser runs inside a dedicated module worker with a private reply port. The app never opens the viewer, executes actions or loads PDF links. Limits bound typical work but an adversarial compressed page can still consume memory before extraction returns.
