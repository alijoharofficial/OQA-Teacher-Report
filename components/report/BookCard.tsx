'use client';

import { Chip } from '@/components/ui/Chip';
import { Select, Stepper, Toggle } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Tooltip } from '@/components/ui/Tooltip';
import {
  addonTaught,
  books,
  findUnit,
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
import { Card } from './Card';

function ProgressRow({ book }: { book: BookRecord }) {
  const def = books[book.kind];
  const p = book.progress;
  const word = book.kind === 'quran' ? 'Surah' : def.unitWord;
  return (
    <div className="mt-4 rounded-xl bg-soft px-3.5 py-3">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium text-ink">
          {word} {p.current} of {p.total}
          {book.kind === 'quran' ? <span className="font-normal text-muted"> in this level</span> : null}
        </span>
        {p.daysBehind > 0 ? (
          <Chip tone="danger" size="sm" icon="clock">
            Behind by {p.daysBehind} days
          </Chip>
        ) : (
          <Chip tone="success" size="sm" icon="check">
            On track
          </Chip>
        )}
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-card"
        role="progressbar"
        aria-label={`${def.title} progress`}
        aria-valuemin={0}
        aria-valuemax={p.total}
        aria-valuenow={p.current}
      >
        <div className="h-full rounded-full bg-accent" style={{ width: `${(p.current / p.total) * 100}%` }} />
      </div>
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

  return (
    <Card
      title={which === 'main' ? 'Main book' : 'Add-on book'}
      action={
        <Tooltip align="end" label="Book is locked" content="Set by your student's study plan">
          <Chip tone="locked" icon="lock">
            {def.title}
          </Chip>
        </Tooltip>
      }
    >
      {which === 'addon' ? (
        <EditableField
          id="addon-taught"
          label="Taught today?"
          state={taught !== s.addonBook.taughtSystem ? 'edited' : 'auto'}
          systemText={s.addonBook.taughtSystem ? 'Yes' : 'No'}
          onUndo={() => undo('taught')}
          pulse={pulse('taught')}
          className="-mx-3 -mt-3"
        >
          <Toggle
            checked={taught}
            label="Add-on taught today"
            disabled={readOnly}
            onChange={(v) => patch({ taught: v })}
          />
          {!taught && s.addonBook.scheduledToday && scoringConfig.curriculum.addonRequiredEveryClass ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-danger">
              <Icon name="alert" size={13} /> It was scheduled today, so skipping it costs 1 point in Curriculum.
            </p>
          ) : null}
        </EditableField>
      ) : null}

      {taught ? (
        <div className="-mx-3 grid gap-1">
          <EditableField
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
                  label={`That's more than ${scoringConfig.curriculum.rangeReasonThreshold} away from the system. Why?`}
                  value={edit?.rangeReason}
                  options={lessonReasonLabels}
                  onChange={(v) => patch({ rangeReason: v })}
                />
              ) : null
            }
          >
            <div className="flex flex-wrap items-center gap-2">
              <Stepper
                label={`${prefix} ${def.rangeWord.toLowerCase()} from`}
                value={pos.from}
                min={lo}
                max={hi}
                disabled={readOnly}
                onChange={(n) => patch(n > pos.to ? { from: n, to: n } : { from: n })}
              />
              <Icon name="chevronDown" size={16} className="-rotate-90 text-muted" />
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
            label={`Stopped at (${def.pointWord})`}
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
            <div className="px-3 pt-1">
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
        <p className="mt-3 rounded-xl bg-soft px-3.5 py-3 text-sm text-muted">Not taught today. Nothing to record.</p>
      )}

      <ProgressRow book={book} />
    </Card>
  );
}
