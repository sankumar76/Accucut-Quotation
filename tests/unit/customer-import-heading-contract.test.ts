import { describe, expect, it } from 'vitest';

import { refusalSentence } from '@/components/features/masters/customer-import-texts';
import { decideHeader, type HeaderCell } from '@/lib/masters/customer-import-headings';
import { toImportRefusal } from '@/lib/masters/customer-import-client';
import { importRefusalSchema, type ImportRefusal } from '@/lib/masters/customer-import-preview';

import { INVENTED_HEADINGS } from '../support/customer-workbook';

/**
 * One contract, tested end to end (security-and-quality review SQR-583-02; STORY-14.02 AC-3). The header rule decides the refusal, the answer schema is what the server may send, the client's reader turns the
 * body back into a refusal, and the screen writes the sentence. The two halves used to be tested apart, each against its own assumption (the server sent one heading, the screen expected two), so both passed while
 * "Customer Code" together with "Customer Short Name" got the wrong sentence. Here the output of the rule goes through every step, in the order the data travels.
 */

const row = (...headings: string[]): HeaderCell[] => headings.map((text, index) => ({ column: index + 1, text }));

/** The refusal a header row gets, as the browser reads it: the rule, the strict answer schema, the JSON the server sends, and the client's reader. */
function whatTheScreenReads(headings: string[]): { sent: ImportRefusal; read: ImportRefusal | null } {
  const decision = decideHeader(row(...headings));
  if (decision.ok) throw new Error('the header was accepted');
  const sent = importRefusalSchema.parse(decision.refusal);
  return { sent, read: toImportRefusal(JSON.parse(JSON.stringify(sent))) };
}

const PAIR_SENTENCE = 'Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. No customer was read and nothing was changed.';

describe('a heading that appears twice, from the rule to the sentence', () => {
  it('"Customer Code" together with "Customer Short Name" is the pair sentence', () => {
    const { sent, read } = whatTheScreenReads([...INVENTED_HEADINGS, 'Customer Short Name']);
    expect(sent).toMatchObject({ code: 'IMPORT_HEADING_TWICE', synonymPair: true });
    expect(read).toEqual(sent);
    expect(read && refusalSentence(read)).toBe(PAIR_SENTENCE);
  });

  it('"Customer Code" twice, with no synonym, is not the pair: it is the generic sentence, naming the heading', () => {
    const { sent, read } = whatTheScreenReads([...INVENTED_HEADINGS, 'customer code']);
    expect(sent).toEqual({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'] });
    expect(read).toEqual(sent);
    expect(read && refusalSentence(read)).toBe('Row 1 has "Customer Code" more than once. Keep one column for each heading. No customer was read and nothing was changed.');
  });

  it('"Customer Short Name" twice, with no "Customer Code", names the heading that is doubled, not one that is not in the file (SQR-583-18)', () => {
    const headings = [...INVENTED_HEADINGS.filter((heading) => heading !== 'Customer Code'), 'Customer Short Name', 'customer short name'];
    const { sent, read } = whatTheScreenReads(headings);
    expect(sent).toEqual({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Short Name'] });
    expect(read).toEqual(sent);
    expect(read && refusalSentence(read)).toBe('Row 1 has "Customer Short Name" more than once. Keep one column for each heading. No customer was read and nothing was changed.');
  });

  it('the pair with "Mobile" twice as well is not the pair sentence: the sentence must not hide the second fault', () => {
    const { sent, read } = whatTheScreenReads([...INVENTED_HEADINGS, 'Customer Short Name', 'Mobile']);
    expect(read).toEqual(sent);
    const sentence = read ? refusalSentence(read) : '';
    expect(sentence).not.toBe(PAIR_SENTENCE);
    // The pair is named once, as one entry (ux-spec 0.11.14 part 4).
    expect(sentence).toBe('Row 1 has "Customer Code or Customer Short Name" and "Mobile" more than once. Keep one column for each heading. No customer was read and nothing was changed.');
  });

  it('two plain headings twice are listed with "and"', () => {
    const { read } = whatTheScreenReads([...INVENTED_HEADINGS, 'Email', 'GSTIN']);
    expect(read && refusalSentence(read)).toBe('Row 1 has "Email" and "GSTIN" more than once. Keep one column for each heading. No customer was read and nothing was changed.');
  });

  it('the strict answer schema refuses a pair flag that is not true, so the server can never send a false one', () => {
    expect(importRefusalSchema.safeParse({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'], synonymPair: false }).success).toBe(false);
    expect(toImportRefusal({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'], synonymPair: false })).toEqual({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'] });
  });
});
