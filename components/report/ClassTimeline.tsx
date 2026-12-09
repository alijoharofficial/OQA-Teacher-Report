'use client';

import { Icon, type IconName } from '@/components/ui/Icon';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import { gaps, scoringConfig, type NetworkSample, type Session, type Span } from '@/lib/report';
import { clockAt } from '@/lib/report/time';

interface Marker {
  at: number;
  icon: IconName;
  title: string;
  tone: 'danger' | 'warning' | 'neutral';
}

const quality = { good: 'bg-success', fair: 'bg-warn', poor: 'bg-danger' };

/** Visual 2-lane timeline: when you and the student were connected, and what happened. */
export function ClassTimeline({ session }: { session: Session }) {
  const { teacher, student } = session.connections;
  const dur = session.schedule.durationMin;
  const tz = session.teacher.timezone;
  const all = [...teacher, ...student];
  const start = Math.floor(Math.min(-6, ...all.map((s) => s.from)) - 1);
  const end = Math.ceil(Math.max(dur + 1, ...all.map((s) => s.to)));
  const span = end - start;
  const pct = (m: number) => `${((m - start) / span) * 100}%`;
  const width = (a: number, b: number) => `${((b - a) / span) * 100}%`;
  const at = (m: number) => clockAt(session.schedule.startAt, m, tz);
  const t = scoringConfig.teaching;
  // Keep tooltips near either end of the bar on screen.
  const edgeAlign = (m: number) => {
    const f = (m - start) / span;
    return f > 0.65 ? 'end' : f < 0.3 ? 'start' : 'center';
  };

  const leaveMarkers = (spans: Span[], who: string): Marker[] =>
    gaps(spans).map((g) => ({
      at: g.at,
      icon: 'phoneOff',
      tone: 'warning',
      title: `${who} left at ${at(g.at)} and came back at ${at(g.at + g.minutes)} (${Math.round(g.minutes)} min)`,
    }));

  const teacherMarkers: Marker[] = [
    ...leaveMarkers(teacher, 'You'),
    ...session.noise.map((n) => ({
      at: n.from,
      icon: 'volume' as const,
      tone: 'danger' as const,
      title: `Background noise on your side, ${at(n.from)} to ${at(n.to)} (${Math.round(n.to - n.from)} min)`,
    })),
    ...session.silences
      .filter((s) => s.minutes > t.silenceMin)
      .map((s) => ({
        at: s.at,
        icon: 'pause' as const,
        tone: 'danger' as const,
        title: `${s.minutes}-min silence from ${at(s.at)}`,
      })),
    ...session.tabLeaves.map((x) => ({
      at: x.at,
      icon: 'tab' as const,
      tone: 'neutral' as const,
      title: `You left the class tab at ${at(x.at)}`,
    })),
    ...session.tiredSigns.map((x) => ({
      at: x.at,
      icon: 'moon' as const,
      tone: 'danger' as const,
      title: `Sign of tiredness at ${at(x.at)}`,
    })),
  ];

  const ticks: number[] = [];
  for (let m = Math.ceil(start / 5) * 5; m <= end; m += 5) ticks.push(m);

  // Called as a function (not a component) so tooltips keep state across renders.
  const Lane = ({ label, spans, net, markers }: { label: string; spans: Span[]; net: NetworkSample[]; markers: Marker[] }) => (
    <div className="flex items-center gap-3">
      <span className="w-14 shrink-0 text-xs font-medium text-muted sm:w-16">{label}</span>
      <div className="relative h-9 flex-1 rounded-lg bg-soft">
        {spans.length === 0 ? (
          <span className="absolute inset-0 flex items-center justify-center text-xs text-muted">Didn&apos;t join</span>
        ) : null}
        {spans.map((s, i) => (
          <span
            key={`s${i}`}
            className="absolute top-2 h-5 rounded-md bg-success/80"
            style={{ left: pct(s.from), width: width(s.from, s.to) }}
          />
        ))}
        {net
          .filter((n) => n.quality !== 'good')
          .map((n, i) => (
            <span
              key={`n${i}`}
              className={cn('absolute top-2 h-5', quality[n.quality])}
              style={{ left: pct(n.from), width: width(n.from, n.to) }}
            />
          ))}
        {markers.map((m, i) => (
          <span key={`m${i}`} className="absolute -top-2.5 z-10 -translate-x-1/2" style={{ left: pct(m.at) }}>
            <Tooltip content={m.title} label={m.title} align={edgeAlign(m.at)}>
              <span
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-full border-2 border-card shadow-sm transition hover:scale-110',
                  m.tone === 'danger' ? 'bg-danger text-white' : m.tone === 'warning' ? 'bg-warn text-white' : 'bg-ink text-white',
                )}
              >
                <Icon name={m.icon} size={12} />
              </span>
            </Tooltip>
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <div role="group" aria-label="Class timeline">
      <div className="flex items-end gap-3">
        <span className="w-14 shrink-0 sm:w-16" />
        <div className="relative h-6 flex-1">
          <span
            className="absolute bottom-0 whitespace-nowrap text-[11px] font-medium text-success"
            style={{ left: pct(-5) }}
          >
            5 min early
          </span>
        </div>
      </div>
      <div className="relative mt-1 flex flex-col gap-4 pt-2">
        {/* Early zone and schedule lines span both lanes. */}
        <div className="pointer-events-none absolute inset-y-0 left-[4.25rem] right-0 sm:left-[4.75rem]" aria-hidden>
          <span className="absolute inset-y-0 bg-success/10" style={{ left: pct(-5), width: width(-5, 0) }} />
          <span className="absolute inset-y-0 w-px bg-ink/60" style={{ left: pct(0) }} />
          <span className="absolute inset-y-0 w-px border-l border-dashed border-ink/40" style={{ left: pct(dur) }} />
        </div>
        {Lane({ label: 'You', spans: teacher, net: session.network.teacher, markers: teacherMarkers })}
        {Lane({ label: 'Student', spans: student, net: session.network.student, markers: leaveMarkers(student, 'The student') })}
      </div>
      <div className="mt-2 flex gap-3">
        <span className="w-14 shrink-0 sm:w-16" />
        <div className="relative h-5 flex-1 text-[11px] text-muted" aria-hidden>
          {ticks.map((m, i) => (
            <span
              key={m}
              className={cn('absolute -translate-x-1/2 tabular-nums', i % 2 === 1 && 'hidden sm:inline', m === 0 && 'font-semibold text-ink')}
              style={{ left: pct(m) }}
            >
              {at(m).replace(/\s?[AP]M$/, '')}
            </span>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted" aria-label="Legend">
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-success/80" /> Good connection</li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-warn" /> Unsteady</li>
        <li className="flex items-center gap-1.5"><span className="h-2.5 w-4 rounded-sm bg-danger" /> Poor</li>
        <li className="flex items-center gap-1.5"><span className="h-3 w-px bg-ink/60" /> Start time</li>
        <li className="flex items-center gap-1.5"><Icon name="info" size={12} /> Tap a dot for details</li>
      </ul>
    </div>
  );
}
