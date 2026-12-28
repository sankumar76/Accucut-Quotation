import { describe, expect, it } from 'vitest';

import { FILE_HELP_PARAGRAPH, FILE_HELP_SUMMARY, FILE_HELP_TABLE_TITLE, fileLayoutRows } from '@/components/features/masters/customer-import-texts';
import { CUSTOMER_IMPORT_HEADINGS } from '@/lib/masters/customer-import-headings';

/**
 * AQP-583 AC-11 (ux-spec 0.11.8 "The file layout", 0.11.14 part 7): the static help "What the file must look like", built from the one table of headings so that it cannot drift from the header rule. The words are the
 * mock-up's (SCR-28.html). Its own words hold no download button and no template sentence: those are passed in as `children` by the screen (`CustomerListHelpDownload`, AQP-585 AC-8).
 */

describe('the table of the 11 headings of the file', () => {
  const rows = fileLayoutRows();

  it('has the 11 headings of CUSTOMER_IMPORT_HEADINGS, in the order of columns A to K', () => {
    expect(rows.map((row) => row.heading)).toEqual(CUSTOMER_IMPORT_HEADINGS.map((entry) => entry.heading));
    expect(rows.map((row) => row.heading)).toEqual(['S.No', 'Customer Code', 'Customer Name', 'Customer Type', 'Address', 'State', 'Pincode', 'Country', 'Mobile', 'Email', 'GSTIN']);
  });

  it('requires a value only for Customer Code and Customer Name', () => {
    expect(rows.filter((row) => row.valueRequired === 'Yes').map((row) => row.heading)).toEqual(['Customer Code', 'Customer Name']);
    expect(rows.filter((row) => row.valueRequired === 'No')).toHaveLength(9);
  });

  it('says in the mock-up\'s words what each column holds, and the Email row says one address', () => {
    expect(rows.map((row) => row.holds)).toEqual([
      'A row number. It is ignored.',
      "The Short name. It finds the customer: a known code updates it, a new code adds one, and the code of a deleted customer brings it back. Capital letters do not matter; the file's spelling is kept.",
      'The name.',
      'Any text.',
      'The address.',
      'Any text.',
      'Stored as text, so a leading zero is kept.',
      'Any text.',
      'One or more phone numbers. Separate them with a comma, a semicolon, a slash or a line break.',
      'One e-mail address. A cell with more than one address is a problem row.',
      'Saved in capital letters.',
    ]);
  });
});

describe('the words around the table', () => {
  it('the summary, the table title and the paragraph are the mock-up\'s', () => {
    expect(FILE_HELP_SUMMARY).toBe('What the file must look like');
    expect(FILE_HELP_TABLE_TITLE).toBe('The 11 headings of the file');
    expect(FILE_HELP_PARAGRAPH.join('')).toBe(
      'One sheet named Customer Master. Row 1 holds these 11 headings, each once, in columns A to K. Capitals and spaces around a heading do not matter, and the columns can be in any order. "Customer Short Name" is accepted in place of "Customer Code". Every heading must be there, even when its cells are empty; only Customer Code and Customer Name need a value. A column of your own, with its own heading, is ignored. A column with data and no heading is not accepted. Cells must not be merged. Every other row is one customer. Fonts, widths and colours do not matter.',
    );
  });

  it('its own words hold no download control and no template sentence: the screen passes those as children', () => {
    const everything = [FILE_HELP_SUMMARY, FILE_HELP_TABLE_TITLE, ...FILE_HELP_PARAGRAPH, ...fileLayoutRows().flatMap((row) => [row.heading, row.holds])].join('\n');
    expect(everything).not.toMatch(/download/i);
    expect(everything).not.toContain('also the template');
  });
});
