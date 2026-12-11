'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/cn';

const GAP = 8; // space between trigger and bubble
const EDGE = 8; // minimum space to the screen edge

/**
 * Tooltip / help popover on hover (mouse), keyboard focus or tap.
 * The trigger is a real button, linked to the text with aria-describedby.
 * The bubble is rendered at page level with fixed positioning, so no
 * scrolling box, rounded card or animated row can clip or cover it.
 * It flips below/above when there is no room and always stays on screen.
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
  /** Preferred side; flips when there is no room. */
  side?: 'top' | 'bottom';
  /** Preferred horizontal alignment to the trigger ('auto' = centred); always kept inside the screen. */
  align?: 'center' | 'start' | 'end' | 'auto';
  /** Help-text style: up to 280px wide, keeps line breaks, left-aligned. */
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);

  const place = useCallback(() => {
    const trigger = ref.current;
    const tip = bubble.current;
    if (!trigger || !tip) return;
    const r = trigger.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const w = tip.offsetWidth;
    const h = tip.offsetHeight;

    let left =
      align === 'start' ? r.left : align === 'end' ? r.right - w : r.left + r.width / 2 - w / 2;
    left = Math.min(Math.max(left, EDGE), Math.max(EDGE, vw - EDGE - w));

    const above = r.top - GAP - h;
    const below = r.bottom + GAP;
    const fitsAbove = above >= EDGE;
    const fitsBelow = below + h <= vh - EDGE;
    const top = side === 'top' ? (fitsAbove || !fitsBelow ? above : below) : fitsBelow || !fitsAbove ? below : above;

    setPos({ top, left });
  }, [align, side]);

  // Measure before paint so the bubble never flashes in the wrong place.
  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    place();
  }, [open, place, content]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
    };
  }, [open, place]);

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
      {open
        ? createPortal(
            <span
              ref={bubble}
              id={id}
              role="tooltip"
              // Off-screen until measured, so it never flashes or widens the page.
              style={pos ? { top: pos.top, left: pos.left } : { top: 0, left: -10000 }}
              className={cn(
                'pointer-events-none fixed z-[70] w-max rounded-lg bg-ink px-2.5 py-1.5 text-xs font-normal leading-snug text-white shadow-pop',
                wide
                  ? 'max-w-[min(280px,calc(100vw-16px))] whitespace-pre-line py-2 text-left normal-case tracking-normal'
                  : 'max-w-[16rem]',
                pos ? 'tooltip-in' : 'invisible',
              )}
            >
              {content}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
}
