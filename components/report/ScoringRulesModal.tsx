'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Chip } from '@/components/ui/Chip';
import { TabList } from '@/components/ui/Tabs';
import { cn } from '@/lib/cn';
import {
  componentHints,
  componentLabels,
  deductionTone,
  impactLine,
  monthToDate,
  monthlyRuleSentence,
  ringTone,
  scoringConfig as c,
  tierBands,
  type ComponentId,
} from '@/lib/report';
import { formatPkr, minuteLabel, signed } from '@/lib/report/time';
import { useReport } from './ReportContext';

export type RulesTab = 'today' | 'rules' | 'monthly';

function Receipt({ focus }: { focus?: ComponentId }) {
  const { state, score } = useReport();
  const impact = impactLine(monthToDate(state.session, score));

  useEffect(() => {
    if (!focus) return;
    const t = window.setTimeout(
      () => document.getElementById(`receipt-${focus}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }),
      280,
    );
    return () => window.clearTimeout(t);
  }, [focus]);

  if (!score.components.length)
    return (
      <div className="grid gap-3">
        <p className="rounded-xl bg-soft p-4 text-sm">{score.notScoredReason}</p>
        <p className="text-sm font-medium text-ink">{impact}</p>
      </div>
    );

  return (
    <div className="grid gap-3">
      {score.mode === 'no_class' ? (
        <p className="rounded-xl bg-soft px-3.5 py-2.5 text-sm">
          No class was held, so only Punctuality (70%) and Report on time (30%) count.
        </p>
      ) : null}
      {score.components.map((comp) => (
        <div
          key={comp.id}
          id={`receipt-${comp.id}`}
          className={cn(
            'scroll-mt-2 rounded-xl border p-4 transition-colors',
            focus === comp.id ? 'border-accent bg-accent-soft/40' : 'border-line',
          )}
        >
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-medium text-ink">{componentLabels[comp.id]}</p>
            <p className="text-xs text-muted">Counts for {Math.round(comp.weight * 100)}%</p>
          </div>
          <p className="text-xs text-muted">{componentHints[comp.id]}</p>
          <dl className="mt-3 grid gap-1.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Start</dt>
              <dd>{comp.start.toFixed(1)}</dd>
            </div>
            {comp.deductions.length === 0 ? (
              <div className="flex justify-between gap-3 text-success">
                <dt>No deductions</dt>
                <dd>0</dd>
              </div>
            ) : (
              comp.deductions.map((d, i) => (
                <div key={i} className="flex justify-between gap-3">
                  <dt className="min-w-0">
                    {d.label}
                    {d.at !== undefined ? <span className="text-muted"> · {minuteLabel(d.at)}</span> : null}
                    {d.disputed ? (
                      <Chip tone="warning" size="sm" className="ml-1.5">
                        Disputed
                      </Chip>
                    ) : null}
                    {d.pending ? (
                      <Chip tone="warning" size="sm" className="ml-1.5">
                        Provisional
                      </Chip>
                    ) : null}
                  </dt>
                  <dd className="shrink-0 font-medium text-danger">{signed(d.points)}</dd>
                </div>
              ))
            )}
            <div className="mt-1 flex justify-between gap-3 border-t border-line pt-2 font-medium">
              <dt>
                Score {comp.score.toFixed(2)} × {Math.round(comp.weight * 100)}%
              </dt>
              <dd>{comp.weighted.toFixed(2)}</dd>
            </div>
          </dl>
        </div>
      ))}
      <div className="rounded-xl bg-ink p-4 text-white">
        <p className="text-sm text-white/75">Final score</p>
        <p className="mt-1 text-sm tabular-nums">
          {score.components.map((x) => x.weighted.toFixed(2)).join(' + ')} ={' '}
          <span className="font-serif text-2xl font-semibold">{score.total?.toFixed(2)}</span>
        </p>
        {score.provisional ? (
          <p className="mt-1 text-xs text-white/75">Provisional. Final after a monitor checks your changes.</p>
        ) : null}
        <p className="mt-3 border-t border-white/15 pt-3 text-sm">{impact}</p>
      </div>
    </div>
  );
}

function Table({ head, rows }: { head: [string, string]; rows: [ReactNode, ReactNode][] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-xs text-muted">
          <th className="py-1.5 font-medium">{head[0]}</th>
          <th className="py-1.5 text-right font-medium">{head[1]}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map(([a, b], i) => (
          <tr key={i}>
            <td className="py-1.5 pr-3">{a}</td>
            <td className="py-1.5 text-right font-medium tabular-nums">{b}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Rules() {
  const p = c.punctuality;
  const t = c.teaching;
  const cu = c.curriculum;
  const co = c.conduct;
  const w = c.weights.held;
  const section = (id: ComponentId, rows: [ReactNode, ReactNode][], head: [string, string] = ['What happened', 'Effect']) => (
    <div key={id} className="rounded-xl border border-line p-4">
      <p className="font-medium">
        {componentLabels[id]} <span className="text-xs font-normal text-muted">· {Math.round(w[id] * 100)}%</span>
      </p>
      <p className="mb-2 text-xs text-muted">{componentHints[id]}. Starts at 5, never below 1.</p>
      <Table head={head} rows={rows} />
    </div>
  );
  return (
    <div className="grid gap-3">
      {section(
        'punctuality',
        [
          [`Joined ${p.earlyFullMin}+ min early`, '5'],
          [`Joined 0 to ${p.earlyFullMin} min early`, String(p.earlyPartialScore)],
          ...p.lateBands.map((b, i): [string, string] => [
            `${i === 0 ? 1 : p.lateBands[i - 1]!.maxLate + 1} to ${b.maxLate} min late`,
            String(b.score),
          ]),
          [`More than ${p.absentAfterLateMin} min late`, 'Teacher absent'],
          [`Each time you leave for over ${p.midLeaveMinMinutes} min`, signed(-p.midLeavePenalty)],
          ['Ending early (your side)', `${signed(-p.endedEarlyPenaltyPer5Min)} per 5 min`],
        ],
        ['What happened', 'Score'],
      )}
      {section('teaching', [
        [`Speaking ${t.speakingVeryLowPct} to ${t.speakingLowPct}% of the class`, signed(-t.speakingLowPenalty)],
        [`Speaking under ${t.speakingVeryLowPct}%`, signed(-t.speakingVeryLowPenalty)],
        [`Each silence over ${t.silenceMin} min`, signed(-t.silencePenalty)],
        [`Each silence over ${t.silenceLongMin} min`, signed(-t.silenceLongPenalty)],
        [`Slow replies (no reply in 10s), after the first ${t.slowRepliesFree}`, `${signed(-t.slowReplyPenalty)} each`],
        [`Book on screen less than ${t.bookShownMinShare * 100}% of class`, signed(-t.bookShownPenalty)],
        [`Leaving the class tab, after the first ${t.tabLeavesFree}`, `${signed(-t.tabLeavePenalty)} each`],
        ['Camera on or off', 'No effect, ever'],
      ])}
      {section('curriculum', [
        ['Matches the book record, or your change is accepted', '5'],
        ["Doesn't match, waiting for a monitor", `${cu.mismatchProvisionalScore} for now`],
        ['Add-on skipped when it was scheduled', signed(-cu.addonSkippedPenalty)],
        [`Revision beyond ${cu.revisionCapPerMonth} a month`, signed(-cu.revisionOverCapPenalty)],
      ])}
      {section('conduct', [
        [`Background noise on your side, ${co.noiseLowMin} to ${co.noiseHighMin} min`, signed(-co.noiseLowPenalty)],
        [`Background noise over ${co.noiseHighMin} min`, signed(-co.noiseHighPenalty)],
        ['Each confirmed sign of tiredness', signed(-co.tiredSignPenalty)],
        ['Your connection was poor', signed(-co.connectionRedPenalty)],
        ["Student's connection", 'Never counts against you'],
      ])}
      {section(
        'report',
        [
          [`Submitted within ${c.report.deadlineHours} hours`, String(c.report.onTimeScore)],
          ['Submitted automatically', String(c.report.autoSubmittedScore)],
        ],
        ['What happened', 'Score'],
      )}
      <div className="rounded-xl bg-soft p-4 text-sm">
        <p className="font-medium">When no class happens</p>
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-ink">
          <li>Student didn&apos;t join or declined: only Punctuality (70%) and Report on time (30%) count.</li>
          <li>
            Student didn&apos;t join and you left before {c.noShow.waitMin} min: the session scores {c.noShow.leftBeforeWaitScore} and
            is not paid.
          </li>
          <li>Teacher absent or rescheduled: not scored.</li>
        </ul>
      </div>
    </div>
  );
}

const bandColor = ['bg-success', 'bg-warn', 'bg-danger/55', 'bg-danger/75', 'bg-danger'];
const toneText = { success: 'text-success', warning: 'text-warn-ink', danger: 'text-danger', muted: 'text-muted' };
const pkr = (n: number) => (n ? `−${formatPkr(n)}` : 'No deduction');

function Monthly() {
  const { state, score } = useReport();
  const mtd = monthToDate(state.session, score);
  const avg = mtd.average;
  const tier = mtd.tier;
  const bands = tierBands(c);
  const pos = (v: number) => `${((Math.min(5, Math.max(1, v)) - 1) / 4) * 100}%`;
  const ticks = [1, ...bands.slice(1).map((b) => b.to), 5].sort((x, y) => x - y);
  const l = c.leave;
  const leave = mtd.leave;

  return (
    <div className="grid gap-4">
      <p className="rounded-xl bg-soft px-4 py-3 text-sm text-ink">{monthlyRuleSentence}</p>

      <div className="rounded-xl border border-line p-4">
        <p className="font-medium">Where you are this month</p>
        <p className="text-sm text-muted">
          Your average so far, including today:{' '}
          <span className={cn('font-semibold', toneText[ringTone(avg)])}>{avg?.toFixed(2) ?? 'N/A'}</span>
          {tier ? (
            <>
              {' · '}
              <span className={cn('font-semibold', toneText[deductionTone(tier)])}>
                {tier.deductPKR ? `−${formatPkr(tier.deductPKR)} from salary` : 'No deduction'}
              </span>
            </>
          ) : null}
        </p>
        <div className="relative mt-9 pb-11" aria-hidden>
          <div className="flex h-3 overflow-hidden rounded-full">
            {[...bands].reverse().map((band, i, arr) => (
              <span
                key={band.label}
                className={bandColor[arr.length - 1 - i]}
                style={{ width: `${((band.to - band.from) / 4) * 100}%` }}
              />
            ))}
          </div>
          {avg !== null && tier ? (
            <span className="absolute -top-8 -translate-x-1/2 whitespace-nowrap text-center" style={{ left: pos(avg) }}>
              <span className="block rounded-md bg-ink px-1.5 py-0.5 text-xs font-semibold text-white">
                You {avg.toFixed(2)} · {tier.deductPKR ? `−${formatPkr(tier.deductPKR)}` : 'no deduction'}
              </span>
              <span className="mx-auto block h-0 w-0 border-x-4 border-t-4 border-x-transparent border-t-ink" />
            </span>
          ) : null}
          {ticks.map((v) => (
            <span key={v} className="absolute top-5 -translate-x-1/2 text-[11px] tabular-nums text-muted" style={{ left: pos(v) }}>
              {v.toFixed(1)}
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
          Scale from 1 to 5. Your monthly average is {avg?.toFixed(2)}, {tier?.deductPKR ? `a deduction of ${tier.deductPKR} PKR` : 'no deduction'}.
        </p>
      </div>

      <div className="rounded-xl border border-line p-4">
        <p className="mb-2 font-medium">Monthly score and salary deduction</p>
        <Table
          head={['Monthly average score', 'Deduction from total salary']}
          rows={bands.map((band, i) => [
            i === 0 || band.label.startsWith('Below') ? band.label : `Below ${band.to.toFixed(2)} (${band.label})`,
            band.deductPKR ? (
              `−${formatPkr(band.deductPKR)}`
            ) : (
              <span key="none" className="text-success">
                No deduction
              </span>
            ),
          ])}
        />
        <p className="mt-2 text-xs text-muted">
          Every scored class counts equally, including classes where the student didn&apos;t join. Teacher absent and
          rescheduled classes are not scored. Only one deduction applies; amounts don&apos;t add up.
        </p>
      </div>

      <div className="rounded-xl border border-line p-4">
        <p className="mb-2 font-medium">Leave days</p>
        <Table
          head={['Leave days this month', 'What happens']}
          rows={[
            [`Up to ${l.freeDays}`, 'Nothing'],
            [`${l.freeDays + 1} to ${l.reassignAfterDays}`, `−${formatPkr(l.perDayPkr)} per day beyond ${l.freeDays}`],
            [`More than ${l.reassignAfterDays}`, 'Students are reassigned'],
          ]}
        />
        {leave.deductPKR > 0 || leave.reassigned ? (
          <dl className="mt-3 grid gap-1 rounded-lg bg-soft px-3 py-2.5 text-sm tabular-nums">
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Score deduction</dt>
              <dd>{pkr(tier?.deductPKR ?? 0)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted">Leave deduction ({leave.days} days)</dt>
              <dd>
                {pkr(leave.deductPKR)}
                {leave.reassigned ? ' + students reassigned' : ''}
              </dd>
            </div>
            <div className="flex justify-between gap-3 border-t border-line pt-1 font-semibold">
              <dt>Total if the month ended now</dt>
              <dd className="text-danger">−{formatPkr(mtd.totalPKR)}</dd>
            </div>
          </dl>
        ) : null}
      </div>
    </div>
  );
}

export function ScoringRulesModal({
  open,
  onClose,
  initialTab = 'today',
  focus,
}: {
  open: boolean;
  onClose: () => void;
  initialTab?: RulesTab;
  focus?: ComponentId;
}) {
  const [tab, setTab] = useState<RulesTab>(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  return (
    <Modal open={open} onClose={onClose} size="lg" title="How scoring works" description="Every point, and why.">
      <div className="-mt-1 mb-4">
        <TabList<RulesTab>
          label="Scoring help"
          idPrefix="rules"
          variant="pill"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'today', label: 'Your score today' },
            { id: 'rules', label: 'The rules' },
            { id: 'monthly', label: 'Monthly impact' },
          ]}
        />
      </div>
      <div role="tabpanel" id={`rules-panel-${tab}`} aria-labelledby={`rules-tab-${tab}`}>
        {tab === 'today' ? <Receipt focus={focus} /> : tab === 'rules' ? <Rules /> : <Monthly />}
      </div>
    </Modal>
  );
}
