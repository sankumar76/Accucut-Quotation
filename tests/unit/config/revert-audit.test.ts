import { describe, expect, it } from 'vitest';

import {
  changedRowTotal,
  describeRevertEntryAfter,
  describeRevertMasterCounts,
  REVERT_AUDIT_LISTS,
  REVERT_AUDIT_LIST_LABELS,
  type RevertAuditCounts,
} from '@/lib/config/revert-audit';

/**
 * CR-03 C3-4 (AQP-673) AC-C34-4: the words of a revert's entry on SCR-16. The sentence is the mock-up's, character for character (docs/03-ux/screens/SCR-16.html, "Checkpoint revert"): the list names, only the lists that
 * changed, the three counts always all three. Pure. The counts are invented and are counts, never values (NFR-042).
 */

const NONE = { changed: 0, added: 0, removed: 0 } as const;

function counts(overrides: Partial<RevertAuditCounts> = {}): RevertAuditCounts {
  return { processRates: NONE, customerRates: NONE, materials: NONE, treatments: NONE, exchangeRates: NONE, ...overrides };
}

describe('AC-C34-4: the counts sentence', () => {
  it('is the mock-up sentence for two lists that changed, in the dialog order, and leaves out the lists that did not', () => {
    const changed = counts({ materials: { changed: 1, added: 0, removed: 1 }, processRates: { changed: 2, added: 0, removed: 0 } });
    expect(describeRevertMasterCounts(changed)).toBe('Master data restored (CR-03), as counts: Process rates 2 changed, 0 added, 0 removed; Materials 1 changed, 0 added, 1 removed');
  });

  it('names each of the five lists with the dialog words', () => {
    expect(REVERT_AUDIT_LISTS.map((list) => REVERT_AUDIT_LIST_LABELS[list])).toEqual(['Process rates', 'Customer rates', 'Materials', 'Treatment / Color list', 'Exchange rates']);
    const every = counts({
      processRates: { changed: 1, added: 0, removed: 0 },
      customerRates: { changed: 0, added: 3, removed: 0 },
      materials: { changed: 0, added: 0, removed: 4 },
      treatments: { changed: 5, added: 6, removed: 7 },
      exchangeRates: { changed: 2, added: 0, removed: 0 },
    });
    expect(describeRevertMasterCounts(every)).toBe(
      'Master data restored (CR-03), as counts: Process rates 1 changed, 0 added, 0 removed; Customer rates 0 changed, 3 added, 0 removed; Materials 0 changed, 0 added, 4 removed; ' +
        'Treatment / Color list 5 changed, 6 added, 7 removed; Exchange rates 2 changed, 0 added, 0 removed',
    );
  });

  it('says nothing when no list changed', () => {
    expect(describeRevertMasterCounts(counts())).toBeNull();
  });

  it('adds the three counts of a list to a total, the number of master entries a revert writes', () => {
    expect(changedRowTotal(counts())).toBe(0);
    expect(changedRowTotal(counts({ processRates: { changed: 2, added: 1, removed: 0 }, exchangeRates: { changed: 2, added: 0, removed: 0 } }))).toBe(5);
  });
});

describe('AC-C34-4: the after column of a revert entry', () => {
  it('reads an entry written before CR-03 as it always did', () => {
    expect(describeRevertEntryAfter({ version: 9, copiedFrom: 7 })).toBe('Version 9 (from version 7)');
  });

  it('follows the version with the counts, as the mock-up does', () => {
    const after = { version: 9, copiedFrom: 7, masters: true, counts: counts({ processRates: { changed: 2, added: 0, removed: 0 }, materials: { changed: 1, added: 0, removed: 1 } }) };
    expect(describeRevertEntryAfter(after)).toBe(
      'Version 9 (from version 7). Master data restored (CR-03), as counts: Process rates 2 changed, 0 added, 0 removed; Materials 1 changed, 0 added, 1 removed',
    );
  });

  it('says only the version for a configuration only target, and for a target whose lists all equal today\'s', () => {
    expect(describeRevertEntryAfter({ version: 9, copiedFrom: 7, masters: false, counts: null })).toBe('Version 9 (from version 7)');
    expect(describeRevertEntryAfter({ version: 9, copiedFrom: 7, masters: true, counts: counts() })).toBe('Version 9 (from version 7)');
  });

  it('says that no new version was made when the fields and formulas did not change, and still gives the counts', () => {
    const after = { version: 9, copiedFrom: null, masters: true, counts: counts({ treatments: { changed: 0, added: 1, removed: 0 } }) };
    expect(describeRevertEntryAfter(after)).toBe('Version 9 stays (the fields and formulas did not change). Master data restored (CR-03), as counts: Treatment / Color list 0 changed, 1 added, 0 removed');
  });
});
