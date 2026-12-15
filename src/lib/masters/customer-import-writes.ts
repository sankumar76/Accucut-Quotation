import { CUSTOMER_AUDIT_DETAILS, type CustomerAuditDetail } from './customer-details';
import type { ImportPreviewRow, ImportWarning } from './customer-import-preview';

/**
 * What the confirm writes, derived from the rows of the plan (STORY-14.03 AC-3, AC-4; sizing r7 3.6, 3.7; ADR-023 decisions 4, 5 and 11). Pure: the plan **is** the write plan, so what is written is exactly
 * what the same rules show in a preview, and no client value is read for it. Three kinds of write:
 *
 *  - an **add**: every field as it will be saved, the phone numbers in order, and the names of the fields given (the audit says "Fields given"). No rate is here: the new customer gets the defaults (11.2);
 *  - an **update**: only the fields that changed (a field the file gives as empty and the portal holds is `null`: it is cleared), the Code in the file's spelling when only its capitals differ, and the whole phone
 *    list when it changed;
 *  - a **restore**: the same, and the customer was deleted. A restore with no field change is still a restore.
 *
 * Nothing here holds a value that a log line or an audit entry may keep: the audit states are built from `shortName`, `name` and the names in `details` only (DL-742).
 */

/** The seven fields an add sets besides the Code and the Name, and the nine columns a change may set. */
export type WrittenColumn = 'name' | 'shortName' | 'customerType' | 'address' | 'state' | 'pincode' | 'country' | 'email' | 'gstin';

export interface AddWrite {
  readonly kind: 'add';
  readonly excelRow: number;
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
  /** The names of the fields that hold a value, in the order of the audit's closed list. */
  readonly details: ReadonlyArray<CustomerAuditDetail>;
}

export interface ChangeWrite {
  readonly kind: 'update' | 'restore';
  readonly excelRow: number;
  readonly customerId: string;
  /** The Code as the file spells it (the portal's own when it did not change). */
  readonly shortName: string;
  /** The Name the customer has after the write. */
  readonly name: string;
  /** The Name and the Code the customer held before (a restore: the ones it was deleted with). */
  readonly previousName: string;
  readonly previousShortName: string;
  /** Only the columns that change. A cleared field is `null`. */
  readonly set: Readonly<Partial<Record<WrittenColumn, string | null>>>;
  /** The whole new phone list, or `null` when the list does not change. */
  readonly phones: ReadonlyArray<string> | null;
  readonly details: ReadonlyArray<CustomerAuditDetail>;
  readonly clearedFields: number;
  readonly removedNumbers: number;
  /** A restore only: how many of the customer's rates differ from the defaults (a count, as the preview showed it). */
  readonly ratesDiffer: number;
  readonly warnings: ReadonlyArray<ImportWarning>;
}

export type Write = AddWrite | ChangeWrite;

const COLUMNS: ReadonlyArray<Exclude<WrittenColumn, 'name' | 'shortName'>> = ['customerType', 'address', 'state', 'pincode', 'country', 'email', 'gstin'];

const inAuditOrder = (names: ReadonlySet<CustomerAuditDetail>): ReadonlyArray<CustomerAuditDetail> => CUSTOMER_AUDIT_DETAILS.filter((name) => names.has(name));

/** The writes of a plan, in the order of the file. `customerIdOf` gives the stored customer an update or a restore row was matched to. */
export function writesOf(rows: ReadonlyArray<ImportPreviewRow>, customerIdOf: (excelRow: number) => string | undefined): ReadonlyArray<Write> {
  const writes: Write[] = [];
  for (const row of rows) {
    if (row.kind === 'add') {
      const given = new Set<CustomerAuditDetail>(COLUMNS.filter((column) => row.fields[column] !== null));
      if (row.phones.length > 0) given.add('phones');
      writes.push({ kind: 'add', excelRow: row.excelRow, shortName: row.shortName, name: row.name, ...row.fields, phones: [...row.phones], details: inAuditOrder(given) });
    } else if (row.kind === 'update' || row.kind === 'restore') {
      const customerId = customerIdOf(row.excelRow);
      if (customerId === undefined) throw new Error('A row to write has no customer.');
      const set: Partial<Record<WrittenColumn, string | null>> = {};
      const changed = new Set<CustomerAuditDetail>();
      for (const change of row.changes) {
        set[change.field] = change.after;
        if (change.field !== 'name') changed.add(change.field);
      }
      if (row.spellingChange !== null) {
        set.shortName = row.spellingChange.to;
        changed.add('shortName');
      }
      const phones = row.phones.changed ? row.phones.entries.filter((entry) => entry.status !== 'removed').map((entry) => entry.number) : null;
      if (phones !== null) changed.add('phones');
      const nameChange = row.changes.find((change) => change.field === 'name');
      writes.push({
        kind: row.kind,
        excelRow: row.excelRow,
        customerId,
        shortName: row.shortName,
        name: nameChange?.after ?? row.name,
        previousName: row.kind === 'restore' ? row.storedName : (nameChange?.before ?? row.name),
        previousShortName: row.spellingChange?.from ?? row.shortName,
        set,
        phones,
        details: inAuditOrder(changed),
        clearedFields: row.clearedFields,
        removedNumbers: row.phones.removedCount,
        ratesDiffer: row.kind === 'restore' ? row.ratesDiffer : 0,
        warnings: row.warnings,
      });
    }
  }
  return writes;
}
