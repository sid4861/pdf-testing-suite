---
type: Pointer
description: "One line: the current state and the immediate next step. Overwritten every session."
---

committed as `a6ce5cb` on `main`, not pushed — **2026-11-27: W-56 is done, 5 of 5** — a finding now says what the page holds: *Spec “…one-hour window.” · PDF “…two-hour window.” · Difference “one-hour” → “two-hour”*, FAIL rather than NOT FOUND, with sentences taking the full width of the rail (SR-SPEC-CHECK decision 12a, `verify:spec-fixture` 20/20, the fixture README's row 10 rewritten). Before it, **W-55, 7 of 7** — a **⇄ Pair pages** panel in the Specification tab: sheet tabs on the left, PDF pages on the right, click one then the other to say which checks which, *Apply and check* re-runs. It writes the same `pageMap` `pdfsuite spec --pages "1:2"` writes and `bindPages` now reads it directly (`verify:spec-pages` 37/37, SR-SPEC-CHECK decision 2a, the SR-SURFACE-PARITY row closed). Earlier the same day: the Specification report no longer opens with one warning per uncovered PDF page — extra pages are **one** line naming them as ranges (`verify:spec-pages` 28/28, SR-SPEC-CHECK decision 2 rewritten). Before it, 2026-11-18: **W-54 Create spec is 8 of 10**. A fourth tab after
Inspect: draw a page on a canvas in inches and a Template v2 workbook is written underneath,
proven by `verify:create-spec` **18/18** (a drawn page through the real reader, zero errors)
and in the app (drew, downloaded, uploaded in Specification — zero problems). The canvas now edits **on the page** — text, table headers, image frames, column
edges — and stacking reorders by swapping, which fixes a text drawing behind an image the
layer list put in front. It has the keyboard a canvas is
expected to have, and undo/redo, and it is **behind `FEATURE_CREATE_SPEC`, off by default** —
set it to `true` in `flag.env` to work on it. **Left on W-54:** the record (an SR for the canvas; the
SR-SURFACE-PARITY row is written), multi-select, marquee and alignment guides. Three rulings were answered **provisionally** on *“start
development”* and are cheap to overturn — see the item. Before it, **W-53** (12 of 12) and
**W-48**. Everything through W-54 is committed (`c3216aa` … `e2c7232`); W-55 and W-56 are
`a6ce5cb`. Nothing is pushed.
