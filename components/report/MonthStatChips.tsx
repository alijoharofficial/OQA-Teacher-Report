'use client';

import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Tooltip } from '@/components/ui/Tooltip';
import { deductionTier, monthWithToday, monthlyAverage, type MonthEntry } from '@/lib/report';
import { formatPkr } from '@/lib/report/time';
import { useReport } from './ReportContext';

function Sparkline({ entries }: { entries: MonthEntry[] }) {
  const pts = entries.slice(-10).map((e) => e.score);
  if (pts.length < 2) return null;
  const w = 56;
  const h = 18;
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
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={last[0]} cy={last[1]} r={2.25} fill="var(--accent)" />
    </svg>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <dt className="text-[13px] text-muted">{label}</dt>
      <dd className="flex items-center gap-2 text-right text-[13px]">{children}</dd>
    </div>
  );
}

/** Month average and deduction preview as compact rows. */
export function MonthStatChips() {
  const { state, score } = useReport();
  const entries = monthWithToday(state.session, score);
  const avg = monthlyAverage(entries);
  const tier = avg === null ? null : deductionTier(avg);

  return (
    <dl className="divide-y divide-line">
      <Row label="This month">
        <Sparkline entries={entries} />
        <span className="font-semibold tabular-nums text-ink">{avg?.toFixed(2) ?? 'N/A'}</span>
        <span className="text-muted">avg</span>
      </Row>
      <Row label="Deduction preview">
        {tier && tier.deductionPkr === 0 ? (
          <span className="flex items-center gap-1 font-semibold text-success">
            <Icon name="checkCircle" size={14} /> None
          </span>
        ) : (
          <Tooltip
            align="end"
            label="About the deduction preview"
            content={`Your month average is below ${avg !== null && avg < 4 ? '4' : '4.5'}. This applies only if the month ended now.`}
          >
            <span className="font-semibold text-danger">
              −{formatPkr(tier?.deductionPkr ?? 0)}
              {tier?.removesStudent ? ' + student removed' : ''}
            </span>
          </Tooltip>
        )}
      </Row>
    </dl>
  );
}
