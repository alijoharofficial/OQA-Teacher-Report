# Decisions and assumptions

The repository was empty, so there was no existing portal code to copy design tokens or components from.

## Layout
- No tabs: the lesson record and "What the system noticed" are the most important parts, so they sit on the page in that order, followed by the class timeline. (The brief asked for 3 tabs; changed after review feedback.)
- A compact session strip at the top holds attendance (editable) next to the locked facts: your time in class, the student's, time together and paid status.
- The score panel sits in a right-hand column that stays in view on desktop (above the lesson on phones), with one-line component bars and month stats as rows.

## Design
- Tokens are the brief's fallbacks, defined once as CSS variables in `app/globals.css` (Tailwind v4 `@theme`). Swap the values there to match the real portal.
- `--accent` is a placeholder navy blue (`#1F4FA8`) because the brief only says "existing portal primary/blue".
- Fonts: Playfair Display (headings, score) and Inter (body) via `next/font`.
- `--text-muted` is slightly darker than the brief's `#6B7280` so it passes AA on the cream background.

## Scoring (all numbers in `lib/report/config.ts`)
- Every component starts at 5; the join band is shown as a deduction (e.g. "Joined 2 min late −1") so the receipt always starts at 5.
- Lateness is rounded up to whole minutes (30 s late counts as 1 min).
- "Ended early" is charged per full 5 minutes, and not at all for: cut short (student's internet), student no-show, student declined.
- Teacher connection counts as "red" at 3+ poor minutes or 3+ drops (each poor segment is a drop).
- Background noise "3 to 10 min" includes 3.
- Book on screen is measured against the time both were in class (not the scheduled 30 min).
- A lesson/page value "matches the book record" when the lesson is the same and from/to are each within 2 of the log.
- If either book doesn't match (the system value or an edit), Curriculum is a provisional 3 once (not 3 per book).
- "Revision beyond the monthly cap" applies when the teacher gives "Revision" as a reason and has already used the cap (4).
- The 15-minute wait rule applies only when the student never joined.
- More than 10 min late (or never joined) = teacher absent: not scored, not paid. Teachers can't pick "Teacher absent" themselves.
- Disputed deductions stay in the score and are marked; the ring shows "Provisional".
- Monthly score = plain average of every scored class this month, today's provisional score included. No-show and declined classes count like any other class; teacher absent and rescheduled are left out. Rounded to 2 decimals (half up) before the tiers are checked.
- One fixed deduction from total salary by tier (`monthlyDeductionTiers` in config): 4.00+ none, below 4.00 −500, below 3.50 −1,000, below 3.00 −1,500, below 2.50 −2,000 PKR.
- Leave days are separate: −500 PKR per day beyond 2 (for any count of 3 or more), and more than 5 days also means students are reassigned. When a leave deduction applies, the score and leave deductions are shown as separate lines plus a total.
- Score colours (ring, monthly average, component bars): green 4.00+, amber 3.00–3.99, red below 3.00.

## Review flow
- Edits that match the book record are auto-accepted and don't count as "for review". "Stopped at" and the add-on "Taught today?" toggle never need review.
- The submit modal says "approved automatically" when nothing needs a monitor (no disputes, attendance unchanged, no unmatched book edits). Otherwise it shows "X changes will be checked by a monitor". Status becomes `Submitted` or `Under review` accordingly.
- Submit is blocked while a required reason is missing: the page switches tab, scrolls to the field, highlights it and shows a toast.

## Not built (by design)
- No homework, engagement rating, parent/admin notes, reschedule date, recording link, red flags or audit trail.
- No network calls: submit, disputes and concerns are local state until the API exists.
