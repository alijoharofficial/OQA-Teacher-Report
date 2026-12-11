'use client';

import { useState } from 'react';
import { Chip } from '@/components/ui/Chip';
import { Select, TextArea } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import {
  attendanceLabels,
  attendanceOptions,
  attendanceReasonLabels,
  helpTexts,
  otherTextMax,
  type AttendanceReason,
  type AttendanceStatus,
} from '@/lib/report';
import { EditableField, ReasonPicker } from './EditableField';
import { useReport } from './ReportContext';

/** Attendance status: the auto value as a chip with a pencil; editing needs a reason. */
export function AttendanceField() {
  const { state, dispatch, readOnly, missing } = useReport();
  const auto = state.session.autoAttendance;
  const edit = state.edits.attendance;
  const value = edit?.value ?? auto;
  const edited = !!edit;
  const [open, setOpen] = useState(false);
  const showSelect = !readOnly && (open || edited);

  const set = (patch: Partial<NonNullable<typeof edit>>) =>
    dispatch({ type: 'attendance', edit: { value, ...edit, ...patch } });

  return (
    <EditableField
      id="attendance"
      label="Attendance status"
      help={{ topic: 'Attendance', text: helpTexts.features.attendance }}
      state={edited ? 'edited' : 'auto'}
      systemText={attendanceLabels[auto]}
      onUndo={() => {
        dispatch({ type: 'attendance', edit: null });
        setOpen(false);
      }}
      pulse={state.pulses.attendance}
      review={edited ? 'needs_review' : null}
      reason={
        edited && !readOnly ? (
          <div className="grid gap-2">
            <ReasonPicker<AttendanceReason>
              field="attendance"
              label="Why did you change it?"
              value={edit.reason}
              options={attendanceReasonLabels}
              onChange={(reason) => set({ reason })}
            />
            {edit.reason === 'other' ? (
              <TextArea
                label="Short reason"
                value={edit.otherText ?? ''}
                max={otherTextMax}
                rows={2}
                placeholder="Tell the monitor what happened"
                invalid={missing.some((m) => m.field === 'attendance') && !edit.otherText?.trim()}
                onChange={(otherText) => set({ otherText })}
              />
            ) : null}
          </div>
        ) : null
      }
    >
      {showSelect ? (
        <Select
          aria-label="Attendance status"
          value={value}
          data-autofocus
          onChange={(e) => {
            const v = e.target.value as AttendanceStatus;
            dispatch({ type: 'attendance', edit: v === auto ? null : { value: v, reason: edit?.reason, otherText: edit?.otherText } });
          }}
        >
          {attendanceOptions.map((o) => (
            <option key={o} value={o}>
              {attendanceLabels[o]}
            </option>
          ))}
        </Select>
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          <Chip tone="neutral" className="text-sm">
            {attendanceLabels[value]}
          </Chip>
          {!readOnly ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-sm font-medium text-accent transition hover:bg-accent-soft"
            >
              <Icon name="pencil" size={14} /> Change
            </button>
          ) : null}
        </span>
      )}
    </EditableField>
  );
}
