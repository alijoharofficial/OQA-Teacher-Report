import { describe, expect, it } from 'vitest';
import { buildScenario, type ScenarioId } from '@/lib/data/mockSessions';
import {
  biggestDrop,
  calculateScore,
  calculateMonthlyAverage,
  getDeductionTier,
  getLeaveDeduction,
  monthToDate,
  deriveSignals,
  punctualityBand,
  resolveBook,
  ringTone,
  scoringConfig,
  summarizeChanges,
  validateEdits,
  type Edits,
  type Session,
} from '@/lib/report';

const NOW = new Date('2026-12-09T12:00:00Z');
const scenario = (id: ScenarioId) => buildScenario(id, NOW).session;
const comp = (r: ReturnType<typeof calculateScore>, id: string) => r.components.find((c) => c.id === id)!;

describe('scenario 1: held', () => {
  const s = scenario('held');
  const r = calculateScore(s);

  it('scores 4.55', () => {
    expect(r.mode).toBe('held');
    expect(r.total).toBe(4.55);
  });

  it('explains each deduction', () => {
    expect(comp(r, 'punctuality').score).toBe(4);
    expect(comp(r, 'punctuality').deductions[0]!.label).toBe('Joined 2 min late');
    expect(comp(r, 'teaching').score).toBe(4.5);
    expect(comp(r, 'curriculum').score).toBe(5);
    expect(comp(r, 'conduct').score).toBe(4.5);
    expect(comp(r, 'report').score).toBe(5);
  });

  it('weights add up to 1', () => {
    expect(r.components.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1);
  });

  it('names the biggest drop', () => {
    const drop = biggestDrop(r)!;
    expect(drop.component).toBe('punctuality');
    expect(drop.deduction.points).toBe(-1);
  });

  it('is not provisional without edits or disputes', () => {
    expect(r.provisional).toBe(false);
    expect(summarizeChanges(s, {}, {})).toEqual({ edits: 0, disputes: 0, forReview: 0 });
  });

  it('keeps a disputed deduction in the score, marked', () => {
    const d = calculateScore(s, {}, { noise: { reason: 'Short unavoidable disturbance' } });
    expect(d.total).toBe(4.55);
    expect(d.provisional).toBe(true);
    expect(comp(d, 'conduct').deductions[0]!.disputed).toBe(true);
  });

  it('sorts signals by impact and never charges for camera', () => {
    const rows = deriveSignals(s, r, {});
    expect(rows[0]!.impact).toBeLessThan(0);
    const camera = rows.find((x) => x.id === 'camera')!;
    expect(camera.impact).toBe(0);
    expect(camera.disputable).toBe(false);
    const on = calculateScore({ ...s, cameraOn: true });
    expect(on.total).toBe(r.total);
  });
});

describe('scenario 2: held, wrong lesson', () => {
  const s = scenario('held-wrong-lesson');

  it('scores the system mismatch at a provisional 3 for curriculum', () => {
    const r = calculateScore(s);
    expect(comp(r, 'curriculum').score).toBe(3);
    expect(comp(r, 'teaching').score).toBe(4.5); // 3 slow replies, 2 tab leaves
    expect(comp(r, 'conduct').score).toBe(4.5); // red connection
    expect(r.total).toBe(4.35);
    expect(resolveBook(s.mainBook, undefined).review).toBe('mismatch');
  });

  it('auto-accepts an edit that matches the book record and recalculates', () => {
    const edits: Edits = {
      main: { unit: 3, from: 11, to: 12, unitReason: 'continued_previous', rangeReason: 'continued_previous' },
    };
    expect(resolveBook(s.mainBook, edits.main).review).toBe('auto_accepted');
    const r = calculateScore(s, edits);
    expect(comp(r, 'curriculum').score).toBe(5);
    expect(r.total).toBe(4.75);
    expect(summarizeChanges(s, edits, {})).toEqual({ edits: 2, disputes: 0, forReview: 0 });
  });

  it('sends a non-matching edit to a monitor', () => {
    const edits: Edits = { main: { unit: 5, unitReason: 'wrong_lesson' } };
    expect(resolveBook(s.mainBook, edits.main).review).toBe('needs_review');
    expect(calculateScore(s, edits).provisional).toBe(true);
    expect(summarizeChanges(s, edits, {}).forReview).toBe(1);
  });

  it('requires reasons exactly per the rules', () => {
    expect(validateEdits(s, { main: { unit: 3 } }).map((m) => m.field)).toEqual(['main-unit']);
    // 2 away from the system value: no reason needed.
    expect(validateEdits(s, { main: { from: 11 } })).toEqual([]);
    // More than 2 away: reason needed.
    expect(validateEdits(s, { main: { to: 12 } }).map((m) => m.field)).toEqual(['main-range']);
    // "Stopped at" never needs a reason.
    expect(validateEdits(s, { main: { stoppedAt: 2 } })).toEqual([]);
    // Taught today toggle never needs a reason.
    expect(validateEdits(s, { addon: { taught: false } })).toEqual([]);
    expect(validateEdits(s, { addon: { unit: 3 } }).map((m) => m.field)).toEqual(['addon-unit']);
  });

  it('charges a skipped add-on and revision over the cap', () => {
    expect(comp(calculateScore(s, { addon: { taught: false } }), 'curriculum').deductions.at(-1)!.points).toBe(-1);
    const over: Session = { ...s, revisionsThisMonth: scoringConfig.curriculum.revisionCapPerMonth };
    const edits: Edits = { main: { unit: 3, from: 11, to: 12, unitReason: 'revision', rangeReason: 'revision' } };
    expect(comp(calculateScore(over, edits), 'curriculum').score).toBe(4);
  });
});

describe('scenario 3: student no-show', () => {
  const s = scenario('student-noshow');

  it('scores only punctuality and report', () => {
    const r = calculateScore(s);
    expect(r.mode).toBe('no_class');
    expect(r.components.map((c) => [c.id, c.weight])).toEqual([
      ['punctuality', 0.7],
      ['report', 0.3],
    ]);
    expect(r.total).toBe(5);
    expect(r.paid).toBe(true);
    expect(deriveSignals(s, r, {})).toEqual([]);
  });

  it('scores 1 and is not paid when the teacher left before the 15-min wait', () => {
    const r = calculateScore({ ...s, connections: { teacher: [{ from: -6, to: 10 }], student: [] } });
    expect(r.mode).toBe('left_before_wait');
    expect(r.total).toBe(1);
    expect(r.paid).toBe(false);
  });
});

describe('scenario 4: student declined', () => {
  it('scores 0.70 punctuality + 0.30 report, with no ended-early penalty', () => {
    const r = calculateScore(scenario('student-declined'));
    expect(r.mode).toBe('no_class');
    expect(comp(r, 'punctuality').score).toBe(4.5); // joined 3 min early
    expect(r.total).toBe(4.65);
  });
});

describe('scenario 5: cut short by student internet', () => {
  const s = scenario('student-tech');

  it('does not charge the teacher for the short class or the student connection', () => {
    const r = calculateScore(s);
    expect(r.mode).toBe('held');
    expect(comp(r, 'punctuality').score).toBe(5);
    expect(comp(r, 'conduct').score).toBe(5);
    expect(comp(r, 'teaching').score).toBe(4.5); // 22% speaking
    expect(comp(r, 'curriculum').score).toBe(5); // add-on not scheduled today
    expect(r.total).toBe(4.88);
  });

  it('charges ending early when the teacher picks "my internet"', () => {
    const r = calculateScore(s, { attendance: { value: 'cut_short_teacher', reason: 'my_internet' } });
    expect(comp(r, 'punctuality').deductions.some((d) => d.label.startsWith('Ended'))).toBe(true);
    expect(r.provisional).toBe(true);
  });
});

describe('scenario 6: submitted', () => {
  const sc = buildScenario('submitted', NOW);

  it('keeps the score with the saved dispute', () => {
    const r = calculateScore(sc.session, sc.saved.edits, sc.saved.disputes);
    expect(sc.session.status).toBe('under_review');
    expect(r.total).toBe(4.55);
    expect(r.provisional).toBe(true);
  });

  it('scores report on time 3 when auto-submitted', () => {
    const r = calculateScore({ ...sc.session, status: 'auto_submitted' });
    expect(comp(r, 'report').score).toBe(3);
    expect(r.total).toBe(4.35);
  });
});

describe('attendance and punctuality rules', () => {
  const s = scenario('held');

  it('maps join times to bands', () => {
    expect(punctualityBand(-5)!.score).toBe(5);
    expect(punctualityBand(-2)!.score).toBe(4.5);
    expect(punctualityBand(0.5)!.score).toBe(4);
    expect(punctualityBand(5)!.score).toBe(3);
    expect(punctualityBand(9)!.score).toBe(2);
    expect(punctualityBand(11)).toBeNull();
    expect(punctualityBand(null)).toBeNull();
  });

  it('treats more than 10 min late as teacher absent, not scored or paid', () => {
    const r = calculateScore({ ...s, connections: { ...s.connections, teacher: [{ from: 12, to: 30 }] } });
    expect(r.mode).toBe('not_scored');
    expect(r.total).toBeNull();
    expect(r.paid).toBe(false);
  });

  it('does not score rescheduled classes and requires a reason', () => {
    const edits: Edits = { attendance: { value: 'rescheduled' } };
    expect(calculateScore(s, edits).total).toBeNull();
    expect(validateEdits(s, edits).map((m) => m.field)).toEqual(['attendance']);
    expect(validateEdits(s, { attendance: { value: 'rescheduled', reason: 'other' } })).toHaveLength(1);
    expect(validateEdits(s, { attendance: { value: 'rescheduled', reason: 'other', otherText: 'x' } })).toEqual([]);
  });

  it('charges teacher mid-class leaves over 1 min and ending early', () => {
    const r = calculateScore({
      ...s,
      connections: { ...s.connections, teacher: [{ from: -6, to: 10 }, { from: 13, to: 20 }] },
    });
    const p = comp(r, 'punctuality');
    expect(p.deductions.map((d) => d.points)).toEqual([-0.5, -1]);
    expect(p.score).toBe(3.5);
  });

  it('never lets a component drop below 1', () => {
    const r = calculateScore({
      ...s,
      speakingPct: 5,
      silences: [{ at: 3, minutes: 7 }, { at: 12, minutes: 8 }, { at: 22, minutes: 7 }],
      bookShownMin: 2,
    });
    expect(comp(r, 'teaching').score).toBe(1);
  });
});

describe('monthly score and salary deduction', () => {
  const held = (score: number) => ({ date: 'd', score, kind: 'held' as const });

  it('maps every boundary to exactly one tier', () => {
    const cases: [number, number][] = [
      [5, 0],
      [4.0, 0],
      [3.99, 500],
      [3.5, 500],
      [3.49, 1000],
      [3.0, 1000],
      [2.99, 1500],
      [2.5, 1500],
      [2.49, 2000],
      [1.0, 2000],
    ];
    for (const [avg, pkr] of cases) expect(getDeductionTier(avg).deductPKR, `avg ${avg}`).toBe(pkr);
  });

  it('labels the tiers', () => {
    expect(getDeductionTier(4.2).tierLabel).toBe('4.00 and above');
    expect(getDeductionTier(3.7).tierLabel).toBe('3.50–3.99');
    expect(getDeductionTier(3.2).tierLabel).toBe('3.00–3.49');
    expect(getDeductionTier(2.7).tierLabel).toBe('2.50–2.99');
    expect(getDeductionTier(2.1).tierLabel).toBe('Below 2.50');
  });

  it('averages every scored class at equal weight, no-shows included', () => {
    const avg = calculateMonthlyAverage([
      held(4),
      { date: 'd', score: 5, kind: 'no_class' },
      { date: 'd', score: null, kind: 'not_scored' }, // teacher absent
      { date: 'd', score: null, kind: 'not_scored' }, // rescheduled
      held(3),
    ]);
    expect(avg).toBe(4);
    expect(calculateMonthlyAverage([])).toBeNull();
  });

  it('rounds to 2 decimals before checking the tiers (3.995 → 4.00, no deduction)', () => {
    const avg = calculateMonthlyAverage([held(4), held(3.99)]);
    expect(avg).toBe(4);
    expect(getDeductionTier(avg!).deductPKR).toBe(0);
    expect(getDeductionTier(3.995).deductPKR).toBe(0);
    expect(getDeductionTier(3.9949).deductPKR).toBe(500);
  });

  it('reports distance to the next worse tier and to the safe zone', () => {
    expect(getDeductionTier(4.12)).toMatchObject({ nextTierAt: 4, pointsToNextTier: 0.12, pointsToSafe: 0, improveAt: null });
    expect(getDeductionTier(4.0)).toMatchObject({ pointsToNextTier: 0, pointsToSafe: 0 });
    expect(getDeductionTier(3.86)).toMatchObject({
      deductPKR: 500,
      nextTierAt: 3.5,
      pointsToNextTier: 0.36,
      pointsToSafe: 0.14,
      improveAt: 4,
      improveDeductPKR: 0,
    });
    expect(getDeductionTier(3.2)).toMatchObject({ pointsToNextTier: 0.2, pointsToSafe: 0.8, improveAt: 3.5, improveDeductPKR: 500 });
    expect(getDeductionTier(2.1)).toMatchObject({ nextTierAt: null, pointsToNextTier: null, pointsToSafe: 1.9, improveAt: 2.5 });
  });

  it('counts leave days separately from the score', () => {
    expect(getLeaveDeduction(2)).toEqual({ days: 2, deductPKR: 0, reassigned: false });
    expect(getLeaveDeduction(4)).toEqual({ days: 4, deductPKR: 1000, reassigned: false });
    expect(getLeaveDeduction(6).reassigned).toBe(true);
  });

  it("updates the live preview when today's provisional score changes", () => {
    const s = { ...scenario('held-wrong-lesson'), month: [held(3.5)], leaveDaysThisMonth: 3 };
    const before = monthToDate(s, calculateScore(s));
    expect(before.average).toBe(3.93); // (3.5 + 4.35) / 2
    expect(before.tier!.deductPKR).toBe(500);
    expect(before.totalPKR).toBe(1000); // 500 score + 500 leave

    const fixed: Edits = {
      main: { unit: 3, from: 11, to: 12, unitReason: 'continued_previous', rangeReason: 'continued_previous' },
    };
    const after = monthToDate(s, calculateScore(s, fixed));
    expect(after.average).toBe(4.13); // (3.5 + 4.75) / 2
    expect(after.tier!.deductPKR).toBe(0);
    expect(after.totalPKR).toBe(500); // leave only
  });

  it('leaves not-scored sessions out of the preview', () => {
    const s = { ...scenario('held'), month: [held(3)] };
    const r = calculateScore(s, { attendance: { value: 'rescheduled', reason: 'parent_reschedule' } });
    expect(monthToDate(s, r).average).toBe(3);
  });

  it('puts each mock month preset in its tier', () => {
    const expected = { safe: 0, 'tier-500': 500, 'tier-1000': 1000, 'tier-1500': 1500, 'tier-2000': 2000 } as const;
    for (const [preset, pkr] of Object.entries(expected)) {
      const s = buildScenario('held', NOW, preset as keyof typeof expected).session;
      expect(monthToDate(s, calculateScore(s)).tier!.deductPKR, preset).toBe(pkr);
    }
  });

  it('colours scores green at 4.00+, amber 3.00–3.99, red below 3.00', () => {
    expect(ringTone(4)).toBe('success');
    expect(ringTone(3.99)).toBe('warning');
    expect(ringTone(3)).toBe('warning');
    expect(ringTone(2.99)).toBe('danger');
    expect(ringTone(null)).toBe('muted');
  });
});
