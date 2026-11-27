---
type: Handoff
name: W-56
description: "Siddharth, 2026-11-27: a finding must say what the PDF has instead, not only that the spec's wording was not found."
item: W-56
filed: 2026-11-27
filed_by: Siddharth
updated: 2026-11-27
updated_by: Siddharth
ball: agent
---

# W-56 — a finding says what is on the page

## At a glance

| | |
|---|---|
| **What** | When the spec's wording is not on the page but something close is, the finding names it — **Spec** *“…one-hour window.”* · **PDF** *“…two-hour window.”* · **Difference** *“one-hour” → “two-hour”* — and the element reads **FAIL** rather than NOT FOUND. The same for images, tables and anchors. In the rail, a check whose values are sentences takes the full width and stacks them instead of squeezing into 70px columns |
| **Why** | **Siddharth, 2026-11-27:** *"if the spec says text should 'investment change proposal' … and it is 'investment change' in the pdf, the changes sidebar item should 'investment change proposal' not found, which is not user friendly … it should represent this in a way like in place of X, Y is found … make sure that the anomaly or error or change is presented in a more informative way."* *Not found* is the least useful true thing a checker can say: it sends the reader to the PDF to learn what the tool already knows |
| **Done when** | The fixture's reworded footnote reports the changed words instead of *not found*, and the removed page number still reports as removed |
| **Status** | 🟢 **5 of 5 DoD done 2026-11-27** |
| **Waits on** | nothing |
| **Who** | `agent` · Opus |
| **Record** | [SR-SPEC-CHECK](../../records/0102_SPEC-check.md) decision 12a (new) |

## What it does

Three helpers in `specCheck.ts`, all of them only ever used to *describe* a
failure and never to decide one:

- **`similarity`** — Dice over character bigrams. Bigrams rather than edit
  distance, because a reworded line keeps most of its bigrams while edit
  distance punishes it by the length of the word that changed.
- **`wordDiff`** — a longest-common-subsequence walk over the words, compared
  case- and punctuation-insensitively and reported in the document's own
  spelling. *“one-hour window”* against *“two-hour window”* is one word
  changed, not a line rewritten.
- **`nearestLine`** — the line most like the wording that was not found, or
  nothing.

## The gates, and why each exists

Naming the wrong line is worse than naming none: the reader checks, finds it
unrelated, and stops believing the sentence. So a candidate has to clear
**three** bars, and the fixture proves each one:

| gate | value | what it stops |
|---|---|---|
| likeness | ≥ 0.55 | an unrelated line being offered as "what is there instead" |
| wording length | ≥ 8 characters | *“Page 4 of 4”*-sized text, where everything is 60% like everything |
| length ratio | ≥ 0.6, unless the page holds the whole wording and more | a **fragment** passing as a rewording — *“South”* is 62% like *“NorthSouth”* |

A **deleted** element must still read as deleted. Fixture deviation 12 (the
page number removed) is the test of that, and it still reports *not found*.

## Definition of done

| DoD | what | state |
|---|---|---|
| 1 · the helpers | `similarity`, `containment`, `wordDiff`, `describeDifference`, `nearestLine` in `specCheck.ts`, with the three gates | ✅ |
| 2 · text and paragraph | the not-found branch names the nearest line, the changed words, and **where it is** — the position checks still run, which is how a reader tells a reworded line from a moved one | ✅ |
| 3 · image, table, anchor | *“this page has no images at all”* · *“only one row of columns in that area — the nearest rows start 0.42" lower”* · *“the nearest text is …”* | ✅ |
| 4 · the rail | a check whose two values are long takes the whole row and stacks **Spec / PDF / Difference**; measurements keep the four columns, where they read better | ✅ |
| 5 · the proof | `verify:spec-fixture` **20/20** with two new checks; `spec-compile` and `spec-hyphenation` updated to assert the better outcome; the fixture README's row 10 now says *Text FAIL* | ✅ |

### Verified in the app, 2026-11-27

Page 3 of the deviations PDF, the **Commentary · Footnote** card: **FAIL**,
with `Spec “On-time means delivered within the booked one-hour window.”`,
`PDF “…two-hour window.”`, `Difference “one-hour” → “two-hour”`, the PDF line
in red, and `✓ Left 0.75" ✓ Top 7.40"` under it — so the reader can see at a
glance that this is a wording change and not a layout one. The element now
draws an actual box on the page, which it could not when it was *not found*.
The hover card carries the same three lines at 420px. No cell clipped.

## Hazards

- **The helpers must never decide a pass.** They exist to describe a failure
  that has already happened. The moment `similarity` is used to accept a
  match, the checker starts approving documents nobody wrote.
- **`fail` instead of `not-found` is a status change**, and two tests asserted
  the old status for a *reworded* element (`spec-compile`, `spec-hyphenation`)
  — both now assert the better outcome, and the rule each tests is unchanged.
  Anything else reading `status === 'not-found'` to mean "wrong" must read
  `!== 'pass'`.
- **The three gates are a judgment, not a law.** If a real document starts
  producing a wrong "what is there instead", tighten the ratio before
  tightening the likeness: a fragment is the failure mode that reads most
  convincingly and is most often wrong.

## Reference

- [SR-SPEC-CHECK](../../records/0102_SPEC-check.md) decision 12a · decision 10 (wording)
- [`work/samples/excel-spec-template-v2/README.md`](../samples/excel-spec-template-v2/README.md) rows 10 and 12 — the two halves of this feature
- [W-53](W-53-spec-tab-leads-with-the-page.md) — the four-column rail this widens for sentences
