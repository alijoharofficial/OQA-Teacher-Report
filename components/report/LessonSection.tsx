'use client';

import { Icon } from '@/components/ui/Icon';
import { noLessonStatuses, type AttendanceStatus } from '@/lib/report';
import { BookCard } from './BookCard';
import { SectionHeading } from './Card';
import { useReport } from './ReportContext';

const emptyText: Partial<Record<AttendanceStatus, string>> = {
  student_noshow: "The student didn't join.",
  student_declined: 'The student declined the class.',
  rescheduled: 'This class was rescheduled.',
  teacher_absent: 'This class counts as teacher absent.',
};

/** Lesson record: main book and add-on book, the most important part of the report. */
export function LessonSection() {
  const { score, missing } = useReport();
  const needsReason = missing.some((m) => m.field !== 'attendance');
  const noLesson = noLessonStatuses.has(score.attendance);

  return (
    <section aria-labelledby="lesson-heading">
      <SectionHeading
        id="lesson-heading"
        title="Lesson record"
        subtitle="What you taught today. Change only what the system got wrong."
        meta={
          needsReason ? (
            <span className="inline-flex items-center gap-1 font-medium text-danger">
              <Icon name="alert" size={14} /> Reason needed
            </span>
          ) : null
        }
      />
      {noLesson ? (
        <div className="flex items-center gap-4 rounded-card border border-dashed border-line-strong bg-card px-5 py-5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft text-muted">
            <Icon name="book" size={20} />
          </span>
          <div>
            <p className="font-medium text-ink">No lesson to record</p>
            <p className="text-sm text-muted">{emptyText[score.attendance]} You can still submit your report.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          <BookCard which="main" />
          <BookCard which="addon" />
        </div>
      )}
    </section>
  );
}
