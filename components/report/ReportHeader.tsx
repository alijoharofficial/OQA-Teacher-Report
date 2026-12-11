'use client';

import { Button } from '@/components/ui/Button';
import { Chip, type ChipTone } from '@/components/ui/Chip';
import { Icon } from '@/components/ui/Icon';
import { InfoTip } from '@/components/ui/InfoTip';
import { helpTexts, statusLabels, type ReportStatus } from '@/lib/report';
import { clockRange, dayLabel } from '@/lib/report/time';
import { DeadlineChip } from './DeadlineChip';
import { useReport } from './ReportContext';

const statusTone: Record<ReportStatus, ChipTone> = {
  draft: 'neutral',
  submitted: 'success',
  under_review: 'warning',
  approved: 'success',
  auto_submitted: 'warning',
};

export interface HeaderActions {
  onInstructions: () => void;
  onRules: () => void;
  onConcern: () => void;
  onSubmit: () => void;
}

export function ReportHeader({ now, actions }: { now: number; actions: HeaderActions }) {
  const { state, readOnly } = useReport();
  const { session, status, concerns } = state;
  const tz = session.teacher.timezone;

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur supports-[backdrop-filter]:bg-page/75">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6 sm:py-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Lesson report</p>
          <h1 className="truncate font-serif text-lg font-semibold leading-tight sm:text-2xl">
            {session.student.name}
            <span className="font-sans text-sm font-normal text-muted sm:text-base"> · {session.student.level}</span>
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            {dayLabel(session.schedule.startAt, tz)} · {clockRange(session.schedule.startAt, session.schedule.durationMin, tz)}{' '}
            <span className="whitespace-nowrap">(your time)</span>
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={actions.onInstructions} aria-label="Instructions">
            <Icon name="info" size={20} />
          </Button>
          <Button variant="ghost" size="icon" onClick={actions.onRules} aria-label="How scoring works">
            <Icon name="help" size={20} />
          </Button>
          <span className="hidden items-center gap-2 pl-1 sm:inline-flex">
            <Button variant="secondary" onClick={actions.onConcern}>
              <Icon name="flag" size={16} /> Raise concern
            </Button>
            <InfoTip topic="Raise concern" side="bottom" text={helpTexts.features.raiseConcern} />
            {!readOnly ? (
              <Button variant="primary" onClick={actions.onSubmit}>
                <Icon name="send" size={16} /> Submit report
              </Button>
            ) : null}
          </span>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2" aria-label="Report status">
          <Chip tone={statusTone[status]} icon={readOnly ? 'lock' : 'pencil'}>
            {statusLabels[status]}
          </Chip>
          {!readOnly ? (
            <span className="inline-flex items-center gap-1">
              <DeadlineChip deadlineAt={session.deadlineAt} now={now} />
              <InfoTip topic="the submit deadline" side="bottom" text={helpTexts.features.deadline} />
            </span>
          ) : null}
          {concerns.length ? (
            <Chip tone="accent" icon="flag">
              {concerns.length} concern{concerns.length > 1 ? 's' : ''} raised
            </Chip>
          ) : null}
        </div>
      </div>
    </header>
  );
}

/** Sticky bottom actions on phones. */
export function MobileActionBar({ actions }: { actions: HeaderActions }) {
  const { readOnly } = useReport();
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
      <div className="flex items-center gap-2">
        <InfoTip topic="Raise concern" text={helpTexts.features.raiseConcern} />
        <Button variant="secondary" className="flex-1 justify-center" onClick={actions.onConcern}>
          <Icon name="flag" size={16} /> Raise concern
        </Button>
        {!readOnly ? (
          <Button variant="primary" className="flex-1 justify-center" onClick={actions.onSubmit}>
            <Icon name="send" size={16} /> Submit report
          </Button>
        ) : null}
      </div>
    </div>
  );
}
