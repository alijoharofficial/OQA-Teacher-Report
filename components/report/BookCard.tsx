'use client';

import { Chip } from '@/components/ui/Chip';
import { Select, Stepper, Toggle } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { InfoTip } from '@/components/ui/InfoTip';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  addonTaught,
  books,
  findUnit,
  helpTexts,
  lessonReasonLabels,
  resolveBook,
  scoringConfig,
  unitLabel,
  type AddonEdit,
  type BookRecord,
  type LessonReason,
} from '@/lib/report';
import { EditableField, ReasonPicker, ReviewChip } from './EditableField';
import { useReport, type BookWhich } from './ReportContext';

/** One-line progress: "Lesson 3 of 19", slim bar, status. */
function ProgressRow({ book }: { book: BookRecord }) {
  const def = books[book.kind];
  const p = book.progress;
  const word = book.kind === 'quran' ? 'Surah' : def.unitWord;
  return (
    <div className="flex items-center gap-3 border-t border-line px-4 py-2.5 sm:px-5">
      <span className="shrink-0 text-xs font-medium text-ink">
        {word} {p.current} of {p.total}
      </span>
      <span
        className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-soft"
        role="progressbar"
        aria-label={`${def.title} progress`}
        aria-valuemin={0}
        aria-valuemax={p.total}
        aria-valuenow={p.current}
      >
        <span className="block h-full rounded-full bg-accent" style={{ width: `${(p.current / p.total) * 100}%` }} />
      </span>
      {p.daysBehind > 0 ? (
        <Chip tone="danger" size="sm">
          Behind {p.daysBehind} days
        </Chip>
      ) : (
        <Chip tone="success" size="sm">
          On track
        </Chip>
      )}
    </div>
  );
}

export function BookCard({ which }: { which: BookWhich }) {
  const { state, dispatch, readOnly } = useReport();
  const s = state.session;
  const book = which === 'main' ? s.mainBook : s.addonBook;
  const def = books[book.kind];
  const edit = state.edits[which];
  const r = resolveBook(book, edit, scoringConfig);
  const pos = r.position;
  const taught = which === 'addon' ? addonTaught(s.addonBook, state.edits) : true;
  const unit = findUnit(book.kind, pos.unit);
  const lastPage = def.units[def.units.length - 1]!.last;
  const lo = 1;
  const hi = book.kind === 'quran' ? (unit?.last ?? 300) : lastPage;
  const patch = (p: Partial<AddonEdit>) => dispatch({ type: 'book', which, patch: p });
  const undo = (field: 'unit' | 'range' | 'stoppedAt' | 'taught') => dispatch({ type: 'undoBook', which, field });
  const pulse = (k: string) => state.pulses[`${which}-${k}`];
  const sys = book.system;
  const prefix = which === 'main' ? 'Main book' : 'Add-on';
  const log = book.log;
  const taughtEdited = which === 'addon' && taught !== s.addonBook.taughtSystem;

  return (
    <section className="flex flex-col rounded-card border border-line bg-card shadow-card">
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-4 sm:px-5">
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
            {which === 'main' ? 'Main book' : 'Add-on book'}
            <InfoTip topic={which === 'main' ? 'Main book' : 'Add-on book'} text={helpTexts.features.book} />
          </p>
          <h3 className="flex items-center gap-1.5 truncate font-serif text-base font-semibold text-ink">
            {def.title}
            <Tooltip wide align="auto" label="Book is locked" content={helpTexts.features.lock}>
              <Icon name="lock" size={13} className="text-locked" />
            </Tooltip>
          </h3>
        </div>
        {which === 'addon' ? (
          <div className="flex items-center gap-2">
            {taughtEdited ? (
              <button
                type="button"
                onClick={() => undo('taught')}
                className="text-xs font-medium text-accent hover:underline"
                disabled={readOnly}
              >
                Undo
              </button>
            ) : null}
            <span className="text-xs text-muted">Taught today?</span>
            <Toggle checked={taught} label="Add-on taught today" disabled={readOnly} onChange={(v) => patch({ taught: v })} />
          </div>
        ) : null}
      </header>

      <div className="flex-1 px-4 pb-3 pt-2 sm:px-5">
        {taught ? (
          <div className="-mx-2.5 grid gap-0.5 sm:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(13rem,1fr)_auto_auto]">
            <EditableField
              className="sm:col-span-2 xl:col-span-1"
              id={`${which}-unit`}
              label={def.unitWord}
              state={r.unitEdited ? 'edited' : 'auto'}
              systemText={unitLabel(book.kind, sys.unit)}
              onUndo={() => undo('unit')}
              pulse={pulse('unit')}
              reason={
                r.needsUnitReason && !readOnly ? (
                  <ReasonPicker<LessonReason>
                    field={`${which}-unit`}
                    label={`Why a different ${def.unitWord.toLowerCase()}?`}
                    value={edit?.unitReason}
                    options={lessonReasonLabels}
                    onChange={(v) => patch({ unitReason: v })}
                  />
                ) : null
              }
            >
              <Select
                aria-label={`${prefix} ${def.unitWord.toLowerCase()}`}
                value={pos.unit}
                disabled={readOnly}
                onChange={(e) => patch({ unit: Number(e.target.value) })}
              >
                {def.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {unitLabel(book.kind, u.id)}
                  </option>
                ))}
              </Select>
            </EditableField>

              <EditableField
                id={`${which}-range`}
                label={`${def.rangeWord} from → to`}
                state={r.rangeEdited ? 'edited' : 'auto'}
                systemText={`${sys.from} → ${sys.to}`}
                onUndo={() => undo('range')}
                pulse={pulse('from') ?? pulse('to')}
                reason={
                  r.needsRangeReason && !readOnly ? (
                    <ReasonPicker<LessonReason>
                      field={`${which}-range`}
                      label={`More than ${scoringConfig.curriculum.rangeReasonThreshold} away from the system. Why?`}
                      value={edit?.rangeReason}
                      options={lessonReasonLabels}
                      onChange={(v) => patch({ rangeReason: v })}
                    />
                  ) : null
                }
              >
                <div className="flex items-center gap-1.5">
                  <Stepper
                    label={`${prefix} ${def.rangeWord.toLowerCase()} from`}
                    value={pos.from}
                    min={lo}
                    max={hi}
                    disabled={readOnly}
                    onChange={(n) => patch(n > pos.to ? { from: n, to: n } : { from: n })}
                  />
                  <span className="text-muted" aria-hidden>
                    →
                  </span>
                  <Stepper
                    label={`${prefix} ${def.rangeWord.toLowerCase()} to`}
                    value={pos.to}
                    min={lo}
                    max={hi}
                    disabled={readOnly}
                    onChange={(n) => patch(n < pos.from ? { from: n, to: n } : { to: n })}
                  />
                </div>
              </EditableField>

              <EditableField
                id={`${which}-stopped`}
                label="Stopped at"
                help={{ topic: 'Stopped at', text: helpTexts.features.stoppedAt }}
                state={r.stoppedEdited ? 'edited' : 'auto'}
                systemText={String(sys.stoppedAt)}
                onUndo={() => undo('stoppedAt')}
                pulse={pulse('stoppedAt')}
              >
                <Stepper
                  label={`${prefix} stopped at ${def.pointWord}`}
                  value={pos.stoppedAt}
                  min={lo}
                  max={hi}
                  disabled={readOnly}
                  onChange={(n) => patch({ stoppedAt: n })}
                />
              </EditableField>

            {r.review ? (
              <div className="px-2.5 pb-1 sm:col-span-2 xl:col-span-3">
                <ReviewChip
                  review={r.review}
                  text={
                    r.review === 'mismatch' && log
                      ? `Book record shows ${def.unitWord} ${log.unit}, ${def.rangeWord.toLowerCase()} ${log.from}–${log.to}. A monitor will check`
                      : undefined
                  }
                />
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-1 rounded-lg bg-soft px-3 py-2.5 text-[13px] text-muted">
            Not taught today, nothing to record.
            {s.addonBook.scheduledToday && scoringConfig.curriculum.addonRequiredEveryClass ? (
              <span className="mt-1 flex items-center gap-1.5 font-medium text-danger">
                <Icon name="alert" size={13} /> It was scheduled today: −1 Curriculum.
              </span>
            ) : null}
          </div>
        )}
      </div>

      <ProgressRow book={book} />
    </section>
  );
}
