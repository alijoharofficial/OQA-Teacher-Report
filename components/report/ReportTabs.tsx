'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Chip } from '@/components/ui/Chip';
import { TabList, type TabDef } from '@/components/ui/Tabs';
import { deriveSignals } from '@/lib/report';
import type { SignalRowData } from '@/lib/report/signals';
import { ClassTab } from './ClassTab';
import { LessonTab } from './LessonTab';
import { fieldTab, useReport, type TabId } from './ReportContext';
import { SignalList } from './SignalList';

/** Shorter tab labels on phones so all three tabs fit at 375px. */
function Short({ short, full }: { short: string; full: string }) {
  return (
    <>
      <span className="sm:hidden">{short}</span>
      <span className="hidden sm:inline">{full}</span>
    </>
  );
}

export function ReportTabs({ onDispute }: { onDispute: (row: SignalRowData) => void }) {
  const { state, dispatch, score, missing } = useReport();
  const reduce = useReducedMotion();
  const deductions = deriveSignals(state.session, score, state.disputes).filter((r) => r.impact < 0).length;
  const needs = (tab: TabId) => missing.some((m) => fieldTab[m.field] === tab);
  const warn = <Chip tone="danger" size="sm" icon="alert">Reason needed</Chip>;

  const tabs: TabDef<TabId>[] = [
    { id: 'class', label: <Short short="Class" full="Class & attendance" />, badge: needs('class') ? warn : undefined },
    {
      id: 'lesson',
      label: 'Lesson',
      badge: needs('lesson') ? warn : undefined,
    },
    {
      id: 'signals',
      label: <Short short="System noticed" full="What the system noticed" />,
      badge: deductions ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-danger-soft px-1.5 text-[11px] font-semibold text-danger">
          {deductions}
        </span>
      ) : undefined,
    },
  ];

  return (
    <section aria-label="Report details">
      <TabList<TabId>
        label="Report sections"
        idPrefix="report"
        tabs={tabs}
        value={state.tab}
        onChange={(tab) => dispatch({ type: 'tab', tab })}
      />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={state.tab}
          role="tabpanel"
          id={`report-panel-${state.tab}`}
          aria-labelledby={`report-tab-${state.tab}`}
          tabIndex={0}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="pt-4 focus-visible:outline-offset-4"
        >
          {state.tab === 'class' ? <ClassTab /> : state.tab === 'lesson' ? <LessonTab /> : <SignalList onDispute={onDispute} />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
