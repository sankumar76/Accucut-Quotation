import { describe, expect, it } from 'vitest';

import { refusalSentence } from '@/components/features/masters/customer-import-texts';
import { problemWithChosenFile } from '@/components/features/masters/use-customer-import';
import { previewRefusalOf, sendImportPreview, toImportRefusal } from '@/lib/masters/customer-import-client';

/**
 * The browser's side of the customer import's first step (STORY-14.02 AC-1, AC-2; SCR-28): how an answer is read, which words a refusal gets and what is refused on the spot. The server decides
 * everything again; these tests show the screen says what the server said, and never a cell's value.
 */

const FILE = (name: string, size: number): File => new File([new Uint8Array(size)], name);

describe('what is refused on the spot', () => {
  it('names an older .xls file and a file that is not a workbook, and says what to do', () => {
    expect(problemWithChosenFile(FILE('old-customers.xls', 10))).toBe('"old-customers.xls" is an older Excel format. Save it as an Excel Workbook (.xlsx) and choose it again.');
    expect(problemWithChosenFile(FILE('notes.csv', 10))).toContain('is not an Excel Workbook (.xlsx)');
  });

  it('refuses a file over 1 MB with its size, the limit and the way out; 1 MB exactly may go', () => {
    expect(problemWithChosenFile(FILE('all-customers.xlsx', 1.4 * 1024 * 1024))).toBe('"all-customers.xlsx" is 1.4 MB. The limit is 1 MB. Split the file and import each part.');
    expect(problemWithChosenFile(FILE('exact.xlsx', 1024 * 1024))).toBeNull();
  });

  it('lets an .xlsx in any capitals through', () => {
    expect(problemWithChosenFile(FILE('Customers.XLSX', 100))).toBeNull();
  });
});

describe('reading a refused preview', () => {
  it('tells the server\'s causes apart', () => {
    expect(previewRefusalOf('IMPORT_FILE_TOO_LARGE', 't', {})).toEqual({ kind: 'too-large' });
    expect(previewRefusalOf('MALFORMED_UPLOAD', 't', {})).toEqual({ kind: 'malformed-upload' });
    expect(previewRefusalOf('EXPORT_BUSY', 't', {})).toEqual({ kind: 'busy' });
    expect(previewRefusalOf('SOMETHING_ELSE', 'Not allowed', {})).toEqual({ kind: 'other', title: 'Not allowed' });
  });

  it('reads each refusal of a whole file from the problem body, and ignores a body of the wrong shape', () => {
    const refusals = [
      { code: 'IMPORT_FILE_UNREADABLE' },
      { code: 'IMPORT_NO_ROWS' },
      { code: 'IMPORT_TOO_MANY_ROWS', rows: 2001, limit: 2000 },
      { code: 'IMPORT_SHEET_MISSING', sheetNames: ['Sheet1'] },
      { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: ['Mobile No.'] },
      { code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code', 'Customer Short Name'] },
      { code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] },
    ] as const;
    for (const refusal of refusals) expect(toImportRefusal(refusal)).toEqual(refusal);
    expect(toImportRefusal({ code: 'IMPORT_HEADING_MISSING', missing: 'Mobile' })).toBeNull();
    expect(toImportRefusal({ code: 'NOT_A_REFUSAL' })).toBeNull();
    expect(toImportRefusal(null)).toBeNull();
    expect(previewRefusalOf('IMPORT_NO_ROWS', 't', { refusal: { code: 'IMPORT_NO_ROWS' } })).toEqual({ kind: 'file', refusal: { code: 'IMPORT_NO_ROWS' } });
  });
});

describe('the words of a refused file (SCR-28)', () => {
  it('names the missing heading and says nothing was changed', () => {
    expect(refusalSentence({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] })).toBe(
      'Row 1 of the sheet "Customer Master" has no column headed "Mobile". All 11 headings of the template must be in row 1, in any order. No customer was read and nothing was changed.',
    );
  });

  it('says why Customer Code and Customer Short Name together are refused', () => {
    expect(refusalSentence({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code', 'Customer Short Name'] })).toContain('Row 1 has both "Customer Code" and "Customer Short Name".');
  });

  it('names the column that holds data and has no heading', () => {
    expect(refusalSentence({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] })).toBe(
      'Column L holds data but has no heading in row 1. Give it a heading (the portal then ignores the column) or delete it. No customer was read and nothing was changed.',
    );
  });

  it('gives every refusal a sentence that ends with what was and was not done', () => {
    for (const sentence of [
      refusalSentence({ code: 'IMPORT_FILE_UNREADABLE' }),
      refusalSentence({ code: 'IMPORT_NO_ROWS' }),
      refusalSentence({ code: 'IMPORT_TOO_MANY_ROWS', rows: 2001, limit: 2000 }),
      refusalSentence({ code: 'IMPORT_SHEET_MISSING', sheetNames: [] }),
    ]) expect(sentence).toMatch(/nothing was changed\.$/);
  });
});

describe('sending the file', () => {
  it('posts one multipart part named file and reads the preview, and an answer of the wrong shape is a failure', async () => {
    let seen: { method?: string | undefined; body?: BodyInit | null | undefined } = {};
    const good = {
      version: 1,
      token: 't.s',
      previewId: 'p',
      expiresAt: '2026-12-13T10:30:00.000Z',
      totals: {},
      howRead: {},
      rows: [],
    };
    const ok = await sendImportPreview(FILE('example.xlsx', 5), (_url, init) => {
      seen = { method: init?.method, body: init?.body };
      return Promise.resolve(new Response(JSON.stringify(good), { status: 200 }));
    });
    expect(ok.status).toBe('ok');
    expect(seen.method).toBe('POST');
    expect(seen.body instanceof FormData && seen.body.get('file') instanceof File).toBe(true);

    const bad = await sendImportPreview(FILE('example.xlsx', 5), () => Promise.resolve(new Response(JSON.stringify({ nope: true }), { status: 200 })));
    expect(bad.status).toBe('failed');
  });
});
