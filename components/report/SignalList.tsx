'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Chip } from '@/components/ui/Chip';
import { Icon, type IconName } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { InfoTip } from '@/components/ui/InfoTip';
import { componentLabels, deriveSignals, helpTexts, scoringConfig, type SignalId } from '@/lib/report';
import { signed } from '@/lib/report/time';
import { SectionHeading } from './Card';
import { useReport } from './ReportContext';
import type { SignalRowData } from '@/lib/report/signals';

const icons: Record<SignalId, IconName> = {
  teacher_connection: 'wifi',
  student_connection: 'wifi',
  book_shown: 'book',
  speaking: 'mic',
  silences: 'pause',
  slow_replies: 'chat',
  noise: 'volume',
  tab_leaves: 'tab',
  tired_signs: 'moon',
  camera: 'camera',
};

function SignalRow({ row, index, onDispute }: { row: SignalRowData; index: number; onDispute: (row: SignalRowData) => void }) {
  const { dispatch, readOnly, state } = useReport();
  const reduce = useReducedMotion();
  const deducts = row.impact < 0;
  const pulse = state.pulses[`signal-${row.id}`];

  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: reduce ? 0 : index * 0.04, duration: 0.25 }}
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-2 border-l-[3px] px-4 py-2.5 sm:flex-nowrap',
        deducts ? 'border-l-danger/60 bg-danger-soft/30' : 'border-l-transparent',
      )}
    >
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          deducts ? 'bg-danger-soft text-danger' : 'bg-soft text-muted',
        )}
      >
        <Icon name={icons[row.id]} size={15} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col sm:flex-row sm:items-baseline sm:gap-3">
        <span className="text-sm font-medium text-ink sm:w-52 sm:shrink-0">{row.label}</span>
        <span className="text-sm tabular-nums text-muted">{row.value}</span>
      </span>

      <span
        className={cn(
          'flex flex-wrap items-center gap-2',
          row.disputable || row.disputed ? 'w-full pl-11 sm:ml-auto sm:w-auto sm:justify-end sm:pl-0' : 'ml-auto justify-end',
        )}
      >
        {row.note ? (
          <Chip tone="neutral">{row.note}</Chip>
        ) : deducts ? (
          <Chip tone="danger">
            {signed(row.impact)} {row.component ? componentLabels[row.component] : ''}
          </Chip>
        ) : (
          <Chip tone="success" icon="check">
            No effect
          </Chip>
        )}

        {row.disputed ? (
          <span key={pulse} className={cn('inline-flex items-center gap-2 rounded-full', pulse ? 'pulse-once' : '')}>
            <Chip tone="warning" icon="hourglass">
              Disputed, under review
            </Chip>
            {!readOnly ? (
              <button
                type="button"
                onClick={() => dispatch({ type: 'undoDispute', signal: row.id })}
                className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
              >
                <Icon name="undo" size={12} /> Undo
              </button>
            ) : null}
          </span>
        ) : row.disputable && !readOnly ? (
          <button
            type="button"
            onClick={() => onDispute(row)}
            className="inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-xs font-medium text-ink transition hover:-translate-y-px hover:bg-soft"
          >
            This isn&apos;t right
          </button>
        ) : null}
        {row.disputable && !row.disputed && !readOnly ? (
          <InfoTip topic="This isn't right" label="What does “This isn't right” do?" text={helpTexts.features.dispute} />
        ) : null}
      </span>
    </motion.li>
  );
}

export function SignalList({ onDispute }: { onDispute: (row: SignalRowData) => void }) {
  const { state, score } = useReport();
  const rows = deriveSignals(state.session, score, state.disputes, scoringConfig);
  const deducting = rows.filter((r) => r.impact < 0);

  return (
    <section aria-labelledby="signals-heading">
      <SectionHeading
        id="signals-heading"
        title="What the system noticed"
        help={{ topic: 'What the system noticed', text: helpTexts.features.systemNoticed }}
        subtitle="Biggest impact first. If something is wrong, tell us. Deductions stay until a monitor decides."
        meta={
          rows.length ? (
            deducting.length ? (
              <span className="font-medium text-danger">
                {deducting.length} deduction{deducting.length > 1 ? 's' : ''}
              </span>
            ) : (
              <span className="font-medium text-success">No deductions</span>
            )
          ) : null
        }
      />
      {rows.length ? (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card shadow-card">
          {rows.map((row, i) => (
            <SignalRow key={row.id} row={row} index={i} onDispute={onDispute} />
          ))}
        </ul>
      ) : (
        <div className="flex items-center gap-4 rounded-card border border-dashed border-line-strong bg-card px-5 py-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft text-muted">
            <Icon name="checkCircle" size={20} />
          </span>
          <div>
            <p className="font-medium text-ink">Nothing to check here</p>
            <p className="text-sm text-muted">No lesson was held, so teaching signals don&apos;t count today.</p>
          </div>
        </div>
      )}
    </section>
  );
}
