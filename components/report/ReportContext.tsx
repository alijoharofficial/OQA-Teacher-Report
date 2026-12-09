'use client';

import { createContext, useContext, useMemo, useReducer, type Dispatch, type ReactNode } from 'react';
import {
  calculateScore,
  scoringConfig,
  summarizeChanges,
  validateEdits,
  type AddonEdit,
  type AttendanceEdit,
  type BookRecord,
  type ChangeSummary,
  type Concern,
  type Dispute,
  type Disputes,
  type Edits,
  type FieldId,
  type MissingReason,
  type ReportStatus,
  type ScoreResult,
  type Session,
  type SignalId,
} from '@/lib/report';

export type TabId = 'class' | 'lesson' | 'signals';
export type BookWhich = 'main' | 'addon';
export type BookField = 'unit' | 'range' | 'stoppedAt' | 'taught';

export const fieldTab: Record<FieldId, TabId> = {
  attendance: 'class',
  'main-unit': 'lesson',
  'main-range': 'lesson',
  'addon-unit': 'lesson',
  'addon-range': 'lesson',
};

export interface ReportState {
  session: Session;
  edits: Edits;
  disputes: Disputes;
  concerns: Concern[];
  status: ReportStatus;
  justSubmitted: boolean;
  tab: TabId;
  /** Field to scroll to and highlight; key re-triggers the animation. */
  attention: { field: FieldId; key: number } | null;
  /** Bumped when a field changes so it plays a soft pulse. */
  pulses: Partial<Record<string, number>>;
}

type Action =
  | { type: 'attendance'; edit: AttendanceEdit | null }
  | { type: 'book'; which: BookWhich; patch: Partial<AddonEdit> }
  | { type: 'undoBook'; which: BookWhich; field: BookField }
  | { type: 'dispute'; signal: SignalId; dispute: Dispute }
  | { type: 'undoDispute'; signal: SignalId }
  | { type: 'concern'; concern: Concern }
  | { type: 'submit'; status: ReportStatus }
  | { type: 'tab'; tab: TabId }
  | { type: 'attention'; field: FieldId };

const bump = (s: ReportState, key: string) => ({ ...s.pulses, [key]: (s.pulses[key] ?? 0) + 1 });

/** Drop values equal to the system's so "edited" always means "different". */
function normalizeBook(book: BookRecord, edit: AddonEdit, taughtSystem?: boolean): AddonEdit | undefined {
  const sys = book.system;
  const e: AddonEdit = { ...edit };
  if (e.unit === undefined || e.unit === sys.unit) {
    delete e.unit;
    delete e.unitReason;
  }
  if (e.from === sys.from) delete e.from;
  if (e.to === sys.to) delete e.to;
  if (e.from === undefined && e.to === undefined) delete e.rangeReason;
  if (e.stoppedAt === sys.stoppedAt) delete e.stoppedAt;
  if (taughtSystem !== undefined && e.taught === taughtSystem) delete e.taught;
  return Object.keys(e).length ? e : undefined;
}

function reducer(s: ReportState, a: Action): ReportState {
  if (s.status !== 'draft' && a.type !== 'tab' && a.type !== 'concern' && a.type !== 'submit') return s;
  switch (a.type) {
    case 'attendance': {
      const edits = { ...s.edits };
      if (!a.edit || a.edit.value === s.session.autoAttendance) delete edits.attendance;
      else edits.attendance = a.edit;
      return { ...s, edits, pulses: bump(s, 'attendance') };
    }
    case 'book': {
      const book = a.which === 'main' ? s.session.mainBook : s.session.addonBook;
      const merged = normalizeBook(
        book,
        { ...s.edits[a.which], ...a.patch },
        a.which === 'addon' ? s.session.addonBook.taughtSystem : undefined,
      );
      const edits = { ...s.edits, [a.which]: merged };
      if (!merged) delete edits[a.which];
      const key = `${a.which}-${Object.keys(a.patch).find((k) => !k.endsWith('Reason')) ?? 'reason'}`;
      return { ...s, edits, pulses: bump(s, key) };
    }
    case 'undoBook': {
      const current: AddonEdit = { ...s.edits[a.which] };
      if (a.field === 'unit') {
        delete current.unit;
        delete current.unitReason;
      } else if (a.field === 'range') {
        delete current.from;
        delete current.to;
        delete current.rangeReason;
      } else if (a.field === 'stoppedAt') delete current.stoppedAt;
      else delete current.taught;
      const edits = { ...s.edits, [a.which]: Object.keys(current).length ? current : undefined };
      if (!edits[a.which]) delete edits[a.which];
      return { ...s, edits };
    }
    case 'dispute':
      return { ...s, disputes: { ...s.disputes, [a.signal]: a.dispute }, pulses: bump(s, `signal-${a.signal}`) };
    case 'undoDispute': {
      const disputes = { ...s.disputes };
      delete disputes[a.signal];
      return { ...s, disputes };
    }
    case 'concern':
      return { ...s, concerns: [...s.concerns, a.concern] };
    case 'submit':
      return { ...s, status: a.status, justSubmitted: true };
    case 'tab':
      return { ...s, tab: a.tab };
    case 'attention':
      return { ...s, tab: fieldTab[a.field], attention: { field: a.field, key: Date.now() } };
  }
}

interface ReportContextValue {
  state: ReportState;
  dispatch: Dispatch<Action>;
  score: ScoreResult;
  readOnly: boolean;
  missing: MissingReason[];
  changes: ChangeSummary;
}

const Ctx = createContext<ReportContextValue | null>(null);

export function ReportProvider({
  session,
  saved,
  children,
}: {
  session: Session;
  saved: { edits: Edits; disputes: Disputes; concerns: Concern[] };
  children: ReactNode;
}) {
  const [state, dispatch] = useReducer(reducer, undefined, () => ({
    session,
    edits: saved.edits,
    disputes: saved.disputes,
    concerns: saved.concerns,
    status: session.status,
    justSubmitted: false,
    tab: 'class' as TabId,
    attention: null,
    pulses: {},
  }));

  const value = useMemo<ReportContextValue>(() => {
    const score = calculateScore(state.session, state.edits, state.disputes, scoringConfig, state.status);
    return {
      state,
      dispatch,
      score,
      readOnly: state.status !== 'draft',
      missing: validateEdits(state.session, state.edits, scoringConfig),
      changes: summarizeChanges(state.session, state.edits, state.disputes, scoringConfig),
    };
  }, [state]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReport(): ReportContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useReport must be used inside ReportProvider');
  return v;
}
