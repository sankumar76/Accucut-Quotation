import { describe, expect, it } from 'vitest';

import { CUSTOMER_IMPORT_HEADINGS, renameGuesses } from '@/lib/masters/customer-import-headings';

/**
 * The rename guess of SCR-28 (ux-spec 0.11.14 part 1; SQR-583-05): which extra heading of the file may be a missing heading renamed. The nine tests of the spec, one assertion each, and the loop over the
 * 11 headings. The guess is words only: it never changes what the header rule accepts.
 */

describe('renameGuesses: the nine tests of ux-spec 0.11.14 part 1', () => {
  it('Mobile missing, extra "Mobile No." and "Remarks": one guess, Mobile No. for Mobile', () => {
    expect(renameGuesses(['Mobile'], ['Mobile No.', 'Remarks'])).toEqual([{ missing: 'Mobile', extra: 'Mobile No.' }]);
  });

  it.each(['Mobile Number', 'MOBILE_NO', 'Mobile No'])('Mobile missing, extra "%s": one guess', (extra) => {
    expect(renameGuesses(['Mobile'], [extra])).toEqual([{ missing: 'Mobile', extra }]);
  });

  it('Email missing, extra "E-mail": one guess', () => {
    expect(renameGuesses(['Email'], ['E-mail'])).toEqual([{ missing: 'Email', extra: 'E-mail' }]);
  });

  it('Customer Name missing, extra "Customer  Name" with two spaces inside: one guess', () => {
    expect(renameGuesses(['Customer Name'], ['Customer  Name'])).toEqual([{ missing: 'Customer Name', extra: 'Customer  Name' }]);
  });

  it('Mobile missing, extra "Mobile No." and "Mobile Number": none, two candidates', () => {
    expect(renameGuesses(['Mobile'], ['Mobile No.', 'Mobile Number'])).toEqual([]);
  });

  it('two columns with the same text are two candidates: none', () => {
    expect(renameGuesses(['Mobile'], ['Mobile No.', 'Mobile No.'])).toEqual([]);
  });

  it('Mobile missing, extra "Phone", "Mobile Nos." and "Remarks": none (no prefix, abbreviation or synonym matching)', () => {
    expect(renameGuesses(['Mobile'], ['Phone', 'Mobile Nos.', 'Remarks'])).toEqual([]);
  });

  it('Customer Name missing, extra "Name": none', () => {
    expect(renameGuesses(['Customer Name'], ['Name'])).toEqual([]);
  });

  it('Mobile and Email missing, extra "Mobile No." and "E-mail": two guesses, Mobile first (the template order of the missing heading)', () => {
    expect(renameGuesses(['Mobile', 'Email'], ['E-mail', 'Mobile No.'])).toEqual([
      { missing: 'Mobile', extra: 'Mobile No.' },
      { missing: 'Email', extra: 'E-mail' },
    ]);
  });

  it('no extra heading: none', () => {
    expect(renameGuesses(['Mobile'], [])).toEqual([]);
  });
});

describe('renameGuesses: every template heading', () => {
  it.each(CUSTOMER_IMPORT_HEADINGS.map((entry) => entry.heading))('"%s No." and "%s Number" each give exactly one guess, back to the heading', (heading) => {
    expect(renameGuesses([heading], [`${heading} No.`])).toEqual([{ missing: heading, extra: `${heading} No.` }]);
    expect(renameGuesses([heading], [`${heading} Number`])).toEqual([{ missing: heading, extra: `${heading} Number` }]);
  });

  it('the words that are letters in other scripts count as letters, so a heading with an accent is squashed, not emptied', () => {
    expect(renameGuesses(['Mobile'], ['Mobilé No.'])).toEqual([]);
    expect(renameGuesses(['Mobile'], ['---'])).toEqual([]);
  });
});
