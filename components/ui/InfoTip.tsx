'use client';

import { Icon } from './Icon';
import { Tooltip } from './Tooltip';

/**
 * Small muted ⓘ that explains a feature. Hover (desktop), tap (mobile) or
 * keyboard focus opens it; Esc or an outside click closes it.
 */
export function InfoTip({
  topic,
  text,
  label,
  side = 'top',
}: {
  /** Used for the accessible name: "What is {topic}?". */
  topic: string;
  text: string;
  /** Overrides the accessible name. */
  label?: string;
  side?: 'top' | 'bottom';
}) {
  return (
    <Tooltip wide align="auto" side={side} label={label ?? `What is ${topic}?`} content={text}>
      <Icon name="info" size={13} className="text-muted/70 transition-colors hover:text-ink" />
    </Tooltip>
  );
}
