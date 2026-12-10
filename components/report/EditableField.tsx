'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, type ReactNode } from 'react';
import { AutoBadge, Chip } from '@/components/ui/Chip';
import { Select } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { InfoTip } from '@/components/ui/InfoTip';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import { helpTexts, type BookReview, type FieldId } from '@/lib/report';
import { useReport } from './ReportContext';

export type FieldState = 'auto' | 'edited' | 'locked';

/**
 * One visual pattern for every report value:
 * auto (Auto badge), edited (amber, "System said", Undo), locked (grey + lock),
 * plus an optional review chip and an inline reason picker.
 */
export function EditableField({
  id,
  label,
  state,
  systemText,
  onUndo,
  review,
  reviewText,
  pulse,
  reason,
  help,
  children,
  className,
}: {
  id: string;
  label: string;
  state: FieldState;
  systemText?: string;
  onUndo?: () => void;
  review?: BookReview;
  reviewText?: string;
  pulse?: number;
  reason?: ReactNode;
  /** Optional ⓘ help text shown after the label. */
  help?: { topic: string; text: string };
  children: ReactNode;
  className?: string;
}) {
  const { state: report, missing, readOnly } = useReport();
  const ref = useRef<HTMLDivElement>(null);
  const attention = report.attention?.field === id ? report.attention.key : null;
  const isMissing = missing.some((m) => m.field === id);

  useEffect(() => {
    if (attention === null || !ref.current) return;
    const el = ref.current;
    const t = window.setTimeout(() => {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.querySelector<HTMLElement>('[data-reason] select, [data-reason] textarea')?.focus({ preventScroll: true });
    }, 120);
    return () => window.clearTimeout(t);
  }, [attention]);

  const edited = state === 'edited';
  return (
    <div
      ref={ref}
      id={`field-${id}`}
      key={attention ?? undefined}
      className={cn(
        'rounded-xl p-2.5 transition-colors',
        edited ? 'bg-warn-bg/45 ring-1 ring-warn/30' : 'bg-transparent',
        attention !== null && isMissing && 'needs-attention',
        className,
      )}
    >
      <div key={pulse} className={cn('rounded-lg', pulse ? 'pulse-once' : '')}>
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-medium text-ink">{label}</span>
          {help ? <InfoTip topic={help.topic} text={help.text} /> : null}
          {state === 'auto' ? (
            <Tooltip wide align="auto" label="What is Auto?" content={helpTexts.features.autoBadge}>
              <AutoBadge />
            </Tooltip>
          ) : null}
          {state === 'locked' ? (
            <Tooltip wide align="auto" label={`${label} is locked`} content={helpTexts.features.lock}>
              <Icon name="lock" size={14} className="text-locked" />
            </Tooltip>
          ) : null}
          {edited ? (
            <Chip tone="warning" size="sm" icon="pencil">
              Edited
            </Chip>
          ) : null}
          {state === 'auto' && !readOnly ? (
            <Icon name="pencil" size={13} className="text-muted opacity-60" aria-hidden />
          ) : null}
        </div>
        {children}
        {edited && systemText ? (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span>System said: {systemText}</span>
            {onUndo && !readOnly ? (
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1 rounded font-medium text-accent hover:underline"
              >
                <Icon name="undo" size={12} /> Undo
              </button>
            ) : null}
          </p>
        ) : null}
      </div>

      {review ? (
        <div className="mt-2">
          <ReviewChip review={review} text={reviewText} />
        </div>
      ) : null}

      <AnimatePresence initial={false}>
        {reason ? (
          <motion.div
            data-reason
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-2">{reason}</div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function ReviewChip({ review, text }: { review: BookReview; text?: string }) {
  const help = helpTexts.features;
  if (review === 'auto_accepted')
    return (
      <span className="inline-flex items-center gap-1">
        <Chip tone="success" icon="check">
          Matches book record
        </Chip>
        <InfoTip topic="Matches book record" text={help.matchesRecord} />
      </span>
    );
  if (review === 'needs_review')
    return (
      <span className="inline-flex items-center gap-1">
        <Chip tone="warning" icon="hourglass">
          Will be checked by a monitor
        </Chip>
        <InfoTip topic="Will be checked by a monitor" text={help.monitorCheck} />
      </span>
    );
  if (review === 'mismatch')
    return (
      <span className="inline-flex items-center gap-1">
        <Chip tone="warning" icon="alert" wrap>
          {text ?? "Doesn't match the book record. Will be checked by a monitor"}
        </Chip>
        <InfoTip topic="Will be checked by a monitor" text={help.monitorCheck} />
      </span>
    );
  return null;
}

/** Inline required reason dropdown. */
export function ReasonPicker<T extends string>({
  field,
  label,
  value,
  options,
  onChange,
}: {
  field: FieldId;
  label: string;
  value: T | undefined;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  const { missing, readOnly } = useReport();
  const invalid = missing.some((m) => m.field === field) && !value;
  const id = `reason-${field}`;
  return (
    <div>
      <label htmlFor={id} className="mb-1 flex items-center gap-1 text-xs font-medium text-ink">
        {label} <span className="text-danger">*</span>
        <span className="sr-only">(required)</span>
      </label>
      <Select
        id={id}
        value={value ?? ''}
        invalid={invalid}
        disabled={readOnly}
        onChange={(e) => onChange(e.target.value as T)}
        aria-required="true"
      >
        <option value="" disabled>
          Pick a reason
        </option>
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </Select>
      {invalid ? <p className="mt-1 text-xs font-medium text-danger">A reason is needed before you submit.</p> : null}
    </div>
  );
}

/** A read-only fact recorded by the class system. */
export function LockedFact({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
      <span className="flex items-center gap-1.5 text-sm text-muted">
        <Tooltip wide align="auto" label={`${label} is locked`} content={helpTexts.features.lock}>
          <Icon name="lock" size={13} className="text-locked" />
        </Tooltip>
        {label}
      </span>
      <span className="text-right text-sm font-medium text-ink">
        {value}
        {hint ? <span className="block text-xs font-normal text-muted">{hint}</span> : null}
      </span>
    </div>
  );
}
