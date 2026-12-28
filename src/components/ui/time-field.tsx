'use client';

import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent, type SyntheticEvent } from 'react';

import { cn } from '@/lib/cn';
import { ariaOfSegment, createTimeInput, formatTime24, parseTime24, type Segment, type TimeInputResult, type TimeSegments } from '@/lib/time-field';

import { EMPTY_SEGMENT, HOURS_NAME, MINUTES_NAME, PERIOD_NAME, SEGMENT_PLACEHOLDER } from './time-field-texts';

/**
 * A time of day as three boxes, hours, minutes and AM or PM (AQP-524, DL-525), in place of the browser's `<input type="time">`, whose third box people did not notice they had to fill. The value the form
 * keeps and gets back is **24-hour "HH:mm"**, and `''` while the hours or the minutes are empty or half typed (`lib/time-field.ts` holds every rule: this file draws and listens).
 *
 * Hours and minutes are empty until typed. AM or PM starts as AM: A sets AM, P sets PM, and Up or Down change it. Up and Down also step the hours and the minutes, a digit moves to the next box when the
 * box cannot take another, and Backspace or Delete empties the box. Left and Right move between the boxes, and Tab does too.
 *
 * **Each box is a spinbutton** (`role="spinbutton"` on a text input, so a phone shows its number pad): it has `aria-valuenow`, `aria-valuemin`, `aria-valuemax` and `aria-valuetext`, and a name made of the field's own label
 * and the part ("Deadline time, hours"). The label's `for` lands on the hours box (`id`). The description (`aria-describedby`) and the error (`aria-invalid`) are on every box. A box is 44 px high (`--control-h`), and the
 * focus ring is the page's own `:focus-visible`.
 *
 * **Every handler goes through `createTimeInput`** (DEF-238, AQP-665), which holds the latest parts. A box that is completed moves the focus to the next one inside the same event, so the box that loses it runs its
 * blur handler before the page is drawn again; a handler that read the parts of the last drawing settled a half-typed digit over the one just typed (11:35 became 11:03). The `segments` state is only what is drawn.
 */

export interface TimeFieldProps {
  /** The id the label's `for` names: it goes to the hours box. */
  readonly id: string;
  readonly name: string;
  /** The field's visible label, which starts the name of each box. */
  readonly label: string;
  /** 24-hour "HH:mm", or `''` for no time. */
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly required?: boolean;
  readonly disabled?: boolean;
  readonly 'aria-describedby'?: string | undefined;
  readonly 'aria-invalid'?: boolean | undefined;
  readonly className?: string;
}

const ORDER: ReadonlyArray<Segment> = ['hour', 'minute', 'period'];
const PART_NAMES: Readonly<Record<Segment, string>> = { hour: HOURS_NAME, minute: MINUTES_NAME, period: PERIOD_NAME };
const SEGMENT_BOX =
  'h-full w-(--control-h) min-w-0 rounded-sm bg-transparent text-center text-body text-ink tabular-nums placeholder:text-ink-3 focus:bg-surface-2 disabled:cursor-not-allowed disabled:text-ink-3';

export function TimeField({ id, name, label, value, onChange, required = false, disabled = false, 'aria-describedby': describedBy, 'aria-invalid': invalid, className }: TimeFieldProps) {
  const [input] = useState(() => createTimeInput(parseTime24(value)));
  const [segments, setSegments] = useState<TimeSegments>(input.segments);
  const hour = useRef<HTMLInputElement>(null);
  const minute = useRef<HTMLInputElement>(null);
  const period = useRef<HTMLInputElement>(null);
  const boxes: Readonly<Record<Segment, typeof hour>> = { hour, minute, period };

  // The form changed the value (a time to start from, a reset): the boxes follow it. A value the boxes made themselves is the same, so this does nothing while typing.
  if (value !== formatTime24(segments)) setSegments(parseTime24(value));
  // What is drawn is what the input handling holds from here on, and the form's value is not news to the form.
  useEffect(() => {
    input.reset(segments);
  }, [input, segments]);

  function take(result: TimeInputResult): void {
    setSegments(result.segments);
    if (result.value !== null) onChange(result.value);
  }

  function move(from: Segment, by: 1 | -1): void {
    const target = ORDER[ORDER.indexOf(from) + by];
    if (target !== undefined) boxes[target].current?.focus();
  }

  function onType(segment: Segment, event: ChangeEvent<HTMLInputElement>): void {
    const result = input.type(segment, event.target.value);
    take(result);
    if (result.advance) move(segment, 1);
  }

  function onKeyDown(segment: Segment, event: KeyboardEvent<HTMLInputElement>): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowUp':
      case 'ArrowDown':
        event.preventDefault();
        take(input.step(segment, event.key === 'ArrowUp' ? 1 : -1));
        break;
      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        take(input.clear(segment));
        break;
      case 'ArrowLeft':
      case 'ArrowRight':
        event.preventDefault();
        move(segment, event.key === 'ArrowRight' ? 1 : -1);
        break;
      default:
        break;
    }
  }

  function onFocus(event: SyntheticEvent<HTMLInputElement>): void {
    input.enter();
    event.currentTarget.select();
  }

  function onBlur(): void {
    take(input.leave());
  }

  function box(segment: Segment) {
    const aria = ariaOfSegment(segment, segments, EMPTY_SEGMENT);
    return (
      <input
        ref={boxes[segment]}
        id={segment === 'hour' ? id : `${id}-${segment}`}
        type="text"
        role="spinbutton"
        inputMode={segment === 'period' ? 'text' : 'numeric'}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        disabled={disabled}
        aria-label={`${label}, ${PART_NAMES[segment]}`}
        aria-valuemin={aria.min}
        aria-valuemax={aria.max}
        aria-valuenow={aria.now}
        aria-valuetext={aria.text}
        aria-describedby={describedBy}
        aria-invalid={invalid === true ? true : undefined}
        aria-required={required && segment !== 'period' ? true : undefined}
        placeholder={segment === 'period' ? undefined : SEGMENT_PLACEHOLDER}
        value={segments[segment]}
        className={SEGMENT_BOX}
        onChange={(event) => onType(segment, event)}
        onKeyDown={(event) => onKeyDown(segment, event)}
        onFocus={onFocus}
        onClick={onFocus}
        onBlur={onBlur}
      />
    );
  }

  return (
    <div
      role="group"
      aria-label={label}
      data-slot="time-field"
      className={cn(
        // The outline is an inset ring, not a border: a border takes 2 px of the height and the boxes inside would measure 42 px, under the 44 px of every control (NFR-017); a ring takes none.
        'flex h-(--control-h) w-full min-w-0 items-center justify-center gap-s-1 rounded-md bg-surface px-s-2 text-body text-ink ring-1 ring-border-strong ring-inset hover:ring-ink-2 compact-fine:h-(--compact-field-h)',
        'has-[[aria-invalid=true]]:bg-danger-soft has-[[aria-invalid=true]]:ring-2 has-[[aria-invalid=true]]:ring-danger',
        'has-disabled:bg-surface-2 has-disabled:ring-border',
        className,
      )}
    >
      <input type="hidden" name={name} value={value} />
      {box('hour')}
      <span aria-hidden="true">:</span>
      {box('minute')}
      {box('period')}
    </div>
  );
}
