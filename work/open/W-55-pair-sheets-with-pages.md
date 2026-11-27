---
type: Handoff
name: W-55
description: "Siddharth, 2026-11-27: pick on screen which sheet is checked against which PDF page — two columns, sheets on the left, pages on the right."
item: W-55
filed: 2026-11-27
filed_by: Siddharth
updated: 2026-11-27
updated_by: Siddharth
ball: agent
---

# W-55 — Pair sheets with PDF pages by hand

## At a glance

| | |
|---|---|
| **What** | A **Pair pages** button in the Specification tab's header opens a two-column panel: **sheet tabs on the left**, **PDF pages on the right**, both as small rectangles. Click one, then the other, and that sheet is checked against that page. *Apply and check* re-runs |
| **Why** | **Siddharth, 2026-11-27:** *"a feature where user can select on the UI what page is tested against what tab in the sheet, like a 2 column layout which opens on click of a button, left column sheet tabs in small rectangles, right tab pdf pages in small rectangles."* Pages are found by their identifying text, which is right until the text changes — a reworded heading, a regenerated cover, a translated title — and then a correct document reports a Required page missing and the person has no way to say *it is that one* |
| **Done when** | A sheet whose identifying text no longer matches anything can be paired with its page on screen, the check re-runs against it, and the report says the pairing was made by hand |
| **Status** | 🟢 **7 of 7 DoD done 2026-11-27** |
| **Waits on** | nothing |
| **Who** | `agent` · Opus |
| **Record** | [SR-SPEC-CHECK](../../records/0102_SPEC-check.md) decision 2a (new) · [SR-SURFACE-PARITY](../../records/0106_SURFACE-parity.md) — the row that promised this is now ✅ |

```mermaid
flowchart LR
  S1["1 · the binder reads a map"] --> S2["2 · the store holds it"] --> S3["3 · the panel writes it"] --> S4["4 · apply re-runs"]
```

<details>
<summary><b>ASCII twin</b></summary>

```text
  1 the binder reads a map --> 2 the store holds it --> 3 the panel writes it --> 4 apply re-runs
```

</details>

## The engine already had this

`runSpec` has taken a `pageMap` — spec page → PDF page — since W-02, and
`pdfsuite spec --pages "1:2,2:3"` has filled it from the command line. What
was missing was any way to say it in the app, which is where a person can
*see* which page is which. So this item is **one surface for an option that
existed**, not a second mechanism: the panel's output is the same object the
flag parses, passed to the same function. The panel prints the `--pages`
string it is building, because a pairing worked out by eye is the thing
somebody then puts in a script.

[SR-SURFACE-PARITY](../../records/0106_SURFACE-parity.md) had already named
the gap — *“Spec page → PDF page mapping · one-page mode, sheet ↔ page lists ·
not built”*. The row is now done.

## What changed in the binding, and why it had to

The map used to be applied to the checker's **result**: bind every page the
usual way, then move the ones the map names. That moved the page and left the
findings describing the binding it had replaced — the page still *“Required
and is not in this PDF”*, the PDF page it was pointed at still *“not in the
Pages List”*. Two sentences arguing with the thing the person had just said.

`bindPages` now takes the map itself (decision 2a):

- a paired PDF page is **claimed before the walk starts**, so another page's
  identifying text cannot take it;
- the pairing is honoured **before every other rule**, the variant group's
  included — a group whose member was paired is not then asked to match
  exactly one variant, because that is the question the pairing answered;
- each pairing is a **note** in the report, so the reader can see the binding
  was not earned by the document;
- pairing past the end of the PDF is an **error**, not a silent miss.

## Definition of done

| DoD | what | state |
|---|---|---|
| 1 · the binder | `bindPages(texts, pages, pageMap)` — claim first, honour before every other rule, note it, error past the end | ✅ |
| 2 · the checker | `runSpec` hands its `pageMap` to the binder instead of patching the steps afterwards; the old patch survives **only** for a spec JSON with no Pages List, which has no binder to tell | ✅ |
| 3 · the store | `pageMap`, `mapOpen`, `applyPageMap` — and the map is dropped when either file is cleared, because it names page numbers that the next file numbers its own way | ✅ |
| 4 · the panel | `PageMapPanel.tsx` — two columns, sheets left, PDF pages right, click one then the other, either side first, ✕ to unpair, Esc to close, the PDF thumbnails the run already rendered | ✅ |
| 5 · the button | **⇄ Pair pages** in the app header beside Export, with a count badge when pairings are in force; shown only once both a workbook and a PDF are loaded | ✅ |
| 6 · the proof | `verify:spec-pages` **37/37** — nine new checks over decision 2a | ✅ |
| 7 · the records | SR-SPEC-CHECK decision 2a and its §1 summary; the SR-SURFACE-PARITY row closed; ownership row for the new file; glossary | ✅ |

### Verified in the app, 2026-11-27

On the example pair: paired **sheet 2 (Fleet highlights)** with **PDF page 3**
and applied. The report re-ran to three pages, led with the note *“Fleet
highlights is checked against PDF page 3 because that pairing was set by hand,
not found by its identifying text”*, reported *Delivery performance* as an
Optional page now absent — true, its page had been taken — and PDF page 2 as
unchecked. *Reset to automatic* and apply took it back to four pages, no
findings, no badge. Reopening shows what is in force, not the last abandoned
edit; Esc closes without applying. No console errors.

## Hazards

- **The draft is not the map.** The panel edits a local copy and only
  `applyPageMap` writes it. Keep it that way: an unfinished pairing that
  reaches the checker re-renders every page for a half-made decision, and
  backing out would no longer leave the report as it was found.
- **The map is keyed by spec page number**, so two sheets claiming the same
  Pages List position cannot be told apart by it. No real workbook does that
  — the Pages List numbers its rows — but a hand-written spec JSON could.
- **Re-running is the point.** A pairing that does not change the report has
  told nobody anything. If the apply path ever stops re-running, the panel
  becomes a lie about what was checked.
- **Pairing is not a fix.** It makes *this run* check the right page; the
  workbook's identifying text is still wrong and the next person still has the
  problem. The panel says so by always naming the automatic binding beside the
  hand one.

## Reference

- [SR-SPEC-CHECK](../../records/0102_SPEC-check.md) decisions 1–3 and 2a — the binding
- [W-02](W-02-excel-spec-comparison.md) the reader · [W-04](W-04-spec-check-v2.md) the checker ·
  [W-53](W-53-spec-tab-leads-with-the-page.md) the tab this sits in
- `packages/spec/src/cli/run.ts` `parsePageMap` — the same map from the command line
