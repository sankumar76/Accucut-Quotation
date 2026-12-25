import { describe, expect, it } from 'vitest';

import { createTimeInput, EMPTY_TIME, formatTime24, type Segment, type TimeInput, type TimeInputResult, type TimeSegments } from '@/lib/time-field';

/**
 * DEF-238 (AQP-665): the deadline time field lost the second digit typed (11:35 was kept as 11:03, and 09 emptied the hours). When the second digit completes a box, the field moves the focus to the next box at once; the box
 * that loses the focus runs its blur handler in the same event, **before** the page has drawn again, so a blur that reads what the last drawing showed settles a half-typed first digit and overwrites the digit just
 * typed. `createTimeInput` is the input handling without the page: it holds the latest parts itself, so every handler (typing, a blur, an arrow) starts from what the one before it left. These tests drive it the way the
 * browser does, the focus moving (a blur, then a focus) inside the event that completed a box, with no drawing between. The rules themselves are in `time-field.test.ts`. Every time here is invented.
 */

const ORDER: ReadonlyArray<Segment> = ['hour', 'minute', 'period'];

/** One person at the keyboard: a box that has the focus, and the text it held when the focus came to it (a box's text is selected when it is entered, so the first character typed replaces it). */
class Typist {
  readonly input: TimeInput;
  readonly emitted: string[] = [];
  private box: Segment | null = null;
  private replaced = false;

  constructor(start: TimeSegments = EMPTY_TIME) {
    this.input = createTimeInput(start);
  }

  private take(result: TimeInputResult): TimeInputResult {
    if (result.value !== null) this.emitted.push(result.value);
    return result;
  }

  /** The focus goes to a box: the box that had it is left first (its blur), then the new one is entered (its focus), as the browser does in `focus()`. */
  focus(segment: Segment): void {
    if (this.box !== null) this.take(this.input.leave());
    this.input.enter();
    this.box = segment;
    this.replaced = true;
  }

  /** A character typed into the box that has the focus. When it completes the box, the focus moves on in the same event, with no drawing in between. */
  press(character: string): void {
    const segment = this.box;
    if (segment === null) throw new Error('no box has the focus');
    const before = this.input.segments[segment];
    const text = this.replaced ? character : `${before}${character}`;
    this.replaced = false;
    const result = this.take(this.input.type(segment, text));
    const next = ORDER[ORDER.indexOf(segment) + 1];
    if (result.advance && next !== undefined) this.focus(next);
  }

  /** Types a whole time as "HHMM" and the letter, from the hours box. */
  typeTime(keys: string): void {
    this.focus('hour');
    for (const character of keys) {
      if (/\d/.test(character)) this.press(character);
      else {
        // The letter goes to the AM or PM box, which is reached by the focus moving from the minutes (or by a click).
        if (this.box !== 'period') this.focus('period');
        this.press(character);
      }
    }
    // The person leaves the field (Tab or a click elsewhere).
    this.take(this.input.leave());
    this.box = null;
  }

  get value(): string {
    return formatTime24(this.input.segments);
  }
}

describe('typing a time box by box, the focus moving as soon as a box is complete (DEF-238)', () => {
  it.each([
    ['11:35 AM: the minute 35 is kept, not 03', '1135A', '11:35', { hour: '11', minute: '35', period: 'AM' }],
    ['9:05 AM: the hour 09 is kept as 9 and the minute 05 as 05', '0905A', '09:05', { hour: '9', minute: '05', period: 'AM' }],
    ['9:45 PM', '0945P', '21:45', { hour: '9', minute: '45', period: 'PM' }],
    ['12:10 AM is 00:10', '1210A', '00:10', { hour: '12', minute: '10', period: 'AM' }],
    ['12:59 PM', '1259P', '12:59', { hour: '12', minute: '59', period: 'PM' }],
    ['1:01 AM: both digits of the minute after a 0', '0101A', '01:01', { hour: '1', minute: '01', period: 'AM' }],
    ['10:00 AM (the case the old specs typed)', '1000A', '10:00', { hour: '10', minute: '00', period: 'AM' }],
  ])('%s', (_name, keys, value, segments) => {
    const typist = new Typist();
    typist.typeTime(keys);
    expect(typist.input.segments).toEqual(segments);
    expect(typist.value).toBe(value);
  });

  it('keeps every minute from 00 to 59 as typed, two digits each, in the hour 11', () => {
    for (let minute = 0; minute < 60; minute += 1) {
      const text = String(minute).padStart(2, '0');
      const typist = new Typist();
      typist.typeTime(`11${text}A`);
      expect(typist.input.segments.minute, `typing the minute ${text}`).toBe(text);
      expect(typist.value, `typing 11:${text} AM`).toBe(`11:${text}`);
    }
  });

  it('keeps every hour from 01 to 12 as typed, with the minutes 35', () => {
    for (let hour = 1; hour <= 12; hour += 1) {
      const typist = new Typist();
      typist.typeTime(`${String(hour).padStart(2, '0')}35A`);
      expect(typist.input.segments.hour, `typing the hour ${hour}`).toBe(String(hour));
      expect(typist.input.segments.minute).toBe('35');
    }
  });

  it('gives the form the time once, when the second minute digit is typed, and never a half-typed or a wrong one on the way', () => {
    const typist = new Typist();
    typist.typeTime('1135A');
    expect(typist.emitted).toEqual(['11:35']);
  });

  it('gives the form the new time when a typed time replaces one that was there, the last thing it is told being that time', () => {
    const typist = new Typist({ hour: '10', minute: '00', period: 'AM' });
    typist.typeTime('0905A');
    expect(typist.value).toBe('09:05');
    expect(typist.emitted.at(-1)).toBe('09:05');
  });
});

describe('leaving a box that holds a first digit that may still be followed by another', () => {
  it('turns a lone minute digit into the units of 00 to 09, and an hour of 0 into no hour', () => {
    const minute = new Typist();
    minute.focus('hour');
    minute.press('5');
    minute.press('3');
    minute.focus('period');
    expect(minute.input.segments).toEqual({ hour: '5', minute: '03', period: 'AM' });
    expect(minute.value).toBe('05:03');

    const hour = new Typist();
    hour.focus('hour');
    hour.press('0');
    hour.focus('minute');
    expect(hour.input.segments.hour).toBe('');
  });

  it('says nothing to the form when leaving changes nothing', () => {
    const typist = new Typist({ hour: '11', minute: '35', period: 'AM' });
    typist.focus('hour');
    typist.focus('minute');
    typist.focus('period');
    expect(typist.emitted).toEqual([]);
    expect(typist.value).toBe('11:35');
  });
});

describe('the other keys start from the latest parts too', () => {
  it('Up and Down, Backspace and the letter P each change the parts the typing just left', () => {
    const input = createTimeInput(EMPTY_TIME);
    input.type('hour', '9');
    input.type('minute', '4');
    // The second minute digit and an arrow with no drawing between: the arrow sees the minute 45.
    input.type('minute', '45');
    expect(input.step('minute', 1).segments.minute).toBe('46');
    expect(input.step('hour', -1).segments.hour).toBe('8');
    expect(input.type('period', 'AMP').segments.period).toBe('PM');
    expect(input.clear('minute').segments.minute).toBe('');
    expect(formatTime24(input.segments)).toBe('');
  });

  it('follows a value the form gives (a time to start from, a reset), and goes on typing from it', () => {
    const input = createTimeInput(EMPTY_TIME);
    input.reset({ hour: '3', minute: '30', period: 'PM' });
    expect(input.segments).toEqual({ hour: '3', minute: '30', period: 'PM' });
    // The form's own value is not news to the form: nothing is given back for it.
    expect(input.leave().value).toBeNull();
    expect(input.step('minute', 1).value).toBe('15:31');
  });
});
