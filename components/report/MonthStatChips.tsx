'use client';

import { Icon } from '@/components/ui/Icon';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import { deductionTier, monthWithToday, monthlyAverage, type MonthEntry } from '@/lib/report';
import { formatPkr } from '@/lib/report/time';
import { useReport } from './ReportContext';

function Sparkline({ entries }: { entries: MonthEntry[] }) {
  const pts = entries.slice(-10).map((e) => e.score);
  if (pts.length < 2) return null;
  const w = 72;
  const h = 24;
  const min = Math.min(3.5, ...pts);
  const max = 5;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, h - ((v - min) / (max - min)) * h] as const);
  const goal = h - ((4.5 - min) / (max - min)) * h;
  const last = xy[xy.length - 1]!;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="overflow-visible" aria-hidden>
      <line x1={0} x2={w} y1={goal} y2={goal} stroke="var(--border-strong)" strokeDasharray="3 3" />
      <polyline
        points={xy.map(([x, y]) => `${x},${y}`).join(' ')}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={last[0]} cy={last[1]} r={2.75} fill="var(--accent)" />
    </svg>
  );
}

function StatCard({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1 rounded-xl border border-line bg-soft/60 px-3.5 py-3', className)}>
      <span className="text-xs font-medium text-muted">{label}</span>
      {children}
    </div>
  );
}

export function MonthStatChips() {
  const { state, score } = useReport();
  const entries = monthWithToday(state.session, score);
  const avg = monthlyAverage(entries);
  const tier = avg === null ? null : deductionTier(avg);

  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      <StatCard label="This month">
        <span className="flex items-center justify-between gap-2">
          <span className="font-serif text-xl font-semibold tabular-nums">
            {avg?.toFixed(2) ?? 'N/A'} <span className="font-sans text-xs font-normal text-muted">avg</span>
          </span>
          <Sparkline entries={entries} />
        </span>
      </StatCard>

      <StatCard label="Deduction preview">
        {tier && tier.deductionPkr === 0 ? (
          <span className="flex items-center gap-1.5 text-sm font-semibold text-success">
            <Icon name="checkCircle" size={16} /> No deduction
          </span>
        ) : (
          <span className="text-sm leading-snug">
            <span className="font-semibold text-danger">
              −{formatPkr(tier?.deductionPkr ?? 0)}
              {tier?.removesStudent ? ' and a student removed' : ''}
            </span>
            <span className="block text-xs text-muted">
              Below {avg !== null && avg < 4 ? '4' : '4.5'} if the month ended now
            </span>
          </span>
        )}
      </StatCard>

      <StatCard label="Class paid">
        <span className="flex items-center gap-2">
          <span className={cn('flex items-center gap-1.5 text-sm font-semibold', score.paid ? 'text-success' : 'text-danger')}>
            <Icon name={score.paid ? 'checkCircle' : 'x'} size={16} />
            {score.paid ? 'Paid' : 'Not paid'}
          </span>
          <Tooltip
            label="Why this class is paid or not"
            content={
              <>
                {score.paid ? state.session.paidReason : score.notScoredReason ?? 'This class is not paid.'} Recorded by
                the class system.
              </>
            }
          >
            <Icon name="lock" size={14} className="text-locked" />
          </Tooltip>
        </span>
      </StatCard>
    </div>
  );
}
