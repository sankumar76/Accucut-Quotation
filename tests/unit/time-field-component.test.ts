import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { TimeField, type TimeFieldProps } from '@/components/ui/time-field';

/**
 * The time field as it is drawn (AQP-524, DL-525): three spinbuttons with a name, a range and the words of their value, the label's `id` on the hours, the description and the error on every box, and the 24-hour value
 * in a hidden input for the form. The keys are the rules of `lib/time-field.ts`, tested in `time-field.test.ts`; the typing in a browser is the E2E spec's. Every value is invented.
 */

const BASE: TimeFieldProps = { id: 'when', name: 'when', label: 'Deadline time', value: '', onChange: () => undefined };

const draw = (props: Partial<TimeFieldProps> = {}): string => renderToStaticMarkup(createElement(TimeField, { ...BASE, ...props }));

/** The three spinbuttons of the markup, hours then minutes then AM or PM. */
function boxes(html: string): string[] {
  return html.match(/<input[^>]*role="spinbutton"[^>]*>/g) ?? [];
}

describe('the field with no time', () => {
  const html = draw();
  const [hours, minutes, period] = boxes(html);

  it('is a group named by the label, with three spinbuttons: hours, minutes and AM or PM', () => {
    expect(html).toMatch(/<div role="group" aria-label="Deadline time"/);
    expect(boxes(html)).toHaveLength(3);
  });

  it('names each box after the field and its part, and puts the label\'s id on the hours', () => {
    expect(hours).toContain('id="when"');
    expect(hours).toContain('aria-label="Deadline time, hours"');
    expect(minutes).toContain('id="when-minute"');
    expect(minutes).toContain('aria-label="Deadline time, minutes"');
    expect(period).toContain('id="when-period"');
    expect(period).toContain('aria-label="Deadline time, AM or PM"');
  });

  it('has hours and minutes empty, with the range and the words "Empty" and no current number', () => {
    expect(hours).toContain('aria-valuemin="1"');
    expect(hours).toContain('aria-valuemax="12"');
    expect(hours).toContain('aria-valuetext="Empty"');
    expect(hours).not.toContain('aria-valuenow');
    expect(hours).toContain('value=""');
    expect(hours).toContain('placeholder="--"');
    expect(minutes).toContain('aria-valuemin="0"');
    expect(minutes).toContain('aria-valuemax="59"');
    expect(minutes).toContain('aria-valuetext="Empty"');
    expect(minutes).not.toContain('aria-valuenow');
  });

  it('has AM chosen already: the number 0 in 0 to 1, read as "AM"', () => {
    expect(period).toContain('value="AM"');
    expect(period).toContain('aria-valuenow="0"');
    expect(period).toContain('aria-valuemin="0"');
    expect(period).toContain('aria-valuemax="1"');
    expect(period).toContain('aria-valuetext="AM"');
  });

  it('sends no value to the form: the hidden input is empty', () => {
    expect(html).toMatch(/<input type="hidden" name="when" value=""\/>/);
  });

  it('gives the hours and minutes a number pad on a phone, and the letters of AM or PM a text keyboard', () => {
    expect(hours).toContain('inputMode="numeric"');
    expect(minutes).toContain('inputMode="numeric"');
    expect(period).toContain('inputMode="text"');
  });
});

describe('the field with a time', () => {
  it('shows 17:30 as 5, 30 and PM with their numbers and words, and holds "17:30" for the form', () => {
    const html = draw({ value: '17:30' });
    const [hours, minutes, period] = boxes(html);
    expect(hours).toContain('value="5"');
    expect(hours).toContain('aria-valuenow="5"');
    expect(hours).toContain('aria-valuetext="5"');
    expect(minutes).toContain('value="30"');
    expect(minutes).toContain('aria-valuenow="30"');
    expect(minutes).toContain('aria-valuetext="30"');
    expect(period).toContain('value="PM"');
    expect(period).toContain('aria-valuenow="1"');
    expect(period).toContain('aria-valuetext="PM"');
    expect(html).toMatch(/<input type="hidden" name="when" value="17:30"\/>/);
  });

  it('shows 00:05 as 12, 05 and AM, and 12:00 as 12, 00 and PM', () => {
    const [h1, m1, p1] = boxes(draw({ value: '00:05' }));
    expect([h1, m1, p1].map((box) => /value="([^"]*)"/.exec(box ?? '')?.[1])).toEqual(['12', '05', 'AM']);
    const [h2, m2, p2] = boxes(draw({ value: '12:00' }));
    expect([h2, m2, p2].map((box) => /value="([^"]*)"/.exec(box ?? '')?.[1])).toEqual(['12', '00', 'PM']);
  });
});

describe('what the form hands the field', () => {
  it('puts the description on every box, and the error (aria-invalid) on every box, so any one of them says it', () => {
    const html = draw({ 'aria-describedby': 'ist hint', 'aria-invalid': true });
    for (const box of boxes(html)) {
      expect(box).toContain('aria-describedby="ist hint"');
      expect(box).toContain('aria-invalid="true"');
    }
  });

  it('has no aria-invalid when there is no error', () => {
    for (const box of boxes(draw())) expect(box).not.toContain('aria-invalid');
  });

  it('marks the hours and the minutes required, not AM or PM, which always has an answer', () => {
    const [hours, minutes, period] = boxes(draw({ required: true }));
    expect(hours).toContain('aria-required="true"');
    expect(minutes).toContain('aria-required="true"');
    expect(period).not.toContain('aria-required');
    for (const box of boxes(draw())) expect(box).not.toContain('aria-required');
  });

  it('disables every box when it is disabled', () => {
    for (const box of boxes(draw({ disabled: true }))) expect(box).toContain('disabled=""');
  });

  it('is 44 px high (the control height) on a phone and a tablet, as the other fields are', () => {
    expect(draw()).toContain('h-(--control-h)');
  });

  it('draws its outline as an inset ring, not a border, so the boxes inside are the full control height (a border took 2 px and they measured 42 px)', () => {
    const group = /<div role="group"[^>]*class="([^"]*)"/.exec(draw())?.[1] ?? '';
    expect(group).toContain('ring-inset');
    expect(group.split(' ')).not.toContain('border');
    expect(boxes(draw())[0]).toContain('h-full');
  });
});
