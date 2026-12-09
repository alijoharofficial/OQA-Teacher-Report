'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { Icon } from '@/components/ui/Icon';
import { componentLabels, ringTone, type ComponentId, type ComponentResult } from '@/lib/report';

const barColor = { success: 'bg-success', warning: 'bg-warn', danger: 'bg-danger', muted: 'bg-locked' };

/** Five weighted component bars; each opens the receipt for that component. */
export function ComponentBars({
  components,
  onOpen,
}: {
  components: ComponentResult[];
  onOpen: (id: ComponentId) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <ul className="flex flex-col gap-1" aria-label="Score by part">
      {components.map((c, i) => {
        const lost = c.deductions.length > 0;
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onOpen(c.id)}
              className="group w-full rounded-xl px-2 py-1.5 text-left transition hover:bg-soft"
              aria-label={`${componentLabels[c.id]}: ${c.score} out of 5, weight ${Math.round(c.weight * 100)}%. See why`}
            >
              <span className="flex items-baseline justify-between gap-2 text-sm">
                <span className="flex items-center gap-1.5 font-medium text-ink">
                  {componentLabels[c.id]}
                  <span className="text-xs font-normal text-muted">{Math.round(c.weight * 100)}%</span>
                </span>
                <span className="flex items-center gap-1 tabular-nums">
                  <span className={cn('font-semibold', lost ? 'text-ink' : 'text-success')}>{c.score.toFixed(1)}</span>
                  <Icon name="chevronDown" size={14} className="-rotate-90 text-muted transition group-hover:translate-x-0.5" />
                </span>
              </span>
              <span className="mt-1.5 block h-2 overflow-hidden rounded-full bg-soft">
                <motion.span
                  className={cn('block h-full rounded-full', barColor[ringTone(c.score)])}
                  initial={reduce ? false : { width: 0 }}
                  animate={{ width: `${(c.score / 5) * 100}%` }}
                  transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.15 + i * 0.06, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
