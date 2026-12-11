'use client';

import type { ReactNode } from 'react';
import { Icon } from '@/components/ui/Icon';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import { InfoTip } from '@/components/ui/InfoTip';
import { classMinutes, firstJoin, gaps, helpTexts, lastLeave, type Span } from '@/lib/report';
import { clockAt } from '@/lib/report/time';
import { AttendanceField } from './AttendanceField';
import { useReport } from './ReportContext';

function Fact({
  label,
  value,
  hint,
  tone,
  help,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: 'danger' | 'success';
  help?: string;
}) {
  return (
    <div className="min-w-0 px-4 py-3 lg:border-l lg:border-line">
      <dt className="flex items-center gap-1 text-xs text-muted">
        <Tooltip wide align="auto" label={`${label} is locked`} content={helpTexts.features.lock}>
          <Icon name="lock" size={11} className="text-locked" />
        </Tooltip>
        {label}
        {help ? <InfoTip topic={label} text={help} /> : null}
      </dt>
      <dd className="mt-1 text-sm font-semibold tabular-nums text-ink">{value}</dd>
      {hint ? (
        <dd className={cn('text-xs', tone === 'danger' ? 'text-danger' : tone === 'success' ? 'text-success' : 'text-muted')}>
          {hint}
        </dd>
      ) : null}
    </div>
  );
}

/** Compact summary of the session: attendance (editable) plus locked facts. */
export function SessionStrip() {
  const { state, score } = useReport();
  const s = state.session;
  const tz = s.teacher.timezone;
  const at = (m: number) => clockAt(s.schedule.startAt, m, tz);
  const range = (spans: Span[]) => {
    const a = firstJoin(spans);
    const b = lastLeave(spans);
    return a === null || b === null ? 'Didn’t join' : `${at(a).replace(/\s?[AP]M$/, '')}–${at(b)}`;
  };
  const rel = (spans: Span[]) => {
    const m = firstJoin(spans);
    if (m === null) return undefined;
    if (Math.abs(m) < 1) return { text: 'Joined on time', tone: 'success' as const };
    const r = Math.round(m);
    return r < 0
      ? { text: `Joined ${-r} min early`, tone: 'success' as const }
      : { text: `Joined ${r} min late`, tone: 'danger' as const };
  };
  const you = rel(s.connections.teacher);
  const student = rel(s.connections.student);
  const leaves = gaps(s.connections.teacher).length + gaps(s.connections.student).length;

  return (
    <section aria-label="Session summary" className="rounded-card border border-line bg-card shadow-card">
      <dl className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-[minmax(17rem,1.6fr)_repeat(4,minmax(0,1fr))]">
        <div className="col-span-2 border-b border-line px-2 py-1.5 sm:col-span-4 lg:col-span-1 lg:border-b-0">
          <AttendanceField />
        </div>
        <Fact label="You in class" value={range(s.connections.teacher)} hint={you?.text} tone={you?.tone} />
        <Fact label="Student in class" value={range(s.connections.student)} hint={student?.text} tone={student?.tone === 'danger' ? undefined : student?.tone} />
        <Fact
          label="Together"
          value={`${classMinutes(s)} min`}
          hint={leaves ? `${leaves} leave${leaves > 1 ? 's' : ''} and rejoin${leaves > 1 ? 's' : ''}` : 'No leaves'}
        />
        <Fact
          label="Class paid"
          help={helpTexts.features.classPaid}
          hint={score.paid ? s.paidReason.replace(/, so it is (still )?paid\.$/, '.') : score.notScoredReason ? 'See score panel' : undefined}
          value={
            <span className={cn('inline-flex items-center gap-1', score.paid ? 'text-success' : 'text-danger')}>
              <Icon name={score.paid ? 'checkCircle' : 'x'} size={14} />
              {score.paid ? 'Paid' : 'Not paid'}
            </span>
          }
        />
      </dl>
    </section>
  );
}
