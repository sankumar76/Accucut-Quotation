import { describe, expect, it } from 'vitest';

import { AUTOMATIC_NAME_MAX_ATTEMPT, AUTOMATIC_NAME_MAX_LENGTH, automaticCheckpointName } from '@/lib/config/auto-checkpoint-name';

/**
 * CR-03 C3-3b (AQP-672) AC-C33b-6: the name of the automatic "Before revert" checkpoint (ADR-022 Addendum 1 point 3, A3). One pure function: the text is `Before revert to '<target>', dd/mm/yyyy, hh:mm IST`, at most 100
 * code points (the CHECK on the column counts code points), the time is the revert transaction's own time in IST, a target over 58 code points is cut to 57 and ends with `…`, and a clash among visible names adds ` (2)`,
 * ` (3)` ... with the target cut further so the total still fits. A clash counts every checkpoint, listed or deleted (AC-CR3-29, DL-959): the tries go up to ` (1000)`, a backstop and not a rule, because a revert is never stopped
 * by a name. Every name here is invented.
 */

/** 17:00 in India on 6 November 2026 (IST is UTC+05:30 all year), the example the time formatter's own tests use. */
const AT = new Date('2026-11-06T11:30:00.000Z');
const codePoints = (text: string): number => Array.from(text).length;
const name = (targetName: string, attempt = 1, at = AT): string => automaticCheckpointName({ targetName, at, attempt });

describe('AC-C33b-6: the text', () => {
  it("is Before revert to '<target>', then the revert's time in IST", () => {
    expect(name('Before AY insert')).toBe("Before revert to 'Before AY insert', 06/11/2026, 17:00 IST");
  });

  it('writes the time the revert transaction read, as IST: late in the evening UTC is already the next day in India', () => {
    expect(name('Invented checkpoint', 1, new Date('2026-12-31T20:00:00.000Z'))).toBe("Before revert to 'Invented checkpoint', 01/01/2027, 01:30 IST");
  });

  it('is the same text for the same input (a pure function: no clock, no counter of its own)', () => {
    expect(name('Invented checkpoint', 3)).toBe(name('Invented checkpoint', 3));
  });

  it('refuses an invalid time, which is a mistake in the code', () => {
    expect(() => name('Invented checkpoint', 1, new Date(Number.NaN))).toThrow(RangeError);
  });
});

describe('AC-C33b-6: the length, 100 code points at most', () => {
  it('keeps a target of 58 code points whole: 42 fixed code points and 58 make exactly 100', () => {
    const target = 'a'.repeat(58);
    const result = name(target);
    expect(result).toContain(`'${target}'`);
    expect(codePoints(result)).toBe(AUTOMATIC_NAME_MAX_LENGTH);
  });

  it('cuts a target of 59 code points to 57 and ends it with the ellipsis, so the name is 100 code points', () => {
    const result = name('a'.repeat(59));
    expect(result).toBe(`Before revert to '${'a'.repeat(57)}…', 06/11/2026, 17:00 IST`);
    expect(codePoints(result)).toBe(AUTOMATIC_NAME_MAX_LENGTH);
  });

  it('counts code points, not UTF-16 units: a target of astral characters is cut between characters and never inside one', () => {
    const target = '\u{1F600}'.repeat(60);
    const result = name(target);
    expect(result).toContain(`'${'\u{1F600}'.repeat(57)}…'`);
    expect(codePoints(result)).toBe(AUTOMATIC_NAME_MAX_LENGTH);
    expect(result).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
  });

  it('nests when the target is an automatic checkpoint (the undo of an undo) and is cut to 100', () => {
    const first = name('Before AY insert');
    const second = name(first);
    const third = name(second);
    expect(second.startsWith("Before revert to 'Before revert to 'Before AY insert'")).toBe(true);
    expect(codePoints(second)).toBeLessThanOrEqual(AUTOMATIC_NAME_MAX_LENGTH);
    expect(codePoints(third)).toBe(AUTOMATIC_NAME_MAX_LENGTH);
    expect(third).toContain("…', 06/11/2026, 17:00 IST");
  });
});

describe('AC-C33b-6 and AC-CR3-29: a clash with the name of any checkpoint, listed or deleted', () => {
  it('adds a counter from the second try on, and none on the first', () => {
    expect(name('Invented checkpoint', 1)).toBe("Before revert to 'Invented checkpoint', 06/11/2026, 17:00 IST");
    expect(name('Invented checkpoint', 2)).toBe("Before revert to 'Invented checkpoint', 06/11/2026, 17:00 IST (2)");
    expect(name('Invented checkpoint', 20)).toBe("Before revert to 'Invented checkpoint', 06/11/2026, 17:00 IST (20)");
  });

  it('goes on past 20, to the backstop of 1000: tries 21, 999 and 1000 are named', () => {
    expect(name('Invented checkpoint', 21)).toBe("Before revert to 'Invented checkpoint', 06/11/2026, 17:00 IST (21)");
    expect(name('Invented checkpoint', 999)).toBe("Before revert to 'Invented checkpoint', 06/11/2026, 17:00 IST (999)");
    expect(name('Invented checkpoint', 1000)).toBe("Before revert to 'Invented checkpoint', 06/11/2026, 17:00 IST (1000)");
  });

  it('keeps 51 code points of the target at the backstop: " (1000)" is 7 code points, so a long target is cut to 50 and the ellipsis', () => {
    const result = name('a'.repeat(80), 1000);
    expect(result).toBe(`Before revert to '${'a'.repeat(50)}…', 06/11/2026, 17:00 IST (1000)`);
    expect(codePoints(result)).toBe(AUTOMATIC_NAME_MAX_LENGTH);
  });

  it('cuts a long target further to make room: 53 and the ellipsis for " (2)", 52 and the ellipsis for " (10)"', () => {
    const target = 'a'.repeat(80);
    expect(name(target, 2)).toBe(`Before revert to '${'a'.repeat(53)}…', 06/11/2026, 17:00 IST (2)`);
    expect(name(target, 10)).toBe(`Before revert to '${'a'.repeat(52)}…', 06/11/2026, 17:00 IST (10)`);
  });

  it('keeps a target that still fits whole beside the counter', () => {
    const target = 'a'.repeat(54);
    expect(name(target, 2)).toBe(`Before revert to '${target}', 06/11/2026, 17:00 IST (2)`);
    expect(name(target, 10)).toBe(`Before revert to '${'a'.repeat(52)}…', 06/11/2026, 17:00 IST (10)`);
  });

  it('gives a different name of 100 code points or fewer for every try up to the backstop, for the longest target', () => {
    const names = Array.from({ length: AUTOMATIC_NAME_MAX_ATTEMPT }, (_, index) => name('\u{1F600}'.repeat(100), index + 1));
    expect(new Set(names).size).toBe(AUTOMATIC_NAME_MAX_ATTEMPT);
    for (const each of names) expect(codePoints(each)).toBeLessThanOrEqual(AUTOMATIC_NAME_MAX_LENGTH);
  });

  it('has a backstop of 1000 tries', () => {
    expect(AUTOMATIC_NAME_MAX_ATTEMPT).toBe(1000);
  });

  it('refuses a try that is not 1 to 1000, so only a defect reaches it: the caller fails as an integrity error and the revert rolls back', () => {
    for (const attempt of [0, -1, 1001, 1.5, Number.NaN]) expect(() => name('Invented checkpoint', attempt)).toThrow(RangeError);
  });
});
