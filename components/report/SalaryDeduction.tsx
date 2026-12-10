import { Icon } from '@/components/ui/Icon';
import { salaryDeductionBands, scoringConfig, type ScoringConfig } from '@/lib/report';
import { formatPkr } from '@/lib/report/time';
import { RulesTable } from './RulesTable';

export const salaryDeductionText = {
  title: 'Salary deduction',
  intro: 'Your class scores for the month are averaged at month end. Based on that average, one deduction is made.',
  note: 'This amount will be deducted from your total salary.',
  oneOnly: 'Only one deduction applies — the one for your score range.',
};

/** Safest band first: green, amber, light red, red, dark red. */
const bandColors = ['bg-success', 'bg-warn', 'bg-danger/50', 'bg-danger', 'bg-danger-strong'];

/** 1–5 colour scale of the deduction bands, from config. No personal marker. */
export function SalaryScale({ config = scoringConfig }: { config?: ScoringConfig }) {
  const bands = salaryDeductionBands(config);
  const min = config.componentMin;
  const span = config.componentMax - min;
  const pos = (v: number) => `${((v - min) / span) * 100}%`;
  const ticks = [...new Set([min, ...bands.map((b) => b.from), config.componentMax])].sort((a, b) => a - b);

  return (
    <div className="rounded-xl border border-line p-4">
      <p className="font-medium">Score ranges</p>
      <p className="text-sm text-muted">Where each average class score lands at month end.</p>
      <div className="relative mt-4 pb-9" aria-hidden>
        <div className="flex h-3 overflow-hidden rounded-full">
          {[...bands].reverse().map((band, i, arr) => (
            <span
              key={band.label}
              className={bandColors[arr.length - 1 - i]}
              style={{ width: `${((band.to - band.from) / span) * 100}%` }}
            />
          ))}
        </div>
        {ticks.map((v) => (
          <span key={v} className="absolute top-5 -translate-x-1/2 text-[11px] tabular-nums text-muted" style={{ left: pos(v) }}>
            {v}
          </span>
        ))}
        {bands.map((band) => (
          <span
            key={band.label}
            className="absolute top-9 -translate-x-1/2 whitespace-nowrap text-[10px] font-medium text-ink/70"
            style={{ left: pos((band.from + band.to) / 2) }}
          >
            {band.deductPKR ? `−${new Intl.NumberFormat('en-US').format(band.deductPKR)}` : 'None'}
          </span>
        ))}
      </div>
      <p className="sr-only">
        {bands.map((b) => `${b.label}: ${b.deductPKR ? `${b.deductPKR} PKR deducted` : 'no deduction'}`).join('. ')}
      </p>
    </div>
  );
}

/** "Salary deduction" card: 5-row table and the salary note, all from config. */
export function SalaryDeductionCard({ config = scoringConfig }: { config?: ScoringConfig }) {
  const bands = salaryDeductionBands(config);
  return (
    <div className="rounded-xl border border-line p-4">
      <p className="font-medium">{salaryDeductionText.title}</p>
      <p className="mb-2 text-sm text-muted">{salaryDeductionText.intro}</p>
      <RulesTable
        head={['Average class score', 'What happens']}
        rows={bands.map((band) => [
          band.label,
          band.deductPKR ? (
            `−${formatPkr(band.deductPKR)}`
          ) : (
            <span key="none" className="text-success">
              No deduction
            </span>
          ),
        ])}
      />
      <p className="mt-3 flex items-start gap-2 rounded-lg bg-warn-bg px-3 py-2.5 text-sm font-medium text-warn-ink">
        <Icon name="info" size={16} className="mt-0.5 shrink-0" />
        {salaryDeductionText.note}
      </p>
      <p className="mt-1.5 text-xs text-muted">{salaryDeductionText.oneOnly}</p>
    </div>
  );
}
