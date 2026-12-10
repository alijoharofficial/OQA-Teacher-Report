'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Tooltip on hover, keyboard focus or tap. The trigger is a real button so it
 * is reachable by keyboard; the text is linked with aria-describedby.
 */
export function Tooltip({
  content,
  children,
  label,
  className,
  side = 'top',
  align = 'center',
  wide = false,
}: {
  content: ReactNode;
  children: ReactNode;
  /** Accessible name for the trigger when children are only an icon. */
  label?: string;
  className?: string;
  side?: 'top' | 'bottom';
  /** Use 'end' for triggers near the right edge so the tip stays on screen. */
  /** 'auto' picks start, center or end on open so the tip stays inside the screen. */
  align?: 'center' | 'start' | 'end' | 'auto';
  /** Help-text style: up to 280px wide, keeps line breaks, left-aligned. */
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  /** For align="auto": left offset (px) from the trigger that keeps the tip on screen. */
  const [autoLeft, setAutoLeft] = useState<number | null>(null);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (!open) {
      setAutoLeft(null);
      return;
    }
    if (align !== 'auto' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const w = Math.min(bubble.current?.offsetWidth || 280, window.innerWidth - 16);
    const centred = r.left + r.width / 2 - w / 2;
    const left = Math.min(Math.max(centred, 8), window.innerWidth - 8 - w);
    setAutoLeft(left - r.left);
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <span
      ref={ref}
      className={cn('relative inline-flex', className)}
      // Hover only for a real mouse: after a tap, browsers fire a synthetic mouseleave that would close it.
      onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={open ? id : undefined}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        // Open on tap/click (not toggle): a tap also focuses, which already opened it.
        onClick={() => setOpen(true)}
        className="inline-flex items-center rounded-md"
      >
        {children}
      </button>
      <span
        ref={bubble}
        // Parked far left until measured, so it never widens the page (which would skew the measurement).
        style={align === 'auto' ? { left: autoLeft ?? -10000 } : undefined}
        id={id}
        role="tooltip"
        className={cn(
          'pointer-events-none absolute z-40 w-max rounded-lg bg-ink px-2.5 py-1.5 text-xs font-normal leading-snug text-white shadow-pop',
          wide ? 'max-w-[min(280px,calc(100vw-16px))] whitespace-pre-line py-2 text-left normal-case tracking-normal' : 'max-w-[16rem]',
          side === 'top' ? 'bottom-full mb-2' : 'top-full mt-2',
          align === 'auto'
            ? null
            : align === 'end'
              ? 'right-0'
              : align === 'start'
                ? 'left-0'
                : 'left-1/2 -translate-x-1/2',
          open ? 'tooltip-in' : 'hidden',
        )}
      >
        {content}
      </span>
    </span>
  );
}
