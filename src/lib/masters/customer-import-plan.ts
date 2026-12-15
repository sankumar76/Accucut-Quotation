import { checkImportRow, HEADING_OF, type ParsedImportRow } from './customer-import-checks';
import { phonesRemoved } from './customer-details';
import type {
  ImportField,
  ImportFieldChange,
  ImportPhoneList,
  ImportPreviewRow,
  ImportPreviewTotals,
  ImportReason,
  ImportSpellingChange,
  ImportWarning,
} from './customer-import-preview';
import type { RawImportRow } from './customer-import-reading';
import { canonicalCustomerName, detailChangesFrom, type CustomerDetails, type CustomerFields } from './customers';

/**
 * The planner of the customer import's preview (STORY-14.02 AC-5, AC-6, AC-7, AC-8; BR-081, BR-083, BR-085, BR-086, BR-088, BR-100, BR-101; sizing r7 3.3.2, 3.4, 3.10; ADR-023). **Pure: it reads and writes
 * nothing.** It is given the rows read from the file and **every stored customer, deleted ones included** (one read, `customer-import-repository.ts`), and decides for each row:
 *
 *  - not found by its Code (trimmed, capitals ignored): **add**;
 *  - found and active: **update**, or **no change** when every importable field and the phone list equal the file's (a Code that differs in capital letters only is an update that takes the file's spelling, DL-741);
 *  - found and deleted: **restore** (DL-740), always, even with no field change; its diff is taken against what the deleted customer had stored;
 *  - any reason from the row checks (`customer-import-checks.ts`), or P05 (the Code twice in the file, capitals ignored: both rows, the import never picks one), or P06 (the Name is used by another customer, active
 *    or deleted, or by another row of the file with another Code): **problem**, listed with every reason.
 *
 * The diff reuses `detailChangesFrom`, the one rule the customer form's save uses (BR-092), so a field "changes" here exactly when it would on the page. A field is **cleared** when the file's cell is empty and the
 * stored value is not; Code and Name never clear (P01, P02). The phone list is compared with the stored one, order included; a stored number the cell lacks is **removed** by exact text, even when another number
 * takes its place, and an empty cell removes them all. **Rates never appear**: `ratesDiffer` is a count and no rate is in the answer. A customer that is not in the file is not in the answer.
 *
 * Reasons and warnings carry the Excel row, the Code and the heading and never a cell value (RISK-048); the one cell kept beside a reason is the Email cell with several addresses (`emailCell`, P09).
 */

/** One stored customer, as the matching needs it: the importable fields in stored form, the phone list in order, whether it is deleted, and how many of its rates differ from the defaults (a count, never a rate). */
export interface StoredCustomer {
  readonly id: string;
  readonly shortName: string;
  readonly name: string;
  readonly customerType: string | null;
  readonly address: string | null;
  readonly state: string | null;
  readonly pincode: string | null;
  readonly country: string | null;
  readonly email: string | null;
  readonly gstin: string | null;
  readonly phones: ReadonlyArray<string>;
  readonly deleted: boolean;
  readonly ratesDiffer: number;
  /**
   * Set only by the confirm (STORY-14.03 AC-6): the customer's `updated_at` is later than the preview's `previewedAt` (a hand edit, a delete or a restore since, and any phone change bumps it). The preview never sets it.
   * `createdSincePreview` says it was added after the preview, so a row that was an add then reads "taken".
   */
  readonly changedSincePreview?: boolean;
  readonly createdSincePreview?: boolean;
}

export interface ImportPlan {
  /** Every row that was read, in the order of the file. */
  readonly rows: ReadonlyArray<ImportPreviewRow>;
  readonly totals: ImportPreviewTotals;
  /** The stored customer each update or restore row was matched to, by Excel row. The confirm writes to these IDs and to no other. */
  readonly matches: ReadonlyMap<number, string>;
}

const DIFF_FIELDS: ReadonlyArray<Exclude<ImportField, 'shortName'>> = ['name', 'customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin'];

/** How a Code and a Name are compared with another: surrounding spaces and capitals do not matter (and a Name's runs of spaces are one). */
const codeKey = (code: string): string => code.trim().toLowerCase();
const nameKey = (name: string): string => canonicalCustomerName(name).toLowerCase();

function groupIndexes(parsed: ReadonlyArray<ParsedImportRow>, keyOf: (row: ParsedImportRow) => string | null): Map<string, number[]> {
  const groups = new Map<string, number[]>();
  parsed.forEach((row, index) => {
    const key = keyOf(row);
    if (key === null) return;
    groups.set(key, [...(groups.get(key) ?? []), index]);
  });
  return groups;
}

/** The rows of the file that stand in the way of this one: the first other row of the group, or `null` when the group is this row alone. */
function otherInGroup(group: ReadonlyArray<number> | undefined, self: number): number | null {
  return group?.find((index) => index !== self) ?? null;
}

function crossReasons(
  row: ParsedImportRow,
  index: number,
  parsed: ReadonlyArray<ParsedImportRow>,
  codeGroups: ReadonlyMap<string, ReadonlyArray<number>>,
  nameGroups: ReadonlyMap<string, ReadonlyArray<number>>,
  matched: StoredCustomer | undefined,
  storedByName: ReadonlyMap<string, ReadonlyArray<StoredCustomer>>,
): ImportReason[] {
  const found: ImportReason[] = [];
  if (row.shortName !== null) {
    const other = otherInGroup(codeGroups.get(codeKey(row.shortName)), index);
    const otherRow = other === null ? undefined : parsed[other];
    if (otherRow !== undefined) found.push({ code: 'P05', column: HEADING_OF.shortName, otherRow: otherRow.excelRow, otherCode: otherRow.shortName ?? '' });
  }
  if (row.name !== null) {
    const key = nameKey(row.name);
    // Another customer of the portal, active or deleted, that holds the name (a customer is never its own other).
    const holders = (storedByName.get(key) ?? []).filter((holder) => holder !== matched);
    const holder = holders.find((one) => !one.deleted) ?? holders[0];
    if (holder?.changedSincePreview === true) {
      // The confirm only (BR-096): the holder was added, renamed or deleted after the preview, so the name was taken in the meantime.
      found.push({ code: 'P11', column: HEADING_OF.name, taken: true });
    } else if (holder !== undefined) {
      found.push({
        code: 'P06',
        column: HEADING_OF.name,
        holderCode: holder.shortName,
        ...(holder.deleted ? { holderDeleted: true as const } : {}),
        ...(matched?.deleted === true ? { restoring: true as const } : {}),
      });
    }
    // Another row of this file with another Code and the same Name.
    const sameName = (nameGroups.get(key) ?? []).find((one) => {
      const candidate = parsed[one];
      return one !== index && candidate?.shortName != null && (row.shortName === null || codeKey(candidate.shortName) !== codeKey(row.shortName));
    });
    const sameNameRow = sameName === undefined ? undefined : parsed[sameName];
    if (sameNameRow !== undefined) found.push({ code: 'P06', column: HEADING_OF.name, otherRow: sameNameRow.excelRow, otherCode: sameNameRow.shortName ?? '' });
  }
  return found;
}

/** The phone list of an update or a restore: what stays, what is new and what is removed (BR-099, BR-100). */
function phoneListOf(before: ReadonlyArray<string>, after: ReadonlyArray<string>): ImportPhoneList {
  const same = before.length === after.length && before.every((number, position) => number === after[position]);
  if (same) return { changed: false, stored: [], entries: [], removedCount: 0, allRemoved: false };
  const kept = new Set(before);
  // The one rule for "a number is removed" is the shared `phonesRemoved` (BR-092, BR-100), so this count and the re-check at Confirm cannot disagree.
  const removed = phonesRemoved(before, after);
  const entries = [
    ...after.map((number) => ({ number, status: kept.has(number) ? ('kept' as const) : ('new' as const) })),
    ...removed.map((number) => ({ number, status: 'removed' as const })),
  ];
  return { changed: true, stored: [...before], entries, removedCount: removed.length, allRemoved: after.length === 0 && before.length > 0 };
}

function fieldChangesOf(before: StoredCustomer, row: ParsedImportRow): { changes: ImportFieldChange[]; phones: ImportPhoneList } {
  const details: CustomerDetails = {
    name: before.name,
    shortName: before.shortName,
    phone: null,
    email: before.email,
    address: before.address,
    customerType: before.customerType,
    state: before.state,
    pincode: before.pincode,
    country: before.country,
    gstin: before.gstin,
    phones: before.phones,
  };
  const wanted: CustomerFields = {
    name: row.name ?? before.name,
    email: row.email,
    address: row.address,
    customerType: row.customerType,
    state: row.state,
    pincode: row.pincode,
    country: row.country,
    gstin: row.gstin,
  };
  const changed = detailChangesFrom(details, wanted);
  const changes: ImportFieldChange[] = [];
  for (const field of DIFF_FIELDS) {
    const after = changed[field];
    if (after === undefined) continue;
    const was = before[field];
    changes.push({ field, before: was, after, cleared: after === null && was !== null });
  }
  return { changes, phones: phoneListOf(before.phones, row.phones) };
}

const spellingOf = (stored: StoredCustomer, row: ParsedImportRow): ImportSpellingChange | null =>
  row.shortName !== null && row.shortName !== stored.shortName ? { from: stored.shortName, to: row.shortName } : null;

function addRow(row: ParsedImportRow, warnings: ReadonlyArray<ImportWarning>): ImportPreviewRow {
  return {
    kind: 'add',
    excelRow: row.excelRow,
    shortName: row.shortName ?? '',
    name: row.name ?? '',
    warnings: [...warnings],
    fields: { customerType: row.customerType, address: row.address, state: row.state, pincode: row.pincode, country: row.country, email: row.email, gstin: row.gstin },
    phones: [...row.phones],
  };
}

function matchedRow(row: ParsedImportRow, stored: StoredCustomer): ImportPreviewRow {
  const { changes, phones } = fieldChangesOf(stored, row);
  const spellingChange = spellingOf(stored, row);
  const base = { excelRow: row.excelRow, shortName: row.shortName ?? '', name: row.name ?? '', warnings: [...row.warnings] };
  if (!stored.deleted && changes.length === 0 && !phones.changed && spellingChange === null) {
    // Nothing is written for the row, so a warning about a value that stays as it is would be noise (the Warnings tab lists rows that are imported).
    return { kind: 'noChange', ...base, warnings: [] };
  }
  const shared = { ...base, spellingChange, changes, phones, clearedFields: changes.filter((change) => change.cleared).length };
  return stored.deleted ? { kind: 'restore', ...shared, storedName: stored.name, ratesDiffer: stored.ratesDiffer } : { kind: 'update', ...shared };
}

function problemRow(row: ParsedImportRow, reasons: ReadonlyArray<ImportReason>): ImportPreviewRow {
  return {
    kind: 'problem',
    excelRow: row.excelRow,
    shortName: row.shortName,
    name: row.name,
    reasons: [...reasons],
    ...(row.emailCell === null ? {} : { emailCell: row.emailCell }),
  };
}

function totalsOf(rows: ReadonlyArray<ImportPreviewRow>): ImportPreviewTotals {
  const count = (kind: ImportPreviewRow['kind']): number => rows.filter((row) => row.kind === kind).length;
  const changed = rows.filter((row) => row.kind === 'update' || row.kind === 'restore');
  const withCleared = changed.filter((row) => row.clearedFields > 0);
  const withRemoved = changed.filter((row) => row.phones.removedCount > 0);
  const imported = rows.filter((row) => row.kind === 'add' || row.kind === 'update' || row.kind === 'restore');
  return {
    rowsRead: rows.length,
    toAdd: count('add'),
    toUpdate: count('update'),
    toRestore: count('restore'),
    noChange: count('noChange'),
    problemRows: count('problem'),
    rowsWithWarnings: imported.filter((row) => row.warnings.length > 0).length,
    clearedFields: withCleared.reduce((sum, row) => sum + row.clearedFields, 0),
    customersWithClearedFields: withCleared.length,
    removedNumbers: withRemoved.reduce((sum, row) => sum + row.phones.removedCount, 0),
    customersWithRemovedNumbers: withRemoved.length,
    spellingChanges: changed.filter((row) => row.spellingChange !== null).length,
  };
}

/**
 * Plans a file against every stored customer. The preview gives customers with no `changedSincePreview`; the confirm gives it, and a row that would write to a customer that changed since the preview (an update or a
 * restore), or an add whose Code or Name is now taken by a customer added or changed since, is **P11** (BR-096) and is skipped like any problem row.
 */
export function planImport(file: ReadonlyArray<RawImportRow>, customers: ReadonlyArray<StoredCustomer>): ImportPlan {
  const parsed = file.map(checkImportRow);
  const codeGroups = groupIndexes(parsed, (row) => (row.shortName === null ? null : codeKey(row.shortName)));
  const nameGroups = groupIndexes(parsed, (row) => (row.name === null ? null : nameKey(row.name)));
  const byCode = new Map<string, StoredCustomer>();
  const storedByName = new Map<string, StoredCustomer[]>();
  for (const customer of customers) {
    if (!byCode.has(codeKey(customer.shortName))) byCode.set(codeKey(customer.shortName), customer);
    const key = nameKey(customer.name);
    storedByName.set(key, [...(storedByName.get(key) ?? []), customer]);
  }

  const matches = new Map<number, string>();
  const rows = parsed.map((row, index): ImportPreviewRow => {
    const matched = row.shortName === null ? undefined : byCode.get(codeKey(row.shortName));
    const reasons = [...row.reasons, ...crossReasons(row, index, parsed, codeGroups, nameGroups, matched, storedByName)];
    if (reasons.length > 0) return problemRow(row, reasons);
    if (matched === undefined) return addRow(row, row.warnings);
    const planned = matchedRow(row, matched);
    // A row with nothing to write stays "no change" whatever happened to the customer since; one that would write to a changed customer is P11.
    if (matched.changedSincePreview === true && planned.kind !== 'noChange') {
      return problemRow(row, [{ code: 'P11', column: HEADING_OF.shortName, ...(matched.createdSincePreview === true ? { taken: true as const } : {}) }]);
    }
    if (planned.kind === 'update' || planned.kind === 'restore') matches.set(row.excelRow, matched.id);
    return planned;
  });
  return { rows, totals: totalsOf(rows), matches };
}

/** How often each reason and warning code occurs in the answer, for the one summary log line: counts of codes (P03: 2), never a value, a name or a Code (NFR-041). */
export function reasonCodeCounts(rows: ReadonlyArray<ImportPreviewRow>): Record<string, number> {
  const counts: Record<string, number> = {};
  const add = (code: string): void => {
    counts[code] = (counts[code] ?? 0) + 1;
  };
  for (const row of rows) {
    if (row.kind === 'problem') row.reasons.forEach((reason) => add(reason.code));
    else row.warnings.forEach((warning) => add(warning.code));
  }
  return counts;
}
