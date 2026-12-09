'use client';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Modal } from '@/components/ui/Modal';
import { scoringConfig } from '@/lib/report';

const items: { icon: IconName; text: string }[] = [
  { icon: 'clock', text: 'Join at least 5 minutes before class.' },
  { icon: 'book', text: 'Show the book on screen during the lesson.' },
  { icon: 'hourglass', text: 'Stay for the full class time.' },
  {
    icon: 'user',
    text: `If the student doesn't join, wait at least ${scoringConfig.noShow.waitMin} minutes. You'll still be paid.`,
  },
  { icon: 'volume', text: 'Keep your surroundings quiet.' },
  { icon: 'camera', text: 'Camera is optional.' },
  { icon: 'shield', text: 'Never share or ask for phone numbers or social media accounts.' },
  {
    icon: 'send',
    text: `Review and submit this report within ${scoringConfig.report.deadlineHours} hours. Otherwise it is sent automatically with the system's values.`,
  },
];

export function InstructionsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} variant="drawer" title="Instructions" description="A quick checklist for every class.">
      <ol className="grid gap-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-3 rounded-xl bg-soft/70 px-3.5 py-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-accent shadow-sm">
              <Icon name={item.icon} size={16} />
            </span>
            <span className="pt-1 text-sm leading-relaxed text-ink">{item.text}</span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}
