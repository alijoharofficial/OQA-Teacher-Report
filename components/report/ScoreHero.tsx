'use client';

import { Icon } from '@/components/ui/Icon';
import { biggestDrop, componentLabels, type ComponentId } from '@/lib/report';
import { ComponentBars } from './ComponentBars';
import { MonthStatChips } from './MonthStatChips';
import { useReport } from './ReportContext';
import { ScoreRing } from './ScoreRing';

export function ScoreHero({ onExplain }: { onExplain: (component?: ComponentId) => void }) {
  const { score } = useReport();
  const drop = biggestDrop(score);
  const provisional = score.provisional && score.total !== null;

  return (
    <section aria-labelledby="score-heading" className="rounded-card border border-line bg-card p-4 shadow-card sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="score-heading" className="font-serif text-xl font-semibold">
          Your score today
        </h2>
        <button
          type="button"
          onClick={() => onExplain()}
          className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium text-accent transition hover:bg-accent-soft"
        >
          See why <Icon name="chevronDown" size={14} className="-rotate-90" />
        </button>
      </div>

      <div className="grid items-center gap-6 md:grid-cols-[auto_1fr] md:gap-10">
        <ScoreRing
          value={score.total}
          label={provisional ? 'Provisional, final after review' : undefined}
        />
        {score.components.length ? (
          <ComponentBars components={score.components} onOpen={onExplain} />
        ) : (
          <div className="rounded-xl bg-soft p-4 text-sm leading-relaxed text-ink">
            <p className="flex items-start gap-2">
              <Icon name="info" className="mt-0.5 shrink-0 text-accent" />
              {score.notScoredReason}
            </p>
          </div>
        )}
      </div>

      {score.mode === 'no_class' ? (
        <p className="mt-4 rounded-xl bg-soft px-3.5 py-2.5 text-sm text-ink">
          No class was held, so only Punctuality (70%) and Report on time (30%) count today.
        </p>
      ) : null}

      <div className="mt-5">
        <MonthStatChips />
      </div>

      {drop ? (
        <p className="mt-4 flex items-start gap-2 text-sm text-ink">
          <Icon name="trend" size={16} className="mt-0.5 shrink-0 rotate-180 text-danger" />
          <span>
            <span className="font-medium">Biggest drop today:</span> {drop.deduction.label.charAt(0).toLowerCase()}
            {drop.deduction.label.slice(1)}{' '}
            <span className="whitespace-nowrap font-medium text-danger">
              (−{Math.abs(drop.deduction.points).toFixed(1)} {componentLabels[drop.component]})
            </span>
          </span>
        </p>
      ) : score.total !== null && score.components.length ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-medium text-success">
          <Icon name="checkCircle" size={16} /> No deductions today. Well done.
        </p>
      ) : null}
    </section>
  );
}
