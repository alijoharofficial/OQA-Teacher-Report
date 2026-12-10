'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import {
  deductionHeadline,
  deductionHint,
  deductionTone,
  monthToDate,
  monthWithToday,
  ringTone,
  safeThreshold,
  type MonthEntry,
} from '@/lib/report';
import { formatPkr } from '@/lib/report/time';
import { useReport } from './ReportContext';

function Sparkline({ entries }: { entries: MonthEntry[] }) {
  const pts = entries.filter((e) => e.score !== null).slice(-10).map((e) => e.score as number);
  if (pts.length < 2) return null;
  const w = 56;
  const h = 18;
  const min = Math.min(2, ...pts);
  const max = 5;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * w, h - ((v - min) / (max - min)) * h] as const);
  const goal = h - ((safeThreshold() - min) / (max - min)) * h;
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

const toneText = { success: 'text-success', warning: 'text-warn-ink', danger: 'text-danger', muted: 'text-muted' };
const toneBox = {
  success: 'bg-success-soft border-success/20',
  warning: 'bg-warn-bg border-warn/30',
  danger: 'bg-danger-soft border-danger/20',
};

/** Month-to-date average and the salary deduction it would cause, including today's provisional score. */
export function MonthStatChips() {
  const { state, score } = useReport();
  const reduce = useReducedMotion();
  const entries = monthWithToday(state.session, score);
  const mtd = monthToDate(state.session, score);
  const tone = deductionTone(mtd.tier);
  const hint = deductionHint(mtd.tier);
  const leave = mtd.leave;

  return (
    <dl className="divide-y divide-line">
      <Row label="This month">
        <Sparkline entries={entries} />
        <span className={cn('font-semibold tabular-nums', toneText[ringTone(mtd.average)])}>
          {mtd.average?.toFixed(2) ?? 'N/A'}
        </span>
        <span className="text-muted">avg</span>
      </Row>

      <div className="py-2.5">
        <dt className="mb-1.5 text-[13px] text-muted">Deduction preview</dt>
        <dd aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mtd.tier?.deductPKR ?? 'none'}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className={cn('rounded-lg border px-3 py-2 transition-colors duration-300', toneBox[tone])}
            >
              <p className={cn('flex items-center gap-1.5 text-[13px] font-semibold', toneText[tone])}>
                <Icon name={tone === 'success' ? 'checkCircle' : 'wallet'} size={14} className="shrink-0" />
                {deductionHeadline(mtd.tier)}
              </p>
              {hint ? <p className="mt-0.5 pl-5 text-xs text-ink/75">{hint}</p> : null}
            </motion.div>
          </AnimatePresence>
        </dd>
      </div>

      {leave.deductPKR > 0 || leave.reassigned ? (
        <>
          <Row label={`Leave days (${leave.days})`}>
            <span className="font-semibold text-danger">
              {leave.deductPKR ? `−${formatPkr(leave.deductPKR)}` : ''}
              {leave.reassigned ? `${leave.deductPKR ? ' + ' : ''}students reassigned` : ''}
            </span>
          </Row>
          <Row label="Total if the month ended now">
            <span className="font-semibold text-danger">−{formatPkr(mtd.totalPKR)}</span>
          </Row>
        </>
      ) : null}
    </dl>
  );
}
