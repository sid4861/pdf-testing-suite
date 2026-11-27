---
type: Standing Record
kind: component
name: SR-SPEC-CHECK
title: "SR-SPEC-CHECK (0102) — checking a PDF against spec JSON"
description: "How the checker binds pages, reads the PDF, compares each assertion, and reports — every finding naming its Excel cell, every unchecked row visible in coverage."
status: accepted
date: 2026-10-16
feature: spec check — a PDF against spec JSON
owns: [packages/spec/src/specCheck.ts, packages/spec/src/specOutputs.ts, packages/spec/src/specStore.ts, packages/spec/src/SpecTestView.tsx, packages/spec/src/PageMapPanel.tsx, packages/spec/src/SpecExportMenu.tsx, public/samples/spec-sample.json, public/samples/spec-sample.pdf, public/samples/report-spec-with-errors.xlsx, public/samples/report-with-deviations.pdf]
laws: [L0]
timestamp: 2026-10-16T11:30:00+05:30
content_sha: ""
ratifies: W-02
---

# SR-SPEC-CHECK — checking a PDF against spec JSON

## §1 — For humans

**The checker takes a spec JSON (SR-SPEC-INTAKE) and a PDF, and says, for every
assertion, whether the PDF matches.** It finds each page, measures what is on it, and
compares. Every finding names the Excel cell it came from.

**Pages are found by their own text, and can be paired by hand when that fails.** The
Pages List says what identifies each page, so a page that moves is still checked. When the
document is right and the text has changed, the tab's **Pair pages** panel — sheets on the
left, PDF pages on the right — says which is which, and writes exactly what the CLI's
`--pages` writes.

**A finding names what is there.** Where the PDF says *“two-hour window”* and the spec
said *“one-hour window”*, the report says exactly that and marks the words that changed,
rather than reporting the line as missing.

**Problems are flagged, not hidden, and rarely stop the run.** Wrong page order or extra
pages are warnings — extra pages as one line naming them all, not one line each; a missing
**Required** page is an error. Anything the checker cannot verify lands in **coverage**,
never as a silent pass.

```mermaid
flowchart LR
  S["Spec JSON"] --> P["Bind pages<br/>Pages List order · type · variants"]
  F["PDF"] --> N["Normalise<br/>rotation · crop · fragments · fonts · colour"]
  P --> C["Compare each assertion<br/>tolerance · wording rules"]
  N --> C
  C --> R["Result<br/>pass · fail · warning per cell"]
  C --> V["Coverage<br/>checked · noted · unverifiable · excluded"]
  R --> O["Highlights on page · HTML · JSON · fix-list"]
  V --> O
```

<details>
<summary><b>ASCII twin</b></summary>

```text
  spec JSON --> bind pages --\
                              >--> compare (tolerances, wording) --> result per cell --\
  PDF ------> normalise -----/                                  \--> coverage ---------->--> report
```

</details>

---

## §2 — For agents

### Context

Today the checker measures text, images, tables and paragraphs against positions, sizes,
font size and line spacing, with anchors. It groups text into lines across the whole page
width, so side-by-side content on one baseline merges and a correct PDF false-fails (the
fixture's README shows three). Tolerances are inch values whatever the spec's units; the
HTML export inserts `units` unescaped; images inside Form XObjects are mis-placed.

### Decision

**A · Pages**

1. **The Pages List decides which pages are expected.** An absent **Optional** page passes,
   noted. A **Conditional** page is checked when present and noted when absent, never
   failed for absence. A **variant group** must match exactly one variant; none or several
   is an error.
2. **Pages are identified by their identifying text and expected in Pages List order.** A
   page out of order is still compared and raises a **warning**. Extra PDF pages are a
   **warning** (uncovered), **said once for all of them**, counted and named as ranges — a
   nine-page PDF against a four-page spec reports *“5 PDF pages are not in the Pages List
   … 5–9”*, not five copies of one sentence, because a wall of identical warnings buries
   every finding that is actually about the spec (Siddharth, 2026-11-27). A **Required**
   page missing from the PDF is an **error**.
2a. **A sheet may be paired with a PDF page by hand, and the pairing wins.** Identifying
   text stays the default and the better answer — it survives a page being added or
   dropped — so this is for the document that is right while its text has moved on: a
   heading reworded, a cover regenerated, a title translated. One mapping, **spec page
   → PDF page**, reaches the checker identically from both surfaces: the tab's pairing
   panel and `pdfsuite spec --pages "1:2"` fill the same `runSpec` option, so a pairing
   worked out by eye can be pasted into a script (L3). It is read **inside the binder**,
   never applied to its result afterwards — a paired PDF page is claimed before text
   matching runs, so nothing else takes it, it is not also reported as a page nothing
   covers, and no finding argues with the pairing the person just made. Each pairing is a
   **note**; a pairing past the end of the PDF is an **error**; and a variant group with a
   paired member is not also checked for matching exactly one variant, because that is the
   question the pairing answered.
3. **A repeating page** must repeat within its Repeats range (blank = at least once). **A
   table marked as continuing** onto the next page needs no header there.

**B · Reading the PDF**

4. **Measure the visible page:** apply rotation and the crop box first. Positions are
   absolute inches as written. A page size different from Settings is a **warning**, or an
   **error** when the size is pinned.
5. **Text fragments are merged into lines within a column**, never across the full page
   width. Soft hyphens are ignored, ligatures expanded (`ﬁ` → `fi`), line-end hyphenation
   rejoined; genuine hyphenated words are kept.
6. **No text layer** (outlined text, a scan, labels baked into an image) is detected and
   reported; those elements go to coverage as **unverifiable**, with a warning. No OCR.
7. **Fonts:** the subset prefix (`ABCDEF+`) is stripped and family and style normalised, so
   "Roboto-Light", "Roboto Light" and "RobotoLight" match. Weight words map to numbers
   (Thin 100 … Regular 400 … Semibold 600 … Black 900). A wrong family or style **fails**;
   a neighbouring weight is a **warning**.
8. **Colour:** CMYK, grayscale and ICC colours are converted to RGB and compared by
   perceptual distance (CIEDE2000 ΔE) against the threshold; the actual colour is reported
   beside the expected one. Applies to text colour and container fills.
9. **Images** carry no file name inside a PDF, so they are matched by **position and size**.
   Comparing the image content with the supplied asset is **opt-in per element**, with
   tolerance for scaling and compression.

**C · Comparing**

10. **Wording:** both sides are normalised (whitespace, smart quotes, dashes, trailing
    spaces) before comparison; a match found only after normalising passes **with a note**.
    An element with Exact text = Yes is compared character for character. ®, ™ and
    superscripts are always compared exactly. A line break inside a cell means separate
    lines; the exact break point is not pinned.
11. **Tolerances resolve per assertion:** the row's range or Tolerance → the workbook's
    Settings → SR-CONSTANTS. They apply **in the row's own unit** — the one stated in its Unit
    cell (SR-SPEC-INTAKE decision 7a); a row with no unit never reaches the checker.
12. **Every result carries its source cell.** A finding states expected (from the
    workbook), actual (from the PDF), the delta and the cell.
12a. **A finding says what the page holds, not only that the spec's wording is absent.**
    *Not found* is the least useful true thing a checker can say: it sends the reader to
    the PDF to learn what the tool already knows. Where nothing matches but the page
    carries something close enough to be the same element reworded, the finding names it
    — expected, actual, and **the words that changed** (*“one-hour” → “two-hour”*) — and
    the element reads as **fail**, not *not found*, because it is there and wrong rather
    than absent. The same for an image (what the page has instead), a table (how many
    rows are in that area and where the nearest are) and an anchor (the nearest text to
    the label). The likeness test is deliberately **conservative**: short wording is
    never guessed at, and a line markedly shorter than what was asked for is a fragment,
    not a rewording — an element that was *deleted* must still read as deleted
    (Siddharth, 2026-11-27).
13. **Coverage is part of the result.** Every spec row ends as checked, noted,
    unverifiable or excluded, with its cell; the report header reads "N of M rows checked".
    Nothing passes silently.
14. **The report records the pair it tested:** the workbook's SHA-256 and template version,
    and the PDF's file name and SHA-256.
15. **Outputs:** findings highlighted on the page, and the three files of SR-REPORT-JSON,
    SR-REPORT-HTML and SR-MANIFEST (every inserted value escaped) — the same three from the
    Spec tab's export and from `pdfsuite spec` (SR-CLI, W-11), with the CLI's exit codes. No
    JUnit (Arpit, 2026-10-18). The Markdown fix-list for the template developer is a UI-only
    view of `result.json` (SR-SURFACE-PARITY).

### Consequences

- **Built (2026-11-05, W-04):** decisions 1–8 and 10–14 in full, and decision 15 from the
  Spec tab. Pages are bound by their identifying text with findings for order, absence,
  variants and repeats; lines are grouped within a column; no text layer, an unnameable font
  and a single-line paragraph are `unverifiable` rather than failures; fonts and text colour
  are read and compared; every finding carries its workbook cell; coverage and the pair
  tested are part of the result; and a run writes `result.json`, `report.html` and
  `manifest.json` from one builder each. An element placed from the bottom or the right is
  converted to a distance from the page's top-left at compile time, and a Form XObject's own
  `/Matrix` is applied — both were silently dropping real content.
- **Not built, and named:** decision 9's **opt-in image-content comparison** (images are
  matched by position and size only); **container fills** under decision 8 — the colour
  check reads the colour of painted text, so a filled box behind it is not compared; and
  decision 15's other half, `pdfsuite spec`, which is **W-11**. The register therefore says
  **partly**, not yes.
- **Acceptance, and it holds:** the fictional fixture's matching PDF reports no failure and
  no page finding; its deviations PDF reports all nine detectable deviations on the named
  check and nothing else, with the three undetectable ones appearing as neither a finding
  nor a pass.
- **Enforced today:** `packages/cli/verify/spec-fixture.ts` is that gate, and
  `packages/cli/verify/spec-oracle.ts` fails on any drift in the frozen extraction, spec or coverage.
  Both run in `npm run verify`.

### Alternatives considered

| option | why it lost |
|---|---|
| Stop the run when pages are out of order | Arpit ruled: warn and keep comparing |
| Strict one-to-one page sequence | fails every PDF that legitimately omits an Optional page |
| Bind pages by position only | a reordered PDF would compare the wrong pages |
| Proportional measurements when page size differs | spec values are physical measurements |
| OCR for text without a text layer | heavy dependency, misreads; a human decides instead |
| Match images by file name | a PDF stores no image names |
| Strict image-content comparison by default | re-encoding changes pixels and false-fails |
| Compare raw RGB numbers for colour | CMYK round-trips are never exact; perceptual distance matches what the eye sees |

### Reference (required)

- [`packages/spec/src/specCheck.ts`](../packages/spec/src/specCheck.ts) — today's `runSpec`, `groupLines`, `extractImages`
- [`packages/spec/src/SpecTestView.tsx`](../packages/spec/src/SpecTestView.tsx) — today's upload and report view
- [`work/samples/excel-spec-template-v2/README.md`](../work/samples/excel-spec-template-v2/README.md) — expected results, including today's false failures

### Veto condition

**Reopen this decision if:** the fixture's matching PDF, checked against its spec, reports
any failure once W-04 has landed.

**How to check it:** run the spec check on `work/samples/excel-spec-template-v2/report.pdf` with its compiled spec JSON and compare with the README's *Expected results*

---

## References

**Records** — [SR-SPEC-INTAKE](0101_SPEC-intake.md) · [SR-CONSTANTS](0103_CONSTANTS.md) · [SR-LAW-0](0002_LAW-0-authority.md)

**Code**

- [`packages/spec/src/specCheck.ts`](../packages/spec/src/specCheck.ts) · [`packages/spec/src/specOutputs.ts`](../packages/spec/src/specOutputs.ts) · [`packages/spec/src/specStore.ts`](../packages/spec/src/specStore.ts) · [`packages/spec/src/SpecTestView.tsx`, `packages/spec/src/SpecExportMenu.tsx`](../packages/spec/src/SpecTestView.tsx, packages/spec/src/SpecExportMenu.tsx)

**Project docs**

- [`work/samples/excel-spec-template-v2/README.md`](../work/samples/excel-spec-template-v2/README.md) · [`docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md)
