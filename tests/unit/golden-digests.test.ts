import { describe, expect, it } from 'vitest';

import { digestOf, expectDigestFor, versionsFrom } from '../support/golden-digests';

/** The helper the golden tests stand on (SQR-583-67): it must fail for each way a rule change could slip through without a new version. */
describe('the append-only digest record of the golden tests', () => {
  const produced = { rows: ['a', 'b'] };
  const record = { 2: digestOf(produced), 3: digestOf({ rows: ['a'] }) };

  it('names every version from the first to the current', () => {
    expect(versionsFrom(2, 4)).toEqual([2, 3, 4]);
    expect(versionsFrom(2, 2)).toEqual([2]);
  });

  it('passes when the record is whole and the current version holds the digest of what the rules produce', () => {
    expect(() => expectDigestFor({ 2: digestOf(produced) }, 2, 2, produced)).not.toThrow();
  });

  it('fails when the rules produce something else under the same version (a rule change with no new version)', () => {
    expect(() => expectDigestFor({ 2: digestOf(produced) }, 2, 2, { rows: ['a', 'c'] })).toThrow(/raise CUSTOMER_IMPORT_PREVIEW_VERSION/);
  });

  it('fails when the version was raised and no digest was added for it', () => {
    expect(() => expectDigestFor({ 2: digestOf(produced) }, 2, 3, produced)).toThrow(/one digest per version/);
  });

  it('fails when a past version\'s digest was removed, though the current one is right', () => {
    expect(() => expectDigestFor({ 3: record[3] }, 2, 3, { rows: ['a'] })).toThrow(/one digest per version/);
  });

  it('fails when a digest is recorded for a version that is not released yet', () => {
    expect(() => expectDigestFor({ ...record, 4: digestOf({}) }, 2, 3, { rows: ['a'] })).toThrow(/one digest per version/);
  });
});
