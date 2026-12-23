/**
 * The rules of the time field (AQP-524; DL-525): a time of day typed as hours (1 to 12), minutes (00 to 59) and AM or PM, which is kept and sent as 24-hour "HH:mm". Pure, so a test calls every rule with no browser,
 * and `components/ui/time-field.tsx` only draws what these functions answer.
 *
 * **Empty until typed.** Hours and minutes start empty. AM or PM starts as AM, so a person who types "5" and "30" has a time without reaching the third part. The value is `''`, which the form reads as "no time"
 * (the same required rule as before), unless **both** hours and minutes are complete: a field with only the hours, or only the minutes, never gives a time.
 *
 * **12 and 24 hours.** 12:xx AM is 00:xx, 1:xx to 11:xx AM are the same hour, 12:xx PM is 12:xx, and 1:xx to 11:xx PM are 13:xx to 23:xx (`formatTime24`, `parseTime24`).
 *
 * **Typing.** A digit goes into the part that has the focus and moves on when that part cannot take another digit: an hour of 2 to 9 at once, an hour of 10 to 12 on the second digit; a minute of 6 to 9 at once (06 to 09),
 * a minute of 00 to 59 on the second digit. A first digit that may start two (hours 0 and 1, minutes 0 to 5) waits: it is *pending* until the next digit or until the part is left.
 */

import { assertNever } from './assert-never';

export type Period = 'AM' | 'PM';
export type Segment = 'hour' | 'minute' | 'period';

/** What the three parts hold. `hour` and `minute` are digits as typed (`''` is empty); `period` is never empty. */
export interface TimeSegments {
  readonly hour: string;
  readonly minute: string;
  readonly period: Period;
}

export const EMPTY_TIME: TimeSegments = { hour: '', minute: '', period: 'AM' };

const MIN_HOUR = 1;
const MAX_HOUR = 12;
const MIN_MINUTE = 0;
const MAX_MINUTE = 59;
const NOON = 12;
const FORM_VALUE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const pad = (n: number): string => String(n).padStart(2, '0');

/** The hour as a whole number when it is one of 1 to 12, else `undefined`. */
function hourOf(segments: TimeSegments): number | undefined {
  const hour = Number(segments.hour);
  return segments.hour !== '' && Number.isInteger(hour) && hour >= MIN_HOUR && hour <= MAX_HOUR ? hour : undefined;
}

/** The minute as a whole number when it is complete (two digits, 00 to 59), else `undefined`: one digit may still be the start of two. */
function minuteOf(segments: TimeSegments): number | undefined {
  const minute = Number(segments.minute);
  return segments.minute.length === 2 && Number.isInteger(minute) && minute >= MIN_MINUTE && minute <= MAX_MINUTE ? minute : undefined;
}

/** The 24-hour "HH:mm" the form keeps, or `''` when the hours or the minutes are missing or not complete: a half-typed field never gives a time. */
export function formatTime24(segments: TimeSegments): string {
  const hour = hourOf(segments);
  const minute = minuteOf(segments);
  if (hour === undefined || minute === undefined) return '';
  const hour24 = (hour % NOON) + (segments.period === 'PM' ? NOON : 0);
  return `${pad(hour24)}:${pad(minute)}`;
}

/** The three parts of a 24-hour "HH:mm" value; a value that is not one (the empty one included) is the empty field. */
export function parseTime24(value: string): TimeSegments {
  const match = FORM_VALUE.exec(value);
  if (match === null) return EMPTY_TIME;
  const hour24 = Number(match[1]);
  const hour12 = hour24 % NOON === 0 ? NOON : hour24 % NOON;
  return { hour: String(hour12), minute: pad(Number(match[2])), period: hour24 >= NOON ? 'PM' : 'AM' };
}

/**
 * The character a person typed, from what a box held and what it holds after the change. A box's text is selected when it is entered, so usually the new text is that one character; when the caret was put inside the
 * text instead, the character is the one inserted (the first place where the two differ). Text that did not grow is a replacement, and its last character is the one typed.
 */
export function insertedCharOf(before: string, after: string): string {
  if (after.length > before.length) {
    let place = 0;
    while (place < before.length && before[place] === after[place]) place += 1;
    return after[place] ?? '';
  }
  return after.slice(-1);
}

/** What typing a digit did: the new parts, whether the first digit is waiting for a second, and whether the focus moves to the next part. */
export interface Typing {
  readonly segments: TimeSegments;
  readonly pending: boolean;
  readonly advance: boolean;
}

/**
 * A digit typed into the hours or the minutes. `pending` says the part holds a first digit typed just now that may be followed by a second; it is false after the focus has left and come back, so a digit then starts the
 * part afresh.
 */
export function typeDigit(segment: 'hour' | 'minute', segments: TimeSegments, pending: boolean, digit: string): Typing {
  if (!/^\d$/.test(digit)) return { segments, pending, advance: false };
  return segment === 'hour' ? typeHourDigit(segments, pending, digit) : typeMinuteDigit(segments, pending, digit);
}

function typeHourDigit(segments: TimeSegments, pending: boolean, digit: string): Typing {
  const waiting = pending && (segments.hour === '0' || segments.hour === '1');
  if (waiting) {
    if (segments.hour === '0') {
      // 0 then 1 to 9 is the hour 1 to 9; 0 then 0 is still nothing.
      return digit === '0' ? { segments, pending: true, advance: false } : { segments: { ...segments, hour: digit }, pending: false, advance: true };
    }
    const both = Number(`1${digit}`);
    // 1 then 0, 1 or 2 is 10, 11 or 12; 1 then 3 to 9 cannot be an hour, so that digit starts the part afresh as the hour 3 to 9.
    if (both <= MAX_HOUR) return { segments: { ...segments, hour: String(both) }, pending: false, advance: true };
    return { segments: { ...segments, hour: digit }, pending: false, advance: true };
  }
  if (digit === '0' || digit === '1') return { segments: { ...segments, hour: digit }, pending: true, advance: false };
  return { segments: { ...segments, hour: digit }, pending: false, advance: true };
}

function typeMinuteDigit(segments: TimeSegments, pending: boolean, digit: string): Typing {
  if (pending && segments.minute.length === 1) return { segments: { ...segments, minute: `${segments.minute}${digit}` }, pending: false, advance: true };
  // A first digit of 0 to 5 may be followed by another; a 6 to 9 can only be the units of 06 to 09.
  if (Number(digit) <= 5) return { segments: { ...segments, minute: digit }, pending: true, advance: false };
  return { segments: { ...segments, minute: `0${digit}` }, pending: false, advance: true };
}

/** A letter typed into AM or PM: A is AM and P is PM, in either case. Any other letter changes nothing (`null`). */
export function typePeriodLetter(segments: TimeSegments, letter: string): TimeSegments | null {
  const lower = letter.toLowerCase();
  if (lower === 'a') return { ...segments, period: 'AM' };
  if (lower === 'p') return { ...segments, period: 'PM' };
  return null;
}

/**
 * Up (`1`) or Down (`-1`) on a part. Hours go 1 to 12 and round (up from 12 is 1, down from 1 is 12); an empty hour goes to 1 on Up and to 12 on Down. Minutes go 00 to 59 and round; an empty minute goes to 00 on Up and
 * to 59 on Down. AM or PM changes to the other on either arrow.
 */
export function stepSegment(segment: Segment, segments: TimeSegments, direction: 1 | -1): TimeSegments {
  switch (segment) {
    case 'hour': {
      const hour = hourOf(segments);
      const next = hour === undefined ? (direction === 1 ? MIN_HOUR : MAX_HOUR) : direction === 1 ? (hour === MAX_HOUR ? MIN_HOUR : hour + 1) : hour === MIN_HOUR ? MAX_HOUR : hour - 1;
      return { ...segments, hour: String(next) };
    }
    case 'minute': {
      const minute = minuteOf(segments);
      const next = minute === undefined ? (direction === 1 ? MIN_MINUTE : MAX_MINUTE) : direction === 1 ? (minute === MAX_MINUTE ? MIN_MINUTE : minute + 1) : minute === MIN_MINUTE ? MAX_MINUTE : minute - 1;
      return { ...segments, minute: pad(next) };
    }
    case 'period':
      return { ...segments, period: segments.period === 'AM' ? 'PM' : 'AM' };
    default:
      return assertNever(segment, 'segment');
  }
}

/** Backspace or Delete on a part: the hours and the minutes become empty, and AM or PM goes back to AM (it is never empty). */
export function clearSegment(segment: Segment, segments: TimeSegments): TimeSegments {
  switch (segment) {
    case 'hour':
      return { ...segments, hour: '' };
    case 'minute':
      return { ...segments, minute: '' };
    case 'period':
      return { ...segments, period: 'AM' };
    default:
      return assertNever(segment, 'segment');
  }
}

/** When a part is left: a single minute digit is the units of 00 to 09 ("5" is 05), and an hour of 0 is no hour. */
export function settleSegments(segments: TimeSegments): TimeSegments {
  return {
    ...segments,
    hour: segments.hour === '0' ? '' : segments.hour,
    minute: segments.minute.length === 1 ? `0${segments.minute}` : segments.minute,
  };
}

/** What a part tells assistive technology (`role="spinbutton"`): the number, its least and greatest, and the words. `now` is absent while the part is empty. */
export interface SegmentAria {
  readonly now: number | undefined;
  readonly min: number;
  readonly max: number;
  readonly text: string;
}

export function ariaOfSegment(segment: Segment, segments: TimeSegments, emptyText: string): SegmentAria {
  switch (segment) {
    case 'hour': {
      const hour = hourOf(segments);
      return { now: hour, min: MIN_HOUR, max: MAX_HOUR, text: hour === undefined ? emptyText : String(hour) };
    }
    case 'minute': {
      const minute = Number(segments.minute);
      const typed = segments.minute !== '' && Number.isInteger(minute) && minute >= MIN_MINUTE && minute <= MAX_MINUTE;
      return { now: typed ? minute : undefined, min: MIN_MINUTE, max: MAX_MINUTE, text: typed ? pad(minute) : emptyText };
    }
    case 'period':
      // AM is 0 and PM is 1, so the number moves with the arrows; the words are what is read.
      return { now: segments.period === 'AM' ? 0 : 1, min: 0, max: 1, text: segments.period };
    default:
      return assertNever(segment, 'segment');
  }
}
