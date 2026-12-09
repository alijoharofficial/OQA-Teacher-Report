'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Chip } from '@/components/ui/Chip';
import { Icon, type IconName } from '@/components/ui/Icon';
import { cn } from '@/lib/cn';
import { componentLabels, deriveSignals, scoringConfig, type SignalId } from '@/lib/report';
import { signed } from '@/lib/report/time';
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
        'flex flex-wrap items-center gap-x-3 gap-y-2 border-l-4 px-4 py-3.5 sm:flex-nowrap',
        deducts ? 'border-l-danger/60 bg-danger-soft/30' : 'border-l-transparent',
      )}
    >
      <span
        className={cn(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
          deducts ? 'bg-danger-soft text-danger' : 'bg-soft text-muted',
        )}
      >
        <Icon name={icons[row.id]} size={17} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink">{row.label}</span>
        <span className="block text-sm text-muted">{row.value}</span>
      </span>

      <span className="flex w-full flex-wrap items-center gap-2 pl-12 sm:w-auto sm:justify-end sm:pl-0">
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
            className="inline-flex h-9 items-center rounded-full border border-line-strong px-3 text-xs font-medium text-ink transition hover:-translate-y-px hover:bg-soft"
          >
            This isn&apos;t right
          </button>
        ) : null}
      </span>
    </motion.li>
  );
}

export function SignalList({ onDispute }: { onDispute: (row: SignalRowData) => void }) {
  const { state, score } = useReport();
  const rows = deriveSignals(state.session, score, state.disputes, scoringConfig);

  if (!rows.length)
    return (
      <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-card px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-soft text-muted">
          <Icon name="checkCircle" size={26} />
        </span>
        <p className="mt-4 font-serif text-lg font-semibold">Nothing to check here</p>
        <p className="mt-1 max-w-sm text-sm text-muted">
          No lesson was held, so teaching signals don&apos;t count today.
        </p>
      </div>
    );

  return (
    <section className="overflow-hidden rounded-card border border-line bg-card shadow-card" aria-labelledby="signals-heading">
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <h3 id="signals-heading" className="font-serif text-lg font-semibold">
          What the system noticed
        </h3>
        <p className="mt-0.5 text-sm text-muted">
          Biggest impact first. If something is wrong, tell us. The deduction stays until a monitor decides.
        </p>
      </div>
      <ul className="divide-y divide-line">
        {rows.map((row, i) => (
          <SignalRow key={row.id} row={row} index={i} onDispute={onDispute} />
        ))}
      </ul>
    </section>
  );
}
