'use client';

import { firstJoin, gaps, lastLeave } from '@/lib/report';
import { classMinutes } from '@/lib/report';
import { clockAt } from '@/lib/report/time';
import { AttendanceField } from './AttendanceField';
import { ClassTimeline } from './ClassTimeline';
import { LockedFact } from './EditableField';
import { useReport } from './ReportContext';
import { Card } from './Card';

export function ClassTab() {
  const { state, score } = useReport();
  const s = state.session;
  const tz = s.teacher.timezone;
  const at = (m: number | null) => (m === null ? 'Not joined' : clockAt(s.schedule.startAt, m, tz));
  const tJoin = firstJoin(s.connections.teacher);
  const sJoin = firstJoin(s.connections.student);
  const rel = (m: number | null) => {
    if (m === null) return undefined;
    if (Math.abs(m) < 1) return 'On time';
    const r = Math.round(m);
    return r < 0 ? `${-r} min early` : `${r} min late`;
  };
  const tGaps = gaps(s.connections.teacher).length;
  const sGaps = gaps(s.connections.student).length;
  const leaves = (n: number) => (n === 0 ? 'None' : n === 1 ? '1 time' : `${n} times`);

  return (
    <div className="grid grid-cols-1 gap-4">
      <Card title="Class timeline" subtitle="When you and the student were in class">
        <ClassTimeline session={s} />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.2fr_1fr]">
        <Card title="What the class system recorded" subtitle="These can't be changed">
          <div>
            <LockedFact label="You joined" value={at(tJoin)} hint={rel(tJoin)} />
            <LockedFact label="You left" value={at(lastLeave(s.connections.teacher))} />
            <LockedFact label="Student joined" value={at(sJoin)} hint={rel(sJoin)} />
            <LockedFact label="Student left" value={at(lastLeave(s.connections.student))} />
            <LockedFact label="Leaves and rejoins" value={`You: ${leaves(tGaps)} · Student: ${leaves(sGaps)}`} />
            <LockedFact label="Time you were both in class" value={`${classMinutes(s)} min`} />
            <LockedFact label="Class paid" value={score.paid ? 'Yes' : 'No'} />
          </div>
        </Card>
        <Card title="Attendance" subtitle="Change this only if the system got it wrong">
          <AttendanceField />
        </Card>
      </div>
    </div>
  );
}
