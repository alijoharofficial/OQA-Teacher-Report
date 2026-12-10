'use client';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { monthToDate } from '@/lib/report';
import { formatPkr } from '@/lib/report/time';
import { useReport } from './ReportContext';

export function SubmitConfirmModal({
  open,
  onClose,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { score, changes, state } = useReport();
  const mtd = monthToDate(state.session, score);
  const rows: [string, string][] = [
    ['Score', score.total === null ? 'Not scored' : `${score.total.toFixed(2)} / 5${score.provisional ? ' (provisional)' : ''}`],
    ['Changes you made', String(changes.edits)],
    ['Disputes', String(changes.disputes)],
    ['Concerns raised', String(state.concerns.length)],
    ['Month-to-date average', mtd.average === null ? 'N/A' : `${mtd.average.toFixed(2)} (${mtd.tier?.tierLabel})`],
    ['Salary deduction if the month ended now', mtd.tier?.deductPKR ? `−${formatPkr(mtd.tier.deductPKR)}` : 'None'],
  ];
  const auto = changes.forReview === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Submit your report?"
      description="You can't edit it while the Admin Team is checking it."
      footer={
        <>
          <Button onClick={onClose}>Keep editing</Button>
          <Button variant="primary" onClick={onConfirm} data-autofocus>
            <Icon name="send" size={16} /> Submit report
          </Button>
        </>
      }
    >
      <dl className="divide-y divide-line rounded-xl border border-line">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 px-4 py-2.5 text-sm">
            <dt className="text-muted">{k}</dt>
            <dd className="font-medium tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <p
        className={
          auto
            ? 'mt-4 flex items-start gap-2 rounded-xl bg-success-soft px-3.5 py-3 text-sm text-success'
            : 'mt-4 flex items-start gap-2 rounded-xl bg-warn-bg px-3.5 py-3 text-sm text-warn-ink'
        }
      >
        <Icon name={auto ? 'checkCircle' : 'hourglass'} size={16} className="mt-0.5 shrink-0" />
        {auto
          ? 'Looks good. This will be approved automatically.'
          : `${changes.forReview} change${changes.forReview === 1 ? '' : 's'} will be checked by a monitor.`}
      </p>
    </Modal>
  );
}
