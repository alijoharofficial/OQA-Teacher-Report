'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Select, TextArea } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { componentLabels, disputeReasons, otherTextMax, type Dispute } from '@/lib/report';
import type { SignalRowData } from '@/lib/report/signals';
import { signed } from '@/lib/report/time';

export function DisputeModal({
  row: openRow,
  onClose,
  onSubmit,
}: {
  row: SignalRowData | null;
  onClose: () => void;
  onSubmit: (d: Dispute) => void;
}) {
  // Keep the last row so the body doesn't go blank while the modal animates out.
  const [row, setRow] = useState(openRow);
  if (openRow && openRow !== row) setRow(openRow);
  const [reason, setReason] = useState('');
  const [other, setOther] = useState('');

  useEffect(() => {
    setReason('');
    setOther('');
  }, [row?.id]);

  const valid = reason !== '' && (reason !== 'other' || other.trim().length > 0);
  const options = row ? disputeReasons[row.id] : [];

  return (
    <Modal
      open={!!openRow}
      onClose={onClose}
      size="sm"
      title="This isn't right"
      description="Tell us what really happened. A monitor will check it."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => onSubmit({ reason: reason === 'other' ? 'Other' : reason, otherText: reason === 'other' ? other.trim() : undefined })}
          >
            Submit dispute
          </Button>
        </>
      }
    >
      {row ? (
        <div className="grid gap-4">
          <div className="flex items-center justify-between gap-3 rounded-xl bg-soft px-4 py-3">
            <div>
              <p className="text-sm font-medium text-ink">{row.label}</p>
              <p className="text-sm text-muted">{row.value}</p>
            </div>
            <span className="text-sm font-semibold text-danger">
              {signed(row.impact)} {row.component ? componentLabels[row.component] : ''}
            </span>
          </div>

          <div>
            <label htmlFor="dispute-reason" className="mb-1 block text-sm font-medium text-ink">
              What happened?
            </label>
            <Select id="dispute-reason" value={reason} onChange={(e) => setReason(e.target.value)} data-autofocus>
              <option value="" disabled>
                Pick a reason
              </option>
              {options.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
              <option value="other">Other</option>
            </Select>
          </div>

          {reason === 'other' ? (
            <TextArea label="Short reason" value={other} onChange={setOther} max={otherTextMax} rows={2} placeholder="In a few words" />
          ) : null}

          <p className="flex items-start gap-2 rounded-xl bg-warn-bg px-3.5 py-3 text-sm text-warn-ink">
            <Icon name="info" size={16} className="mt-0.5 shrink-0" />
            The deduction stays in your score until a monitor decides.
          </p>
        </div>
      ) : null}
    </Modal>
  );
}
