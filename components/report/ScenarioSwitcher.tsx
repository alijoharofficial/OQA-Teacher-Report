'use client';

import { usePathname, useRouter } from 'next/navigation';
import { scenarioIds, scenarioLabels, type ScenarioId } from '@/lib/data/mockSessions';

/** Dev-only: switch mock scenarios via ?scenario= without leaving the page. */
export function ScenarioSwitcher({ value }: { value: ScenarioId }) {
  const router = useRouter();
  const pathname = usePathname();
  const enabled = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_SHOW_SCENARIOS === '1';
  if (!enabled) return null;

  return (
    <div className="fixed bottom-24 left-3 z-40 sm:bottom-4">
      <label className="flex items-center gap-2 rounded-full border border-dashed border-ink/30 bg-card/95 py-1 pl-3 pr-1 text-xs text-muted shadow-card backdrop-blur">
        <span className="font-semibold uppercase tracking-wide">Dev</span>
        <select
          aria-label="Mock scenario"
          value={value}
          onChange={(e) => router.replace(`${pathname}?scenario=${e.target.value}`, { scroll: false })}
          className="h-8 rounded-full bg-soft px-2 text-xs text-ink focus:outline-none"
        >
          {scenarioIds.map((id) => (
            <option key={id} value={id}>
              {scenarioLabels[id]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
