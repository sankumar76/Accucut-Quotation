import { describe, expect, it } from 'vitest';

import { namesList, refusalDetail, refusalSentence } from '@/components/features/masters/customer-import-texts';
import { problemWithChosenFile } from '@/components/features/masters/use-customer-import';
import { previewRefusalOf, sendImportPreview, toImportRefusal } from '@/lib/masters/customer-import-client';
import { CUSTOMER_IMPORT_PREVIEW_VERSION as LIMITS_VERSION } from '@/lib/masters/customer-import-limits';
import { CUSTOMER_IMPORT_PREVIEW_VERSION, type ImportRefusal } from '@/lib/masters/customer-import-preview';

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
      { code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'], count: 1 },
    ] as const;
    for (const refusal of refusals) expect(toImportRefusal(refusal)).toEqual(refusal);
    expect(toImportRefusal({ code: 'IMPORT_MERGED_CELLS', ranges: 'E3:F3', count: 1 })).toBeNull();
    expect(toImportRefusal({ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'] })).toBeNull();
    expect(toImportRefusal({ code: 'IMPORT_HEADING_MISSING', missing: 'Mobile' })).toBeNull();
    expect(toImportRefusal({ code: 'NOT_A_REFUSAL' })).toBeNull();
    expect(toImportRefusal(null)).toBeNull();
    expect(previewRefusalOf('IMPORT_NO_ROWS', 't', { refusal: { code: 'IMPORT_NO_ROWS' } })).toEqual({ kind: 'file', refusal: { code: 'IMPORT_NO_ROWS' } });
  });
});

describe('the words of a refused file (SCR-28, ux-spec 0.48 section 0.11.13)', () => {
  const END = 'No customer was read and nothing was changed.';

  it('missing heading: names the heading, says what the template needs and that nothing was changed', () => {
    expect(refusalSentence({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] })).toBe(
      `Row 1 of the sheet "Customer Master" has no column headed "Mobile". All 11 headings of the template must be in row 1, in any order. ${END}`,
    );
  });

  it('heading twice: the pair of "Customer Code" and "Customer Short Name", and any other heading twice', () => {
    expect(refusalSentence({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'], synonymPair: true })).toBe(
      `Row 1 has both "Customer Code" and "Customer Short Name". They mean the same column, so the portal cannot tell which one to read. Keep one of them. ${END}`,
    );
    expect(refusalSentence({ code: 'IMPORT_HEADING_TWICE', headings: ['Email'] })).toBe(`Row 1 has "Email" more than once. Keep one column for each heading. ${END}`);
  });

  it('unnamed column: one column, and several', () => {
    expect(refusalSentence({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] })).toBe(
      `Column L holds data but has no heading in row 1. Give it a heading (the portal then ignores the column) or delete it. ${END}`,
    );
    expect(refusalSentence({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L', 'M'] })).toBe(
      `Columns L and M hold data but have no heading in row 1. Give them a heading (the portal then ignores the columns) or delete them. ${END}`,
    );
  });

  it('sheet missing: names the sheets the file has, and the one the portal needs (one sheet, several, none, many)', () => {
    const lead = 'The workbook has no sheet named "Customer Master". ';
    const next = 'Rename the sheet that holds your customers to Customer Master and choose the file again.';
    expect(refusalSentence({ code: 'IMPORT_SHEET_MISSING', sheetNames: ['Sheet1', 'Data'] })).toBe(`${lead}Its sheets are "Sheet1" and "Data". ${next} ${END}`);
    expect(refusalSentence({ code: 'IMPORT_SHEET_MISSING', sheetNames: ['Sheet1'] })).toBe(`${lead}Its only sheet is "Sheet1". ${next} ${END}`);
    expect(refusalSentence({ code: 'IMPORT_SHEET_MISSING', sheetNames: [] })).toBe(`${lead}${next} ${END}`);
    expect(refusalSentence({ code: 'IMPORT_SHEET_MISSING', sheetNames: ['A', 'B', 'C'] })).toContain('Its sheets are "A", "B" and "C". ');
    expect(refusalSentence({ code: 'IMPORT_SHEET_MISSING', sheetNames: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] })).toContain('Its sheets are "A", "B", "C", "D", "E" and 3 more. ');
  });

  it('no customers: the one refusal that does not say "No customer was read"', () => {
    expect(refusalSentence({ code: 'IMPORT_NO_ROWS' })).toBe(
      'The sheet "Customer Master" has headings but no customers. Add your customers under the headings and choose the file again. Nothing was changed.',
    );
  });

  it('over 2,000: the count with its thousands comma, the limit, two sentences', () => {
    expect(refusalSentence({ code: 'IMPORT_TOO_MANY_ROWS', rows: 2413, limit: 2000 })).toBe(
      `The sheet "Customer Master" has 2,413 customers. The limit is 2,000. Split the file and import each part. ${END}`,
    );
    expect(refusalSentence({ code: 'IMPORT_TOO_MANY_ROWS', rows: 123456, limit: 2000 })).toContain('has 123,456 customers.');
  });

  it('merged cells: names the ranges as "first cell to last cell", says how to unmerge and that the value stays in the first cell only (ux-spec 0.94)', () => {
    expect(refusalSentence({ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'], count: 1 })).toBe(
      `The sheet "Customer Master" has merged cells: E3 to F3. Unmerge them in Excel (Home, Merge & Center, Unmerge Cells). Only the first cell keeps the value, so type it into the other cells that need it, because an empty cell clears that field. Save the file and choose it again. ${END}`,
    );
    expect(refusalSentence({ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3', 'C5:C9', 'H12:I12'], count: 3 })).toContain('has merged cells: E3 to F3, C5 to C9 and H12 to I12. ');
    // The server sends the first five and how many there are.
    const first = ['B2:B3', 'C2:C3', 'D2:D3', 'E2:E3', 'F2:F3'];
    expect(refusalSentence({ code: 'IMPORT_MERGED_CELLS', ranges: first, count: 8 })).toContain('has merged cells: B2 to B3, C2 to C3, D2 to D3, E2 to E3, F2 to F3 and 3 more. ');
    expect(refusalDetail({ code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'], count: 1 })).toEqual({ title: null, groups: [], template: null, note: null });
  });

  it('could not open: one sentence for every cause, and it never says which', () => {
    expect(refusalSentence({ code: 'IMPORT_FILE_UNREADABLE' })).toBe(
      `We could not open the file. It may be damaged or protected with a password. Save a copy without a password and choose it again. ${END}`,
    );
  });

  it('lists of names: one, two, three, five, and six or more with "and N more"', () => {
    expect(namesList(['A'])).toBe('"A"');
    expect(namesList(['A', 'B'])).toBe('"A" and "B"');
    expect(namesList(['A', 'B', 'C'])).toBe('"A", "B" and "C"');
    expect(namesList(['A', 'B', 'C', 'D', 'E'])).toBe('"A", "B", "C", "D" and "E"');
    expect(namesList(['A', 'B', 'C', 'D', 'E', 'F'])).toBe('"A", "B", "C", "D", "E" and 1 more');
    expect(namesList(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'])).toBe('"A", "B", "C", "D", "E" and 3 more');
    expect(namesList(['L', 'M'], false)).toBe('L and M');
  });

  it('every sentence of a refusal ends in what was done, in the spec\'s words', () => {
    const refusals: ImportRefusal[] = [
      { code: 'IMPORT_FILE_UNREADABLE' },
      { code: 'IMPORT_TOO_MANY_ROWS', rows: 2001, limit: 2000 },
      { code: 'IMPORT_SHEET_MISSING', sheetNames: [] },
      { code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] },
      { code: 'IMPORT_HEADING_TWICE', headings: ['Email'] },
      { code: 'IMPORT_COLUMN_UNNAMED', columns: ['L'] },
      { code: 'IMPORT_MERGED_CELLS', ranges: ['E3:F3'], count: 1 },
    ];
    for (const refusal of refusals) expect(refusalSentence(refusal)).toMatch(/No customer was read and nothing was changed\.$/);
  });
});

describe('what the screen shows besides the sentence (SCR-28 chips, ux-spec 0.11.14 part 2)', () => {
  const TEMPLATE = 'The 11 headings, in the template';
  const REPEATED_PAIR_NOTE = 'The portal accepts "Customer Short Name" in place of "Customer Code", but not both. Delete one of the two columns, or rename one, and choose the file again. A heading that appears twice in any other way is refused for the same reason.';
  const KEEP_NOTE = 'Capitals and spaces around a heading do not matter, and the columns can be in any order. A missing column is never read as empty cells, so a file with a column lost can never clear the data of your customers.';
  const marked = (detail: ReturnType<typeof refusalDetail>) => detail.template?.chips.filter((chip) => chip.tone === 'danger').map((chip) => chip.text);

  it('missing heading: the card, the groups in the order of the spec, the 11 of the template with the missing one in red and marked in words', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: ['Mobile No.', 'Region'] });
    expect(detail.title).toBe('What does not match');
    expect(detail.groups.map((group) => group.label)).toEqual(['In the template, not in your file (1)', 'In your file, not in the template (2). These are ignored.']);
    // The template list is its own member, drawn after the paragraph (SQR-583-25: the mock-up and 0.11.8 put the guess before the list).
    expect(detail.template?.label).toBe(TEMPLATE);
    expect(detail.groups[0]?.chips).toEqual([{ text: 'Mobile', tone: 'danger' }]);
    expect(detail.groups[1]?.chips).toEqual([{ text: 'Mobile No.', tone: 'neutral' }, { text: 'Region', tone: 'neutral' }]);
    expect(detail.template?.chips).toHaveLength(11);
    // The missing one is marked by words as well as colour (SQR-583-20): the spec forbids colour as the only mark.
    expect(marked(detail)).toEqual(['Mobile (missing)']);
    expect(detail.template?.chips.filter((chip) => chip.tone === 'neutral').every((chip) => !chip.text.includes('('))).toBe(true);
  });

  it('missing heading: the rename guess comes first in the paragraph, then the note unchanged', () => {
    expect(refusalDetail({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: ['Mobile No.', 'Remarks'] }).note).toBe(
      `"Mobile No." may be the "Mobile" column renamed. Rename it back and choose the file again. ${KEEP_NOTE}`,
    );
    expect(refusalDetail({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile', 'Email'], extra: ['Mobile No.', 'E-mail'] }).note).toBe(
      `"Mobile No." may be the "Mobile" column renamed. "E-mail" may be the "Email" column renamed. Rename them back and choose the file again. ${KEEP_NOTE}`,
    );
  });

  it('missing heading: with no guess the paragraph holds only the note, and no extra heading leaves that group out', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] });
    expect(detail.note).toBe(KEEP_NOTE);
    expect(detail.groups.map((group) => group.label)).toEqual(['In the template, not in your file (1)']);
    expect(detail.template?.label).toBe(TEMPLATE);
    expect(refusalDetail({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: ['Phone', 'Mobile Nos.'] }).note).toBe(KEEP_NOTE);
  });

  it('the pair: the pair chips, the template list with Customer Code marked, the pair note', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code'], synonymPair: true });
    expect(detail.title).toBe('What does not match');
    expect(detail.template?.label).toBe(TEMPLATE);
    expect(detail.groups[0]).toEqual({ label: 'Headings that mean the same column (1 pair)', chips: [{ text: 'Customer Code', tone: 'danger' }, { text: 'Customer Short Name', tone: 'danger' }] });
    expect(marked(detail)).toEqual(['Customer Code (repeated)']);
    expect(detail.note).toBe(REPEATED_PAIR_NOTE);
  });

  it('a heading twice, any other: the count of headings, the repeated headings in red in both groups, and no note', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_TWICE', headings: ['Email', 'Mobile'] });
    expect(detail.groups.map((group) => group.label)).toEqual(['Headings that appear more than once (2)']);
    expect(detail.template?.label).toBe(TEMPLATE);
    expect(detail.groups[0]?.chips).toEqual([{ text: 'Email', tone: 'danger' }, { text: 'Mobile', tone: 'danger' }]);
    expect(marked(detail)).toEqual(['Mobile (repeated)', 'Email (repeated)']);
    expect(detail.note).toBeNull();
  });

  it('the pair with another heading twice (item 11): one entry "Customer Code or Customer Short Name" in the chips and the count, the pair note under the chips', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code', 'Mobile'], synonymPair: true });
    expect(detail.groups[0]).toEqual({
      label: 'Headings that appear more than once (2)',
      chips: [{ text: 'Customer Code or Customer Short Name', tone: 'danger' }, { text: 'Mobile', tone: 'danger' }],
    });
    expect(marked(detail)).toEqual(['Customer Code (repeated)', 'Mobile (repeated)']);
    expect(detail.note).toBe(REPEATED_PAIR_NOTE);
  });

  it('"Customer Short Name" twice: that heading is the red chip, and the template entry it stands for is marked', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Short Name'] });
    expect(detail.groups[0]?.chips).toEqual([{ text: 'Customer Short Name', tone: 'danger' }]);
    // 0.11.15 part 1: the file has no "Customer Code", so a plain "Customer Code (repeated)" would say what the file does not hold.
    expect(marked(detail)).toEqual(['Customer Code (repeated as Customer Short Name)']);
    expect(detail.note).toBeNull();
  });

  it('"Customer Short Name" twice with another heading twice: the template entry names the heading it stands for, and the other is plain "(repeated)"', () => {
    const detail = refusalDetail({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Short Name', 'Mobile'] });
    expect(marked(detail)).toEqual(['Customer Code (repeated as Customer Short Name)', 'Mobile (repeated)']);
  });

  it('unnamed column: a chip "Column L" for each under the spec label, the template list with nothing in red, and the note', () => {
    const detail = refusalDetail({ code: 'IMPORT_COLUMN_UNNAMED', columns: ['L', 'M'] });
    expect(detail.title).toBe('What does not match');
    expect(detail.groups[0]).toEqual({ label: 'Columns without a heading that hold data (2)', chips: [{ text: 'Column L', tone: 'danger' }, { text: 'Column M', tone: 'danger' }] });
    expect(detail.template?.label).toBe(TEMPLATE);
    expect(marked(detail)).toEqual([]);
    expect(detail.note).toContain('A column with data and no heading could be a column whose heading was lost, so it is not guessed at.');
  });

  it('sheet missing: the card with the sheet the portal needs and the sheets in the file, and the second group left out when the server sends none', () => {
    const detail = refusalDetail({ code: 'IMPORT_SHEET_MISSING', sheetNames: ['Sheet1', 'Data'] });
    expect(detail.title).toBe('What does not match');
    expect(detail.groups).toEqual([
      { label: 'The sheet the portal needs (1)', chips: [{ text: 'Customer Master', tone: 'danger' }] },
      { label: 'The sheets in your file (2). These are ignored.', chips: [{ text: 'Sheet1', tone: 'neutral' }, { text: 'Data', tone: 'neutral' }] },
    ]);
    expect(refusalDetail({ code: 'IMPORT_SHEET_MISSING', sheetNames: [] }).groups.map((group) => group.label)).toEqual(['The sheet the portal needs (1)']);
    expect(detail.template).toBeNull();
  });

  it('the refusals with nothing to point at have no card', () => {
    const bare: ImportRefusal[] = [{ code: 'IMPORT_NO_ROWS' }, { code: 'IMPORT_FILE_UNREADABLE' }, { code: 'IMPORT_TOO_MANY_ROWS', rows: 2001, limit: 2000 }];
    for (const refusal of bare) {
      expect(refusalDetail(refusal)).toEqual({ title: null, groups: [], template: null, note: null });
    }
  });
});

describe('the sentences that name headings, in the plural and with the pair (ux-spec 0.11.13, 0.11.14 parts 2 and 4)', () => {
  const END = 'No customer was read and nothing was changed.';

  it('one missing heading is "no column headed", two or more are "no columns headed"', () => {
    expect(refusalSentence({ code: 'IMPORT_HEADING_MISSING', missing: ['Mobile'], extra: [] })).toContain('has no column headed "Mobile".');
    expect(refusalSentence({ code: 'IMPORT_HEADING_MISSING', missing: ['Email', 'Mobile'], extra: [] })).toBe(
      `Row 1 of the sheet "Customer Master" has no columns headed "Email" and "Mobile". All 11 headings of the template must be in row 1, in any order. ${END}`,
    );
    expect(refusalSentence({ code: 'IMPORT_HEADING_MISSING', missing: ['Email', 'Mobile', 'GSTIN'], extra: [] })).toContain('has no columns headed "Email", "Mobile" and "GSTIN".');
  });

  it('the pair with another heading names the pair once, as one entry', () => {
    expect(refusalSentence({ code: 'IMPORT_HEADING_TWICE', headings: ['Customer Code', 'Mobile'], synonymPair: true })).toBe(
      `Row 1 has "Customer Code or Customer Short Name" and "Mobile" more than once. Keep one column for each heading. ${END}`,
    );
  });
});

describe('sending the file', () => {
  it('posts one multipart part named file and reads the preview, and an answer of the wrong shape is a failure', async () => {
    let seen: { method?: string | undefined; body?: BodyInit | null | undefined } = {};
    const good = {
      version: 2,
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

  it('accepts the version the server answers with and no other; the preview module re-exports the number the client reads (ADR-023 12.2.2)', async () => {
    expect(CUSTOMER_IMPORT_PREVIEW_VERSION).toBe(LIMITS_VERSION);
    const answerOf = (version: number): Promise<Response> =>
      Promise.resolve(new Response(JSON.stringify({ version, token: 't.s', previewId: 'p', expiresAt: '2026-12-13T10:30:00.000Z', totals: {}, howRead: {}, rows: [] }), { status: 200 }));
    expect((await sendImportPreview(FILE('example.xlsx', 5), () => answerOf(CUSTOMER_IMPORT_PREVIEW_VERSION))).status).toBe('ok');
    expect((await sendImportPreview(FILE('example.xlsx', 5), () => answerOf(CUSTOMER_IMPORT_PREVIEW_VERSION - 1))).status).toBe('failed');
    expect((await sendImportPreview(FILE('example.xlsx', 5), () => answerOf(CUSTOMER_IMPORT_PREVIEW_VERSION + 1))).status).toBe('failed');
  });

  it('a 503 EXPORT_BUSY is a refusal the screen reads as busy, and any other 5xx is still a failure (SQR-583-01)', async () => {
    const problem = (status: number, code: string): Promise<Response> =>
      Promise.resolve(new Response(JSON.stringify({ type: 'about:blank', title: 'The portal is busy.', status, code }), { status, headers: { 'content-type': 'application/problem+json', 'retry-after': '10' } }));
    const busy = await sendImportPreview(FILE('example.xlsx', 5), () => problem(503, 'EXPORT_BUSY'));
    expect(busy.status).toBe('refused');
    if (busy.status === 'refused') {
      expect(busy).toMatchObject({ httpStatus: 503, code: 'EXPORT_BUSY' });
      expect(previewRefusalOf(busy.code, busy.title, busy.body)).toEqual({ kind: 'busy' });
    }
    expect((await sendImportPreview(FILE('example.xlsx', 5), () => problem(503, 'SOMETHING_ELSE'))).status).toBe('failed');
    expect((await sendImportPreview(FILE('example.xlsx', 5), () => problem(500, 'INTERNAL'))).status).toBe('failed');
    expect((await sendImportPreview(FILE('example.xlsx', 5), () => Promise.resolve(new Response('not json', { status: 503 })))).status).toBe('failed');
  });

  it('a 413 and a 400 stay refusals the screen can tell apart', async () => {
    const answer = (status: number, code: string): Promise<Response> => Promise.resolve(new Response(JSON.stringify({ title: 't', status, code }), { status }));
    const large = await sendImportPreview(FILE('example.xlsx', 5), () => answer(413, 'IMPORT_FILE_TOO_LARGE'));
    const malformed = await sendImportPreview(FILE('example.xlsx', 5), () => answer(400, 'MALFORMED_UPLOAD'));
    expect(large.status === 'refused' && previewRefusalOf(large.code, large.title, large.body)).toEqual({ kind: 'too-large' });
    expect(malformed.status === 'refused' && previewRefusalOf(malformed.code, malformed.title, malformed.body)).toEqual({ kind: 'malformed-upload' });
  });
});
