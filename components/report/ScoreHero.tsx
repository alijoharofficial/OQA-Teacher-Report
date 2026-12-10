'use client';

import { Icon } from '@/components/ui/Icon';
import { InfoTip } from '@/components/ui/InfoTip';
import { biggestDrop, componentLabels, helpTexts, scoreStanding, type ComponentId } from '@/lib/report';
import { ComponentBars } from './ComponentBars';
import { useReport } from './ReportContext';
import { ScoreRing } from './ScoreRing';

const toneText = { success: 'text-success', warning: 'text-warn-ink', danger: 'text-danger', muted: 'text-muted' };

/** Class score panel: ring with status label, slim component rows and the biggest drop. */
export function ScoreHero({ onExplain }: { onExplain: (component?: ComponentId) => void }) {
  const { score } = useReport();
  const drop = biggestDrop(score);
  const provisional = score.provisional && score.total !== null;
  const standing = scoreStanding(score.total);

  return (
    <section aria-labelledby="score-heading" className="rounded-card border border-line bg-card shadow-card">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="flex items-center gap-1.5">
          <h2 id="score-heading" className="font-serif text-lg font-semibold">
            This class score
          </h2>
          <InfoTip topic="This class score" text={helpTexts.features.classScore} />
        </div>
        <button
          type="button"
          onClick={() => onExplain()}
          className="inline-flex items-center gap-0.5 rounded-full px-2 py-1 text-[13px] font-medium text-accent transition hover:bg-accent-soft"
        >
          See why <Icon name="chevronDown" size={14} className="-rotate-90" />
        </button>
      </div>

      <div className="px-5 py-4">
        <div className="flex items-center gap-4">
          <ScoreRing value={score.total} size={116} />
          <div className="min-w-0">
            <p className={`text-sm font-semibold ${toneText[standing.tone]}`}>{standing.label}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {provisional
                ? 'Provisional. Final after a monitor checks your changes.'
                : score.total === null
                  ? score.notScoredReason
                  : 'Based on what the class system recorded.'}
            </p>
            {score.mode === 'no_class' ? (
              <p className="mt-1.5 text-xs text-muted">No class held: only Punctuality and Report count.</p>
            ) : null}
          </div>
        </div>

        {score.components.length ? (
          <div className="mt-4">
            <ComponentBars components={score.components} onOpen={onExplain} />
          </div>
        ) : score.mode === 'left_before_wait' ? (
          <p className="mt-4 rounded-lg bg-soft px-3 py-2.5 text-[13px] text-ink">{score.notScoredReason}</p>
        ) : null}

        {drop ? (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-danger-soft/50 px-3 py-2 text-[13px] text-ink">
            <Icon name="trend" size={15} className="mt-0.5 shrink-0 rotate-180 text-danger" />
            <span>
              <span className="font-medium">Biggest drop:</span> {drop.deduction.label.charAt(0).toLowerCase()}
              {drop.deduction.label.slice(1)}{' '}
              <span className="whitespace-nowrap font-medium text-danger">
                (−{Math.abs(drop.deduction.points).toFixed(1)} {componentLabels[drop.component]})
              </span>
            </span>
          </p>
        ) : score.total !== null && score.components.length ? (
          <p className="mt-3 flex items-center gap-2 rounded-lg bg-success-soft px-3 py-2 text-[13px] font-medium text-success">
            <Icon name="checkCircle" size={15} /> No deductions today.
          </p>
        ) : null}
      </div>
    </section>
  );
}
