'use client';

import { usePathname, useRouter } from 'next/navigation';
import {
  monthPresetIds,
  monthPresetLabels,
  scenarioIds,
  scenarioLabels,
  type MonthPresetId,
  type ScenarioId,
} from '@/lib/data/mockSessions';

/** Dev-only: switch mock scenarios (?scenario=) and month tiers (?month=) without leaving the page. */
export function ScenarioSwitcher({ value, month }: { value: ScenarioId; month: MonthPresetId }) {
  const router = useRouter();
  const pathname = usePathname();
  const enabled = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_SHOW_SCENARIOS === '1';
  if (!enabled) return null;

  const go = (scenario: string, m: string) =>
    router.replace(`${pathname}?scenario=${scenario}&month=${m}`, { scroll: false });
  const select = 'h-8 max-w-[11rem] rounded-full bg-soft px-2 text-xs text-ink focus:outline-none';

  return (
    <div className="fixed bottom-24 left-3 z-40 sm:bottom-4">
      <div className="flex items-center gap-1.5 rounded-full border border-dashed border-ink/30 bg-card/95 py-1 pl-3 pr-1 text-xs text-muted shadow-card backdrop-blur">
        <span className="font-semibold uppercase tracking-wide">Dev</span>
        <select aria-label="Mock scenario" value={value} onChange={(e) => go(e.target.value, month)} className={select}>
          {scenarioIds.map((id) => (
            <option key={id} value={id}>
              {scenarioLabels[id]}
            </option>
          ))}
        </select>
        <select aria-label="Mock month" value={month} onChange={(e) => go(value, e.target.value)} className={select}>
          {monthPresetIds.map((id) => (
            <option key={id} value={id}>
              {monthPresetLabels[id]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
