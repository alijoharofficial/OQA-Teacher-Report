# Teacher post-session report

A single page in the teacher portal where a teacher reviews the report the class system filled in after a lesson, corrects what they're allowed to, disputes wrong signals, raises concerns, and submits within 2 hours.

Route: `/teacher/session/[sessionId]/report` (the site root redirects to `/teacher/session/demo/report`).

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # scoring unit tests (Vitest)
npm run typecheck
npm run build
```

### Mock scenarios

Add `?scenario=` to the URL, or use the **Dev** switcher in the bottom-left corner (shown in development, or in production when `NEXT_PUBLIC_SHOW_SCENARIOS=1`):

| `?scenario=` | What it shows | Score |
|---|---|---|
| `held` (default) | 2 min late, one 4-min silence, 5 min of noise, lesson matches | 4.55 |
| `held-wrong-lesson` | System picked Lesson 4, book record shows Lesson 3. Fix it to Lesson 3, pages 11 to 12, and it's auto-accepted | 4.35 → 4.75 |
| `student-noshow` | Teacher waited 18 min | 5.00 |
| `student-declined` | Student joined for 3 min and left | 4.65 |
| `student-tech` | Cut short by the student's internet (Quran main book) | 4.88 |
| `submitted` | Read-only, under review, with one dispute | 4.55 |

Add `?month=` (or use the second Dev picker) to change the earlier classes this month, so the salary deduction preview lands in each tier: `safe` (default, 4.00+), `tier-500`, `tier-1000`, `tier-1500`, `tier-2000`. `tier-500` and `tier-1000` also have 3 and 4 leave days, to show the separate leave deduction and total.

## Structure

```
app/teacher/session/[sessionId]/report/page.tsx   server route, loads data
lib/report/          pure scoring engine (no UI imports)
  config.ts          scoringConfig: every weight, threshold and penalty
  score.ts           calculateScore(session, edits, disputes, config)
  edits.ts           resolving edits, review state, required reasons
  signals.ts         plain-English signal rows for the "noticed" tab
  books.ts labels.ts types.ts derive.ts time.ts
  __tests__/score.test.ts
lib/data/
  getSessionReport.ts   single data-access function (swap for the real API)
  mockSessions.ts       6 typed scenarios
components/ui/       Button, Chip, Modal (dialog + drawer), Tooltip, Toast, Tabs, Select/Stepper/Toggle/TextArea, Icon
components/report/   ReportPage, ReportHeader, DeadlineChip, SessionStrip, AttendanceField, ScoreHero,
                     ScoreRing, ComponentBars, MonthStatChips, LessonSection, BookCard, EditableField,
                     SignalList, ClassTimeline, DisputeModal, ScoringRulesModal,
                     InstructionsDrawer, RaiseConcernModal, SubmitConfirmModal, Celebration, ScenarioSwitcher
```

## Connecting the real API

`getSessionReport()` returns `{ session, saved, serverNow }`. Replace its body with a fetch that returns the same `Session` shape (`lib/report/types.ts`). Submitting, disputes and concerns currently update local state only; wire them to POST endpoints in `ReportPage.tsx` (`onConfirm`, `DisputeModal onSubmit`, `RaiseConcernModal onSubmit`).

See `docs/DECISIONS.md` for the assumptions made where the brief was open.
