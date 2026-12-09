'use client';

import { Icon } from '@/components/ui/Icon';
import { noLessonStatuses, type AttendanceStatus } from '@/lib/report';
import { BookCard } from './BookCard';
import { useReport } from './ReportContext';

const emptyText: Partial<Record<AttendanceStatus, string>> = {
  student_noshow: "The student didn't join.",
  student_declined: 'The student declined the class.',
  rescheduled: 'This class was rescheduled.',
  teacher_absent: 'This class counts as teacher absent.',
};

export function LessonTab() {
  const { score } = useReport();
  if (noLessonStatuses.has(score.attendance))
    return (
      <div className="flex flex-col items-center rounded-card border border-dashed border-line-strong bg-card px-6 py-12 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-soft text-muted">
          <Icon name="book" size={26} />
        </span>
        <p className="mt-4 font-serif text-lg font-semibold">No lesson to record</p>
        <p className="mt-1 max-w-sm text-sm text-muted">
          {emptyText[score.attendance]} Nothing to fill in here. You can still submit your report.
        </p>
      </div>
    );
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <BookCard which="main" />
      <BookCard which="addon" />
    </div>
  );
}
