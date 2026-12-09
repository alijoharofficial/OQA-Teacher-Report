'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Select, TextArea } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { concernLabels, type Concern, type ConcernCategory } from '@/lib/report';

const MAX = 500;

export function RaiseConcernModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (c: Omit<Concern, 'id'>) => void;
}) {
  const [category, setCategory] = useState<ConcernCategory | ''>('');
  const [text, setText] = useState('');
  const [urgent, setUrgent] = useState(false);

  useEffect(() => {
    if (open) {
      setCategory('');
      setText('');
      setUrgent(false);
    }
  }, [open]);

  const valid = category !== '' && text.trim().length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Raise a concern"
      description="For anything not covered in this report. It goes to the Admin Team and does not change your score."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            disabled={!valid}
            onClick={() => valid && onSubmit({ category, text: text.trim(), urgent })}
          >
            <Icon name="send" size={16} /> Send concern
          </Button>
        </>
      }
    >
      <div className="grid gap-4">
        <div>
          <label htmlFor="concern-category" className="mb-1 block text-sm font-medium">
            What is it about?
          </label>
          <Select
            id="concern-category"
            data-autofocus
            value={category}
            onChange={(e) => setCategory(e.target.value as ConcernCategory)}
          >
            <option value="" disabled>
              Pick a category
            </option>
            {(Object.keys(concernLabels) as ConcernCategory[]).map((k) => (
              <option key={k} value={k}>
                {concernLabels[k]}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="concern-text" className="mb-1 block text-sm font-medium">
            What happened?
          </label>
          <TextArea id="concern-text" label="What happened" value={text} onChange={setText} max={MAX} rows={5} />
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={urgent}
            onChange={(e) => setUrgent(e.target.checked)}
            className="h-5 w-5 rounded border-line-strong accent-[var(--danger)]"
          />
          This is urgent
        </label>
        {category === 'safeguarding' ? (
          <p className="flex items-start gap-2 rounded-xl bg-danger-soft px-3.5 py-3 text-sm text-danger">
            <Icon name="shield" size={16} className="mt-0.5 shrink-0" />
            Safeguarding concerns go straight to the Admin Team. If a child is in danger right now, also contact them
            directly.
          </p>
        ) : null}
      </div>
    </Modal>
  );
}
