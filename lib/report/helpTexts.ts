import { scoringConfig, type ScoringConfig } from './config';
import type { ComponentId } from './types';

/**
 * Every ⓘ help text on the report page, in one place. Edit the wording here;
 * all numbers come from scoringConfig so the texts stay in step with the rules.
 * Line breaks ("\n") are kept when the text is shown.
 */

const n = (v: number) => String(Number(v.toFixed(2)));
const minus = (v: number) => `−${n(v)}`;
const share = (v: number) => (v === 0.5 ? 'half' : `${Math.round(v * 100)}%`);

export function componentHelp(config: ScoringConfig = scoringConfig): Record<ComponentId, string> {
  const p = config.punctuality;
  const t = config.teaching;
  const cu = config.curriculum;
  const co = config.conduct;
  const r = config.report;
  const late = p.lateBands
    .map((b, i) => `${i === 0 ? 1 : p.lateBands[i - 1]!.maxLate + 1}–${b.maxLate} min late → ${n(b.score)}`)
    .join(' · ');

  return {
    punctuality: [
      'Did you join on time and stay for the full class?',
      `• Joined ${p.earlyFullMin}+ min early → ${config.componentMax} · 0–${p.earlyFullMin} min early → ${n(p.earlyPartialScore)}`,
      `• ${late}`,
      `• Over ${p.absentAfterLateMin} min late → marked absent`,
      `• Leaving the class for more than ${p.midLeaveMinMinutes} min → ${minus(p.midLeavePenalty)} each time`,
    ].join('\n'),
    teaching: [
      'Were you actively teaching?',
      `• You speak too little (under ${t.speakingLowPct}% of the class) → ${minus(t.speakingLowPenalty)}, under ${t.speakingVeryLowPct}% → ${minus(t.speakingVeryLowPenalty)}`,
      `• Nobody speaks for ${t.silenceMin}+ min → ${minus(t.silencePenalty)} · ${t.silenceLongMin}+ min → ${minus(t.silenceLongPenalty)}`,
      `• Not replying to the student within ${t.slowReplySeconds} sec (after ${t.slowRepliesFree} times) → ${minus(t.slowReplyPenalty)} each`,
      `• Book not on screen for ${share(t.bookShownMinShare)} the class → ${minus(t.bookShownPenalty)}`,
      `• Leaving the class tab (after ${t.tabLeavesFree} time) → ${minus(t.tabLeavePenalty)} each`,
      'Camera off does NOT reduce your score.',
    ].join('\n'),
    curriculum: [
      'Did you teach and mark the right lesson?',
      `• Lesson matches the book record → ${config.componentMax}`,
      `• You changed the lesson and the book record agrees → ${config.componentMax}`,
      `• Doesn't match → ${cu.mismatchProvisionalScore} until a monitor checks`,
      `• Add-on book skipped when it was due → ${minus(cu.addonSkippedPenalty)}`,
    ].join('\n'),
    conduct: [
      'Was the class calm and professional?',
      `• Background noise on your side ${co.noiseLowMin}–${co.noiseHighMin} min → ${minus(co.noiseLowPenalty)} · over ${co.noiseHighMin} min → ${minus(co.noiseHighPenalty)}`,
      `• Your internet very unstable → ${minus(co.connectionRedPenalty)}`,
      `• Problem confirmed by a monitor (e.g. too strict) → ${minus(co.monitorConfirmedPenalty)} each`,
    ].join('\n'),
    report: [
      'Did you submit this report on time?',
      `• Submitted within ${r.deadlineHours} hours → ${r.onTimeScore}`,
      `• Not submitted (sent automatically) → ${r.autoSubmittedScore}`,
    ].join('\n'),
  };
}

export function featureHelp(config: ScoringConfig = scoringConfig) {
  return {
    classScore: `Your score for this class only, out of ${config.componentMax}. It's calculated from what the class system recorded. It may change after a monitor reviews your edits or disputes.`,
    classPaid: `You are paid for this class if you attended, even if the student didn't come — as long as you waited at least ${config.noShow.waitMin} minutes. You are not paid if you were absent or left early.`,
    deadline: `Submit this report within ${config.report.deadlineHours} hours after class. If you don't, it is sent automatically with the system's values and your 'Report on time' score drops to ${config.report.autoSubmittedScore}.`,
    autoBadge: 'Filled in automatically by the class system. You can change it if it\'s wrong — some changes need a reason.',
    lock: "Recorded by the class system. This can't be changed.",
    attendance:
      'Worked out automatically from when you and the student joined and left. Change it only if it\'s wrong, and choose a reason.',
    book: 'Lesson and pages are taken from the book pages opened during class. If the system picked the wrong lesson, change it and choose a reason.',
    stoppedAt: 'Where you stopped today. The next class will start from here.',
    matchesRecord: 'Your entry matches the pages opened during class, so no check is needed.',
    monitorCheck: 'Your entry is different from the book record, so a monitor will check it.',
    systemNoticed: 'Things the class system detected during your class. Each one shows if it affected your score.',
    dispute: 'Think the system got it wrong? Tell us why. A monitor will check it. The deduction stays until the monitor decides.',
    raiseConcern:
      'Report anything else that happened, like student behaviour, a parent issue or a technical problem. This does not change your score.',
  };
}

export type FeatureHelp = ReturnType<typeof featureHelp>;

/** Default texts, built once from the live config. */
export const helpTexts = { components: componentHelp(), features: featureHelp() };
