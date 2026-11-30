import { describe, expect, it } from 'vitest';

import {
  ariaOfSegment,
  clearSegment,
  EMPTY_TIME,
  formatTime24,
  insertedCharOf,
  parseTime24,
  settleSegments,
  stepSegment,
  typeDigit,
  typePeriodLetter,
  type Period,
  type Segment,
  type TimeSegments,
  type Typing,
} from '@/lib/time-field';

/**
 * The rules of the time field (AQP-524, DL-525): 12-hour hours, minutes and AM or PM kept as 24-hour "HH:mm". A wrong 12-to-24 conversion would set a deadline 12 hours wrong, so the conversion is tested at its
 * edges and over every minute of the day; a field with only the hours or only the minutes never gives a time. Every value is invented.
 */

const at = (hour: string, minute: string, period: Period = 'AM'): TimeSegments => ({ hour, minute, period });

/** Types the digits one after another into a box, as a person does, and answers the last result (the box's pending digit is carried from one to the next). */
function typeAll(segment: 'hour' | 'minute', digits: string, from: TimeSegments = EMPTY_TIME): Typing {
  let state: Typing = { segments: from, pending: false, advance: false };
  for (const digit of digits) state = typeDigit(segment, state.segments, state.pending, digit);
  return state;
}

describe('12-hour to 24-hour conversion (the edges that would set a deadline 12 hours wrong)', () => {
  it.each([
    ['12:00 AM is 00:00', at('12', '00', 'AM'), '00:00'],
    ['12:30 AM is 00:30', at('12', '30', 'AM'), '00:30'],
    ['12:59 AM is 00:59', at('12', '59', 'AM'), '00:59'],
    ['1:00 AM is 01:00', at('1', '00', 'AM'), '01:00'],
    ['11:59 AM is 11:59', at('11', '59', 'AM'), '11:59'],
    ['12:00 PM is 12:00', at('12', '00', 'PM'), '12:00'],
    ['12:45 PM is 12:45', at('12', '45', 'PM'), '12:45'],
    ['1:00 PM is 13:00', at('1', '00', 'PM'), '13:00'],
    ['5:30 PM is 17:30', at('5', '30', 'PM'), '17:30'],
    ['11:59 PM is 23:59', at('11', '59', 'PM'), '23:59'],
  ])('%s', (_name, segments, expected) => {
    expect(formatTime24(segments)).toBe(expected);
  });

  it.each([
    ['00:00', at('12', '00', 'AM')],
    ['00:05', at('12', '05', 'AM')],
    ['01:00', at('1', '00', 'AM')],
    ['11:59', at('11', '59', 'AM')],
    ['12:00', at('12', '00', 'PM')],
    ['12:30', at('12', '30', 'PM')],
    ['13:00', at('1', '00', 'PM')],
    ['23:59', at('11', '59', 'PM')],
  ])('reads %s as the parts %j', (value, expected) => {
    expect(parseTime24(value)).toEqual(expected);
  });

  it('gives back the same "HH:mm" for every minute of the day (parse then format)', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      for (let minute = 0; minute < 60; minute += 1) {
        const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        expect(formatTime24(parseTime24(value)), value).toBe(value);
      }
    }
  });

  it.each(['', '9:00', '24:00', '12:60', '12:5', 'ab:cd', '12-30', ' 12:30', '12:30 '])('reads "%s" as the empty field', (value) => {
    expect(parseTime24(value)).toEqual(EMPTY_TIME);
  });
});

describe('an empty or half-typed field never sends a time', () => {
  it('is empty at the start, with AM chosen', () => {
    expect(EMPTY_TIME).toEqual({ hour: '', minute: '', period: 'AM' });
    expect(formatTime24(EMPTY_TIME)).toBe('');
  });

  it.each([
    ['only the hours', at('5', '')],
    ['only the minutes', at('', '30')],
    ['only AM or PM chosen', at('', '', 'PM')],
    ['hours and PM, no minutes', at('5', '', 'PM')],
    ['minutes of one digit, which may still be the start of two', at('5', '3')],
    ['an hour of 0', at('0', '30')],
    ['an hour above 12', at('13', '30')],
    ['minutes above 59', at('5', '60')],
    ['letters in the hours', at('x', '30')],
  ])('gives no time for %s', (_name, segments) => {
    expect(formatTime24(segments)).toBe('');
  });
});

describe('typing the hours', () => {
  it.each([
    ['2', '2'],
    ['5', '5'],
    ['9', '9'],
  ])('the digit %s is the hour %s and moves on at once', (digits, hour) => {
    const typed = typeAll('hour', digits);
    expect(typed.segments.hour).toBe(hour);
    expect(typed.advance).toBe(true);
    expect(typed.pending).toBe(false);
  });

  it.each(['0', '1'])('a first %s waits for a second digit and does not move on', (digit) => {
    const typed = typeAll('hour', digit);
    expect(typed.segments.hour).toBe(digit);
    expect(typed.pending).toBe(true);
    expect(typed.advance).toBe(false);
  });

  it.each([
    ['10', '10'],
    ['11', '11'],
    ['12', '12'],
    ['01', '1'],
    ['05', '5'],
    ['09', '9'],
  ])('the digits %s make the hour %s and move on', (digits, hour) => {
    const typed = typeAll('hour', digits);
    expect(typed.segments.hour).toBe(hour);
    expect(typed.advance).toBe(true);
    expect(typed.pending).toBe(false);
  });

  it('starts again when the second digit cannot make an hour: 1 then 5 is the hour 5', () => {
    const typed = typeAll('hour', '15');
    expect(typed.segments.hour).toBe('5');
    expect(typed.advance).toBe(true);
  });

  it('keeps waiting at 0 then 0, and the hour 0 gives no time', () => {
    const typed = typeAll('hour', '00');
    expect(typed.segments.hour).toBe('0');
    expect(typed.pending).toBe(true);
    expect(formatTime24(at('0', '30'))).toBe('');
  });

  it('starts afresh when the box was left and entered again: a 2 after a lone 1 is the hour 2, not 12', () => {
    const waiting = typeAll('hour', '1');
    const after = typeDigit('hour', waiting.segments, false, '2');
    expect(after.segments.hour).toBe('2');
  });

  it('ignores a character that is not a digit', () => {
    const before = at('5', '');
    expect(typeDigit('hour', before, false, 'x')).toEqual({ segments: before, pending: false, advance: false });
    expect(typeDigit('hour', before, true, '12')).toEqual({ segments: before, pending: true, advance: false });
  });
});

describe('typing the minutes', () => {
  it.each(['0', '1', '3', '5'])('a first %s waits for a second digit', (digit) => {
    const typed = typeAll('minute', digit);
    expect(typed.segments.minute).toBe(digit);
    expect(typed.pending).toBe(true);
    expect(typed.advance).toBe(false);
  });

  it.each([
    ['6', '06'],
    ['7', '07'],
    ['9', '09'],
  ])('the digit %s is the minutes %s and moves on at once', (digits, minute) => {
    const typed = typeAll('minute', digits);
    expect(typed.segments.minute).toBe(minute);
    expect(typed.advance).toBe(true);
  });

  it.each([
    ['00', '00'],
    ['05', '05'],
    ['30', '30'],
    ['59', '59'],
  ])('the digits %s make the minutes %s and move on', (digits, minute) => {
    const typed = typeAll('minute', digits);
    expect(typed.segments.minute).toBe(minute);
    expect(typed.advance).toBe(true);
    expect(typed.pending).toBe(false);
  });

  it('gives no time while the first minute digit is waiting, and a time once the second is typed', () => {
    const first = typeAll('minute', '3', at('5', ''));
    expect(formatTime24(first.segments)).toBe('');
    expect(formatTime24(typeAll('minute', '30', at('5', '')).segments)).toBe('05:30');
  });
});

describe('AM and PM: A, P and the arrows', () => {
  it.each([
    ['a', 'AM'],
    ['A', 'AM'],
    ['p', 'PM'],
    ['P', 'PM'],
  ])('the letter %s sets %s', (letter, period) => {
    expect(typePeriodLetter(at('5', '30', period === 'AM' ? 'PM' : 'AM'), letter)?.period).toBe(period);
  });

  it('changes nothing for another letter or a digit', () => {
    expect(typePeriodLetter(at('5', '30'), 'x')).toBeNull();
    expect(typePeriodLetter(at('5', '30'), '1')).toBeNull();
  });

  it('Up and Down change AM to PM and PM to AM', () => {
    expect(stepSegment('period', at('5', '30', 'AM'), 1).period).toBe('PM');
    expect(stepSegment('period', at('5', '30', 'AM'), -1).period).toBe('PM');
    expect(stepSegment('period', at('5', '30', 'PM'), 1).period).toBe('AM');
    expect(stepSegment('period', at('5', '30', 'PM'), -1).period).toBe('AM');
  });

  it('typing P moves the same time from morning to afternoon, 12 hours later', () => {
    expect(formatTime24(at('5', '30', 'AM'))).toBe('05:30');
    expect(formatTime24(typePeriodLetter(at('5', '30', 'AM'), 'P') ?? EMPTY_TIME)).toBe('17:30');
  });
});

describe('the arrows on the hours and the minutes', () => {
  it('step the hours from 1 to 12 and round', () => {
    expect(stepSegment('hour', at('5', ''), 1).hour).toBe('6');
    expect(stepSegment('hour', at('5', ''), -1).hour).toBe('4');
    expect(stepSegment('hour', at('12', ''), 1).hour).toBe('1');
    expect(stepSegment('hour', at('1', ''), -1).hour).toBe('12');
  });

  it('start an empty hour at 1 going up and at 12 going down', () => {
    expect(stepSegment('hour', EMPTY_TIME, 1).hour).toBe('1');
    expect(stepSegment('hour', EMPTY_TIME, -1).hour).toBe('12');
  });

  it('step the minutes from 00 to 59, two digits, and round', () => {
    expect(stepSegment('minute', at('', '09'), 1).minute).toBe('10');
    expect(stepSegment('minute', at('', '10'), -1).minute).toBe('09');
    expect(stepSegment('minute', at('', '59'), 1).minute).toBe('00');
    expect(stepSegment('minute', at('', '00'), -1).minute).toBe('59');
  });

  it('start an empty minute at 00 going up and at 59 going down', () => {
    expect(stepSegment('minute', EMPTY_TIME, 1).minute).toBe('00');
    expect(stepSegment('minute', EMPTY_TIME, -1).minute).toBe('59');
  });

  it('do not change the other parts', () => {
    expect(stepSegment('hour', at('5', '30', 'PM'), 1)).toEqual(at('6', '30', 'PM'));
    expect(stepSegment('minute', at('5', '30', 'PM'), 1)).toEqual(at('5', '31', 'PM'));
  });
});

describe('Backspace and leaving a box', () => {
  it('empties the hours or the minutes, and sets AM or PM back to AM', () => {
    expect(clearSegment('hour', at('5', '30', 'PM'))).toEqual(at('', '30', 'PM'));
    expect(clearSegment('minute', at('5', '30', 'PM'))).toEqual(at('5', '', 'PM'));
    expect(clearSegment('period', at('5', '30', 'PM'))).toEqual(at('5', '30', 'AM'));
  });

  it('a time with a part cleared gives no time', () => {
    expect(formatTime24(clearSegment('hour', at('5', '30', 'PM')))).toBe('');
    expect(formatTime24(clearSegment('minute', at('5', '30', 'PM')))).toBe('');
  });

  it('a lone minute digit becomes the units of 00 to 09 when the box is left, and an hour of 0 becomes empty', () => {
    expect(settleSegments(at('5', '3'))).toEqual(at('5', '03'));
    expect(settleSegments(at('0', '30'))).toEqual(at('', '30'));
    expect(settleSegments(at('5', '30', 'PM'))).toEqual(at('5', '30', 'PM'));
  });
});

describe('the character typed, from the text before and after', () => {
  it.each([
    ['', '5', '5'],
    ['1', '12', '2'],
    ['1', '21', '2'],
    ['5', '55', '5'],
    ['5', '3', '3'],
    ['AM', 'p', 'p'],
    ['AM', 'AMp', 'p'],
  ])('from "%s" to "%s" the character typed is "%s"', (before, after, typed) => {
    expect(insertedCharOf(before, after)).toBe(typed);
  });
});

describe('what each box tells assistive technology (role spinbutton)', () => {
  const aria = (segment: Segment, segments: TimeSegments) => ariaOfSegment(segment, segments, 'Empty');

  it('the empty hours and minutes have a range and the words "Empty", and no current number', () => {
    expect(aria('hour', EMPTY_TIME)).toEqual({ now: undefined, min: 1, max: 12, text: 'Empty' });
    expect(aria('minute', EMPTY_TIME)).toEqual({ now: undefined, min: 0, max: 59, text: 'Empty' });
  });

  it('the typed hours and minutes have their number and their words', () => {
    expect(aria('hour', at('5', '05'))).toEqual({ now: 5, min: 1, max: 12, text: '5' });
    expect(aria('minute', at('5', '05'))).toEqual({ now: 5, min: 0, max: 59, text: '05' });
    expect(aria('minute', at('5', '30'))).toEqual({ now: 30, min: 0, max: 59, text: '30' });
  });

  it('AM or PM is 0 or 1 in a range of 0 to 1, read as the words AM and PM, and is never empty', () => {
    expect(aria('period', EMPTY_TIME)).toEqual({ now: 0, min: 0, max: 1, text: 'AM' });
    expect(aria('period', at('5', '30', 'PM'))).toEqual({ now: 1, min: 0, max: 1, text: 'PM' });
  });
});

describe('typing a whole time, box by box, as a person does', () => {
  it('5, 3, 0 and P make 17:30, and the keys A and P move the same time 12 hours', () => {
    const hour = typeAll('hour', '5');
    expect(hour.advance).toBe(true);
    const minute = typeAll('minute', '30', hour.segments);
    expect(minute.advance).toBe(true);
    expect(formatTime24(minute.segments)).toBe('05:30');
    const pm = typePeriodLetter(minute.segments, 'p');
    expect(formatTime24(pm ?? EMPTY_TIME)).toBe('17:30');
  });

  it('12, 00 and the AM that is already there make 00:00', () => {
    const typed = typeAll('minute', '00', typeAll('hour', '12').segments);
    expect(formatTime24(typed.segments)).toBe('00:00');
  });

  it('12, 00 and P make 12:00', () => {
    const typed = typeAll('minute', '00', typeAll('hour', '12').segments);
    expect(formatTime24(typePeriodLetter(typed.segments, 'P') ?? EMPTY_TIME)).toBe('12:00');
  });
});
