import { describe, expect, it } from 'vitest';
import { componentHelp, featureHelp, helpTexts, scoringConfig, type ScoringConfig } from '@/lib/report';

describe('help texts (exact wording from the spec)', () => {
  const c = helpTexts.components;
  const f = helpTexts.features;

  it('score card parts', () => {
    expect(c.punctuality).toBe(
      'Did you join on time and stay for the full class?\n' +
        '• Joined 5+ min early → 5 · 0–5 min early → 4.5\n' +
        '• 1–3 min late → 4 · 4–6 min late → 3 · 7–10 min late → 2\n' +
        '• Over 10 min late → marked absent\n' +
        '• Leaving the class for more than 1 min → −0.5 each time',
    );
    expect(c.teaching).toBe(
      'Were you actively teaching?\n' +
        '• You speak too little (under 25% of the class) → −0.5, under 15% → −1.5\n' +
        '• Nobody speaks for 3+ min → −0.5 · 6+ min → −1.5\n' +
        '• Not replying to the student within 10 sec (after 2 times) → −0.25 each\n' +
        '• Book not on screen for half the class → −1\n' +
        '• Leaving the class tab (after 1 time) → −0.25 each\n' +
        'Camera off does NOT reduce your score.',
    );
    expect(c.curriculum).toBe(
      'Did you teach and mark the right lesson?\n' +
        '• Lesson matches the book record → 5\n' +
        '• You changed the lesson and the book record agrees → 5\n' +
        "• Doesn't match → 3 until a monitor checks\n" +
        '• Add-on book skipped when it was due → −1',
    );
    expect(c.conduct).toBe(
      'Was the class calm and professional?\n' +
        '• Background noise on your side 3–10 min → −0.5 · over 10 min → −1\n' +
        '• Your internet very unstable → −0.5\n' +
        '• Problem confirmed by a monitor (e.g. too strict) → −1 each',
    );
    expect(c.report).toBe(
      'Did you submit this report on time?\n' + '• Submitted within 2 hours → 5\n' + '• Not submitted (sent automatically) → 3',
    );
  });

  it('other features', () => {
    expect(f.classScore).toBe(
      "Your score for this class only, out of 5. It's calculated from what the class system recorded. It may change after a monitor reviews your edits or disputes.",
    );
    expect(f.classPaid).toBe(
      "You are paid for this class if you attended, even if the student didn't come — as long as you waited at least 15 minutes. You are not paid if you were absent or left early.",
    );
    expect(f.deadline).toBe(
      "Submit this report within 2 hours after class. If you don't, it is sent automatically with the system's values and your 'Report on time' score drops to 3.",
    );
    expect(f.autoBadge).toBe(
      "Filled in automatically by the class system. You can change it if it's wrong — some changes need a reason.",
    );
    expect(f.lock).toBe("Recorded by the class system. This can't be changed.");
    expect(f.attendance).toBe(
      "Worked out automatically from when you and the student joined and left. Change it only if it's wrong, and choose a reason.",
    );
    expect(f.book).toBe(
      'Lesson and pages are taken from the book pages opened during class. If the system picked the wrong lesson, change it and choose a reason.',
    );
    expect(f.stoppedAt).toBe('Where you stopped today. The next class will start from here.');
    expect(f.matchesRecord).toBe('Your entry matches the pages opened during class, so no check is needed.');
    expect(f.monitorCheck).toBe('Your entry is different from the book record, so a monitor will check it.');
    expect(f.systemNoticed).toBe(
      'Things the class system detected during your class. Each one shows if it affected your score.',
    );
    expect(f.dispute).toBe(
      'Think the system got it wrong? Tell us why. A monitor will check it. The deduction stays until the monitor decides.',
    );
    expect(f.raiseConcern).toBe(
      'Report anything else that happened, like student behaviour, a parent issue or a technical problem. This does not change your score.',
    );
  });
});

describe('help texts follow the scoring config', () => {
  it('uses config numbers, not hard-coded ones', () => {
    const cfg = {
      ...scoringConfig,
      punctuality: { ...scoringConfig.punctuality, earlyFullMin: 7, midLeavePenalty: 0.75 },
      teaching: { ...scoringConfig.teaching, slowReplySeconds: 15, tabLeavePenalty: 0.5 },
      conduct: { ...scoringConfig.conduct, monitorConfirmedPenalty: 2 },
      report: { ...scoringConfig.report, deadlineHours: 3, autoSubmittedScore: 2 },
      noShow: { ...scoringConfig.noShow, waitMin: 20 },
    } as unknown as ScoringConfig;
    const c = componentHelp(cfg);
    const f = featureHelp(cfg);
    expect(c.punctuality).toContain('Joined 7+ min early → 5 · 0–7 min early → 4.5');
    expect(c.punctuality).toContain('→ −0.75 each time');
    expect(c.teaching).toContain('within 15 sec');
    expect(c.teaching).toContain('(after 1 time) → −0.5 each');
    expect(c.conduct).toContain('→ −2 each');
    expect(c.report).toContain('within 3 hours → 5');
    expect(f.deadline).toContain('within 3 hours after class');
    expect(f.deadline).toContain('drops to 2.');
    expect(f.classPaid).toContain('at least 20 minutes');
  });
});
