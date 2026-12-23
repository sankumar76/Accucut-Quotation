/**
 * The one source of "now" (test strategy principle 3, coding standards section 10 "Dates").
 *
 * Code that needs the time takes a `Clock` instead of calling `new Date()`, so a test can set the time and move
 * it (a 15-minute lock-out, a 12-hour session) without waiting. Production passes `systemClock`.
 *
 * Times are stored in UTC and shown in `Asia/Kolkata` (coding standards section 10, "Dates"). `formatIst` (story 01.07) is the
 * one way a time reaches the screen, and every date it prints is `dd/mm/yyyy` (CR-02 item 4, A4); the whole-day helpers turn a date the person picked into the instants a filter needs.
 * Story 04.01 adds the parsing of a deadline.
 */

export interface Clock {
  /** The current instant. Returns a new `Date` each call, so a caller may keep or change it. */
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

/** A clock a test controls. */
export interface FixedClock extends Clock {
  /** Moves the clock forward by `milliseconds` (it never goes back). */
  advance(milliseconds: number): void;
  /** Sets the clock to an exact instant. */
  set(instant: Date): void;
}

/** A clock that stays where it is put until a test moves it. */
export function createFixedClock(start: Date): FixedClock {
  let current = start.getTime();
  return {
    now: () => new Date(current),
    advance(milliseconds) {
      if (milliseconds < 0) throw new RangeError('A clock only moves forward; use set() to jump.');
      current += milliseconds;
    },
    set(instant) {
      current = instant.getTime();
    },
  };
}

export const MILLISECONDS_PER_SECOND = 1_000;
export const MILLISECONDS_PER_MINUTE = 60 * MILLISECONDS_PER_SECOND;
export const MILLISECONDS_PER_HOUR = 60 * MILLISECONDS_PER_MINUTE;
export const MILLISECONDS_PER_DAY = 24 * MILLISECONDS_PER_HOUR;
const MINUTES_PER_HOUR = 60;

/** The portal's time zone (FR-088): every time on a screen, in an e-mail or in a file is shown in it. */
export const IST_TIME_ZONE = 'Asia/Kolkata';

/** India is UTC+05:30 all year and has no daylight saving time, so a whole IST day is always 24 hours. */
const IST_OFFSET_MILLISECONDS = 5.5 * MILLISECONDS_PER_HOUR;

const IST_LABEL = 'IST';

const IST_PARTS = new Intl.DateTimeFormat('en-US', {
  timeZone: IST_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function partOf(parts: ReadonlyArray<Intl.DateTimeFormatPart>, type: Intl.DateTimeFormatPartTypes): string {
  const found = parts.find((part) => part.type === type);
  if (found === undefined) throw new Error(`The date format has no ${type} part.`);
  return found.value;
}

/** The date of formatted parts as every screen, e-mail and file writes it: `dd/mm/yyyy`, day first, two digits for day and month (CR-02 item 4). The one place the order is decided. */
function dateOfParts(parts: ReadonlyArray<Intl.DateTimeFormatPart>): string {
  return `${partOf(parts, 'day')}/${partOf(parts, 'month')}/${partOf(parts, 'year')}`;
}

/**
 * A time as the screens write it: "06/11/2026, 17:00 IST" (STORY-01.07 AC-6; UX spec SCR-16; CR-02 item 4). The parts are put together
 * here, not taken from the locale's own pattern, so a change of the runtime's locale data cannot change the text.
 * An invalid date is a mistake in the code and throws.
 */
export function formatIst(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('formatIst needs a valid date.');
  const parts = IST_PARTS.formatToParts(date);
  return `${dateOfParts(parts)}, ${partOf(parts, 'hour')}:${partOf(parts, 'minute')} ${IST_LABEL}`;
}

/**
 * The day alone, as the subject of the daily digest writes it: "06/11/2026" (STORY-09.05 AC-4, SCR-22; CR-02 item 4). Built from the same parts as `formatIst`, so the two cannot disagree. An invalid date is a
 * mistake in the code and throws.
 */
export function formatIstDate(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('formatIstDate needs a valid date.');
  const parts = IST_PARTS.formatToParts(date);
  return dateOfParts(parts);
}

/**
 * The time of day alone, as a notice writes it: "10:42 IST" (STORY-05.08 AC-1, "Draft saved at 10:42 IST."). Built from the same parts as `formatIst`, so the two cannot disagree. An invalid
 * date is a mistake in the code and throws.
 */
export function formatIstTime(date: Date): string {
  if (Number.isNaN(date.getTime())) throw new RangeError('formatIstTime needs a valid date.');
  const parts = IST_PARTS.formatToParts(date);
  return `${partOf(parts, 'hour')}:${partOf(parts, 'minute')} ${IST_LABEL}`;
}

const IST_WEEKDAY = new Intl.DateTimeFormat('en-US', { timeZone: IST_TIME_ZONE, weekday: 'long' });

/**
 * A time with its weekday, as the Settings page writes the last good backup: "Sunday 01/11/2026, 02:00 IST" (STORY-02.09 AC-1; UX spec SCR-15). The weekday is the one in IST,
 * so 23:00 UTC on a Saturday reads Sunday. An invalid date throws, as in `formatIst`.
 */
export function formatIstWithWeekday(date: Date): string {
  const text = formatIst(date);
  return `${IST_WEEKDAY.format(date)} ${text}`;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const FIRST_YEAR = 2000;
const LAST_YEAR = 2999;

/** The day, month and year of a `YYYY-MM-DD` text that is a real calendar date in 2000 to 2999, or null. */
function calendarDateOf(isoDate: string): { readonly year: number; readonly month: number; readonly day: number } | null {
  const match = ISO_DATE.exec(isoDate);
  if (match === null) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < FIRST_YEAR || year > LAST_YEAR) return null;
  const probe = new Date(Date.UTC(year, month - 1, day));
  const isReal = probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
  return isReal ? { year, month, day } : null;
}

/** Is this a `YYYY-MM-DD` text for a real date (no 30 February)? The form a date field and a query string use. */
export function isIsoDate(text: string): boolean {
  return calendarDateOf(text) !== null;
}

/** The instant a day begins in IST (00:00 IST, which is 18:30 UTC the evening before). Throws for a text that is not a real date. */
export function startOfIstDay(isoDate: string): Date {
  const date = calendarDateOf(isoDate);
  if (date === null) throw new RangeError('startOfIstDay needs a real date written YYYY-MM-DD.');
  return new Date(Date.UTC(date.year, date.month - 1, date.day) - IST_OFFSET_MILLISECONDS);
}

const IST_TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * The instant of a wall-clock time in IST, as a person types it into a date field and a time field: `2026-11-09` and `23:30` is 18:00 UTC the same day,
 * `03:00` is 21:30 UTC the evening before (STORY-04.01 AC-2, NFR-015). `null` for a date that is not real or a time that is not `HH:mm` on a 24-hour clock,
 * so a form and a server can refuse it with a message instead of throwing.
 */
export function parseIstDateTime(isoDate: string, time: string): Date | null {
  const match = IST_TIME.exec(time);
  if (match === null || !isIsoDate(isoDate)) return null;
  const minutes = Number(match[1]) * MINUTES_PER_HOUR + Number(match[2]);
  return new Date(startOfIstDay(isoDate).getTime() + minutes * MILLISECONDS_PER_MINUTE);
}

/** The calendar year an instant falls in when read in IST: 2026-12-31 18:31 UTC is 00:01 on 1 January 2027 there, so its year is 2027 (STORY-04.01 AC-2). */
export function istYearOf(instant: Date): number {
  return new Date(instant.getTime() + IST_OFFSET_MILLISECONDS).getUTCFullYear();
}

/** The instant the day after begins in IST: the exclusive end of the day, so "to 06/11" includes everything on 06/11. */
export function startOfNextIstDay(isoDate: string): Date {
  return new Date(startOfIstDay(isoDate).getTime() + MILLISECONDS_PER_DAY);
}

/** The length of `YYYY-MM-DD`. */
const ISO_DATE_LENGTH = 10;

/** The calendar date an instant falls on when read in IST, as `YYYY-MM-DD`: 19:00 UTC on 15 November is 00:30 on 16 November there (STORY-07.01 AC-2, the date in an export's file name). */
export function istIsoDateOf(instant: Date): string {
  if (Number.isNaN(instant.getTime())) throw new RangeError('istIsoDateOf needs a valid date.');
  return new Date(instant.getTime() + IST_OFFSET_MILLISECONDS).toISOString().slice(0, ISO_DATE_LENGTH);
}

/** The same calendar date as `istIsoDateOf`, written `DD-MM-YYYY` (two digits for day and month): the date in an export's file name (CR-01 item 9, AQP-391). */
export function istDayMonthYearOf(instant: Date): string {
  const [year, month, day] = istIsoDateOf(instant).split('-');
  return `${day}-${month}-${year}`;
}

/** `YYYY-MM-DDTHH:mm` is 16 characters, and the time of day `HH:mm` starts after the `T` (index 11). */
const TIME_INPUT_START = 11;
const TIME_INPUT_END = 16;

/**
 * The time of day an instant has in IST as a time control holds it, `HH:mm`: 11:30 UTC is "17:00", and 18:00 UTC is "23:30" on the same IST day (STORY-04.07 AC-2, the form of edit mode
 * is filled with the stored deadline). The date control's half is `istIsoDateOf`; `parseIstDateTime` puts the two back together. An invalid date is a mistake in the code and throws.
 */
export function istTimeInputOf(instant: Date): string {
  if (Number.isNaN(instant.getTime())) throw new RangeError('istTimeInputOf needs a valid date.');
  return new Date(instant.getTime() + IST_OFFSET_MILLISECONDS).toISOString().slice(TIME_INPUT_START, TIME_INPUT_END);
}
