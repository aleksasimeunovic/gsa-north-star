# Acceptance pass (round 10, updated in round 13)

Where each problem and each item in CLAUDE.md section 13 can be checked. Start fresh with Prototype → Reset this scenario. Checked at 360 px and 1280 px.

## A five-minute path for Earl

1. **Arrival:** the stepper (Your details, Animals, Land, Measures, Documents, Summary), then "Start with your account for payments". The readiness bar says "Not ready to submit yet / Next: check your account for payments", no big number. 11 things to do, down from 14: name, address and active farmer are reused without asking; the household question is gone; the blurry receipt lives inside "Your input receipts".
2. **Your details:** Yes, the new account. The toast says what changed; Animals opens.
3. **Animals:** Your herd, No, 41: four plain answers (your part: done; who settles it: the animal registry; do you need to do anything: no, unless they contact you; what happens next). The same words in the drawer, the toast and "Your farm this year". Pigs, then cows that calved, one tap.
4. **Land, the hero:** river field card shows the photo, with its date on the map. Review this boundary → "What's growing in the lower part this year?" → compare last year's field with what the photo shows → Something else → the toast says "1 more thing: split the field, because something else is growing in the lower part" → step 1, GSA's line along the photo's edge: pull it anywhere and it bends, drag a bend off the field or across the line and it stops and says why, Undo, Follow the edge in the photo → step 2, tap a part, a crop for each (try Nothing sown) → step 3, what this changes, then Confirm. Road: the hatched 0.12 ha strip, about 2,200 dinars less; No keeps both areas and says who settles it, what he must do, what happens next and what he gains. Upper field, "No, the strip is mine": both declarations are kept and it waits for a check.
5. **Measures:** "You applied for these last year", then "May also fit your farm" (never worded as eligibility), each saying "GSA has what it needs" or "You add: ...". Tick green cover over winter: why GSA suggests it with the fields on the map, what GSA already has, what is still needed from you ("Use these fields"), what the state still checks, and its line in the estimate beside the list. The three that don't fit are listed last with the reason, and nothing about how to qualify.
6. **Documents:** "Send a clearer diesel receipt": the blurry file is red in the list (an error); then confirm the receipts.
7. **Check and submit:** "Not ready to submit yet" with only what to fix and look at; what's left is the primary action. Then the state's checks, the declaration and Submit. "Unchanged since last year" sits beside the estimate, each line with a pen. Receipt.
8. **Dedovina, then Jelena (Prototype → Jelena):** Milan sends Dedovina from Land; as Jelena, ask for his papers, then (as Milan) add the photo, then refer it; it moves to "Referred, awaiting a response" with a follow-up date; only "Record the decision of the land registry" resolves it. The case shows the parcel on the photo, the registry record, the explanation and the deadline.

## Problems P1 to P12

| # | Where |
|---|---|
| P1 | One application a year; the deadline is on the receipt (design note: EU mandate on the river field). |
| P2 | Scenario "Second year, not renewed": renewal comes first; after it, "You're an active farmer. Next: your application." The receipt is unmistakable. |
| P3 | Every change brings the record in, and every map shows the photo's date; what's unchanged is reused without asking. |
| P4 | Real satellite maps in plain words; no plots; a key only on request; a line explains itself where it stops. |
| P5 | "Do you have 38 cattle now?" |
| P6 | River field: GSA's line from the photo, nudged by large handles or the slider; no other edge moves anywhere. |
| P7 | Facts before questions, with source and date; meanings left to Milan. |
| P8 | Milan sends Jelena one specific problem from GSA (Dedovina, still in his late father's name); both see who acts next. His herd disagreement stays with the animal registry (decision 185). |
| P9 | Stepper with parts, one next action, readiness verdict first; autosave with "Saved". |
| P10 | One status signal everywhere: to do (neutral), look at this (orange), error (red); payment impact apart; "Ready to submit"; what the state still checks. |
| P11 | The whole flow can be finished alone. |
| P12 | Jelena: only escalated problems, who acts next, follow-up dates, resolved only with the record owner's decision. |

## Earl's checklist

- [x] Smartest version of the application, not a simplified form; AI only as a design note.
- [x] Opens with what GSA knows; asks only about what changed, evidence first.
- [x] Herd, river and road differ: two numbers; photo with flag; photo with strip, size and payment.
- [x] One list: done work collapses, unneeded work leaves with a reason, added work is announced with its reason, the next action gets focus.
- [x] No "Everything else": unchanged reused without asking, yearly declarations one tap each, changes their own tasks.
- [x] Map in plain words; parcels hidden; a boundary explains itself when it stops a line.
- [x] Split line from the photo; large handles; slider, undo, guardrail and live areas.
- [x] Journey runs end to end at 360 px and 1280 px.
- [x] Status separate from payment impact.
- [x] "Ready to submit", never "safe"; the state's checks listed.
- [x] 38 vs 41: both kept, four plain answers, no dead end, same words everywhere.
- [x] Satellite only flags; Milan decides what he planted.
- [x] Estimate: no basis yet / provisional / current; never "About 0 dinars".
- [x] Jelena: who acts next, ordered by what matters, never resolved straight after a referral; Milan sees the same state.
- [x] Design notes (off by default): tested, EU mandate, assumption, AI behind the scenes.
- [x] Fewer decisions on arrival: 14 → 11 (decision 149).
- [x] Round 25 (Earl, 11 Nov): island of Undo and Reset; GSA's line dashed until confirmed; "Your fields" a summary; measures as decision support; one count of what is left; one rule for type.
- [x] Round 12: no edge moving; states instead of sources; the photo's date on every map; measures apply only when filled in; goals widget; action points on Check and submit; meadow in one timeframe.
- [x] Facts with their date; meanings as possibilities; what GSA can't know is his question.
- [x] One status function on every screen; red only for errors; review is not submit.
- [x] No point placement with a finger anywhere.
- [x] Round 13: an invalid split line can't exist; what a split changes is shown before Confirm; land, crops, measures, estimate and readiness follow it; the road dispute names who owns the next step; assumptions labelled (Prototype → Show design notes).
- [x] Solid green only on the primary action; open part and row neutral and labelled; one content width; the task's action pinned in one place.
- [x] `src/copy/en.ts`: 4,242 words at the start of round 10, 4,208 at the end.
- [x] Round 16: GSA's line is confirmed without touching the map; the editor opens only on "No"; GSA's line can be rejected for a straight one; past the registered farmland is flagged for the land registry, both areas kept; the island is Undo, Redo, Reset; snapping automatic with a way off; slider in the panel; three groups before Confirm; no measure applied on his behalf. Checked at 360 px and 1280 px.
- [x] `src/copy/en.ts`: 4,845 words at the start of round 16, 4,828 at the end.
- [x] Round 29 (Earl, 15 Dec): recording mode in the Prototype drawer (jump to each clip, show taps, clean frame); Dedovina sent from Milan's phone to Jelena's desk and settled by the land registry, both sides reading one state, referred never resolved, the rest still submittable; map labels name their source and date; the built area is "Something built"; past the registered parcel shows the four answers straight away; snap ring on every handle; What this changes as before and after; the bar's count changes in place. Clips walked at 375 px (Milan) and 1280 px (Jelena).
- [x] `src/copy/en.ts`: 5,144 words at the start of round 29, 5,575 at the end (decision 498).
- [x] Round 32 (25 Dec): one count on every screen; every answer above the bar at 390 × 844; any question can be sent to Jelena and taken back; warnings named before submitting; every moment in the Prototype panel shows its own state; the phone frame clears the camera cutout. Checked at 390 × 844 (Milan) and 1280 × 800 (Jelena).
- [x] `src/copy/en.ts`: 7,460 words at the start of round 32, 8,048 at the end (decision 572).

## Assumptions and placeholders

- Prototype clock: today is 28 April 2026.
- Placeholders: receipt file names and dates, reference numbers, plot outlines, Dedovina's owner on the land registry (Radomir Dragović) and its record date (15 September 1994), the evidence dates (satellite photo 21 April 2026, land map 16 March 2026).
- Assumptions to confirm with the ministry: awaiting verification doesn't block submission; amending until the national deadline; after "the same as the rest of the field" the state may still check it; the meadow must be mowed or grazed at least once this year, checked by satellite (no date invented); household pigs need no declaration; a field waiting for the land registry to change its owner keeps counting.
- Design assumptions until validated (round 16): snapping within 6 m; the 0.10 ha minimum part; touch distances (a press 24 px from the line takes it, handles answer in 56 px); the registered area counts while the land registry checks an edge past the farmland. Whether Milan can drag the line on his own phone without panning the map needs testing with farmers.
- Follow-up date for a referral: halfway to the application deadline (a design choice, not a policy).
