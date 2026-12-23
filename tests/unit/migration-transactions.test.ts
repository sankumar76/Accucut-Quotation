import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/**
 * DEF-163 (AQP-527), architecture note `migration-transactions-note.md` sections 3 and 6 (T1, T6).
 *
 * Prisma 7.10.1 `migrate deploy` sends and commits each statement of a migration file on its own, so a file that stops
 * partway leaves its earlier statements committed. Two rules follow, and this test holds both:
 *
 *  1. The 33 migrations applied by 23 Dec 2026 are FROZEN (the 31 of the finding, and the two wrapped files applied since). `migrate deploy` never compares checksums, so an
 *     edit would change nothing on a database that already applied the file, and would make `migrate dev` offer a reset.
 *     Their text (headers included, wrong as some are) stays as it is; the correction lives in the docs.
 *  2. Every other migration wraps itself: `BEGIN;` as its first statement and `COMMIT;` as its last, nothing of
 *     transaction control in between. The one exception is a statement that cannot run in a transaction (for example
 *     `CREATE INDEX CONCURRENTLY`): it stands alone in its own file whose first line starts `-- non-transactional:`.
 *  3. Every other migration also bounds how long it waits for a lock (ADR-025 Decisions 1 and 5; DEF-239; AQP-667): a wrapped
 *     file's second statement, right after `BEGIN;`, is exactly `SET LOCAL lock_timeout = '5s';`; a non-transactional file is
 *     exactly two statements, `SET lock_timeout = '5s';` and then the one statement. Another value needs an architect ruling,
 *     recorded in LOCK_TIMEOUT_ALLOW_LIST with its reason (none exists).
 *
 * The `BEGIN` inside a PL/pgSQL function or a `DO` block is not a transaction, so the checker below reads the file as
 * PostgreSQL does (comments, quoted strings, quoted identifiers and dollar-quoted bodies are skipped) and looks at
 * top-level statements only.
 */

const MIGRATIONS_DIRECTORY = fileURLToPath(new URL('../../prisma/migrations/', import.meta.url));

/** The migration folders that existed at `master` e4d7e6dd (the 31 that were applied), then the two wrapped files applied since (ADR-025 Decision 5). */
const FROZEN_NAMES: ReadonlyArray<string> = [
  '20261103080000_config_versions',
  '20261104100000_users_and_login_throttles',
  '20261104100100_config_versions_created_by_foreign_key',
  '20261104120000_login_throttles_created_at',
  '20261106090000_audit_log',
  '20261106182200_process_items',
  '20261108100000_materials',
  '20261110040000_exchange_rates',
  '20261110120000_treatments',
  '20261111120000_customers',
  '20261113120000_tasks_and_estimates',
  '20261114120000_calculations',
  '20261114130000_estimate_nodes',
  '20261114140000_not_applicable_entries',
  '20261114150000_part_images',
  '20261115090000_job_runs',
  '20261115100000_job_runs_backup_grant',
  '20261116120000_approvals',
  '20261116140000_approvals_freeze_acts',
  '20261118120000_email_outbox_and_settings',
  '20261119120000_prune_heartbeat_runs',
  '20261120120000_config_checkpoints',
  '20261121120000_password_reset_tokens',
  '20261121160000_expire_unsent_assignment_mail',
  '20261122100000_customer_short_name',
  '20261122110000_task_subject_title_required',
  '20261123100000_estimate_status_prepared',
  '20261123130000_estimate_downloads',
  '20261123140000_estimate_node_kind',
  '20261123150000_estimate_status_quoted',
  '20261123160000_estimate_quoted_ignored',
  '20261204100000_task_folder_path_free_text',
  '20261222120000_customer_master_details',
];

/**
 * What each of them held: the SHA-256 of its text after CRLF becomes LF (as Prisma's own checksum does), by the 14-digit timestamp at the start of the folder name.
 * (The names are in the list above and not next to the hashes: a hash beside a word such as "token" looks like a credential to the secret scan, and these are checksums of public files.)
 */
const FROZEN_HASHES: Readonly<Record<string, string>> = {
  '20261103080000': '5d5b0794466162bfdac9b85ad7ae543a4d7ee17e3b79580a885e0eb26f288a1e',
  '20261104100000': '3a8d61a027b399cf4da1a5ef56d819b03b2fc692843d473b3839f7a8948ec0c8',
  '20261104100100': '9efea83f41a8e5b48ecd20548d6644a8809058d7ee8aaa0f680555e3e4043b31',
  '20261104120000': '5441f4816b79c2148c9d66b769cc0d37ecf1016748eb9af689b040f95212bcfb',
  '20261106090000': '754e1eed0486410850a8bbcc930871293009d95696e4e933b2834bf98821c52f',
  '20261106182200': '970687331d72a1302a076dc9d964b51c4c9289a5fb2782288cd841c68b02035a',
  '20261108100000': '8583a026e7d99d6fe0bb8921d5ecd6949b22ed99059a6e248e4c4ef24e1af05c',
  '20261110040000': 'df1921fce7779b21214dc2ac2c72a7fb464ddc9924ba9ba4b21ff9c62c803437',
  '20261110120000': 'a4ab861e9e65fdcc8dbf803c17c9e2aefa7b8d0836e3268ac3bb025354588d35',
  '20261111120000': '58991fd1fc06b233b5e59adf1353222c4521850f42327ee478b1b90140dc631b',
  '20261113120000': '83c88620155e6110111e1d7e27c6bd08ade572e137a5442c2d54566538b198b9',
  '20261114120000': '19ba7a0abbd686f52b4d3f664939cd51f5213e8c8fb909cae6f13bef1fa032ca',
  '20261114130000': '0075b8064cd3f6cb595529d27503b7984e9ed867fc3ef4b92f8fdd8bb035b4d9',
  '20261114140000': '6edbb6275eb8d56f48146805e0f1f450e3102eb3c9aace98a4cb4b0f919a89a1',
  '20261114150000': 'b7791b32187fea88a87e8770602ae8ed9b25105b83ef7806064b38936558dd76',
  '20261115090000': '345efc973c2aa7567f5d066cb6e4b28b55133ac4b3f864589a718c2731648b6b',
  '20261115100000': 'f4d7e1994375ae7bbd41e7e9c9cf32a2f21b1e67d03c30795fd14a0abe990e91',
  '20261116120000': '4352927d8344f9bf3aaf680e2adbe364005376268f3e3288b26aef79f6e9c45a',
  '20261116140000': '5f0779bc2636b52275ca0a47630d959a33afc8889cefb5643d0a39ba5d32ed84',
  '20261118120000': 'ba1fd92c2b8dc1361ac15253d8f1fb12a8fa0a06b02a50769ef55b359dd8be29',
  '20261119120000': '40cb8b05dd27dcd47faa8e48f8dd3d02bd4efe152aa6300655df746248e23638',
  '20261120120000': '15f2437aa34f83fa271b9f6dec582826b3fefd706de0f5bcdb2472fecb7feede',
  '20261121120000': '518b4c3b3d37e3c296fdb4a921cf57ec3c8065435f26f81b14c6e3182376cdfa',
  '20261121160000': 'a75cb5e9c61cc8018e81be68865a839156d9ef274527557d086691a209d0fdfc',
  '20261122100000': '491bff7e0f9ab40b70360fb059438fe62a41876ccbd3a1fcb47254845fc8d21d',
  '20261122110000': '19a851ba8c5f35ef2fe1b7df0c19b1c4451dd6397664f355fe4cbe3576b56d3a',
  '20261123100000': '91dd704cbdcb8a22677318d7187fead734a210f28d846840b8d85ada27fc8058',
  '20261123130000': '353eac2f2b1d144a76461a9be8ba9ace2947e1a6579c6adb442c076114469867',
  '20261123140000': 'a0c75964c26ee60fd31d51fb8514c3af4a35f9b244b7a24644e7e5dd12e004d2',
  '20261123150000': 'bc7aa197888c68d5f8f443a0ac94c62d71b0c3663644e1d13277b603f6d132c2',
  '20261123160000': '7ee243d6a9fa47d08626f4c8e695b96e06d2e4b6578a8e510ddc52b29a21763f',
  '20261204100000': '1e33b8cd5cdc758ddd4930d9bcc7c4f07fe645ed7a20dfab6e65096d38ac5d46',
  '20261222120000': '4cc36526313348446b1aa6dcadacd26b790d8dad278e72b771e29a9ceff74347',
};

const FROZEN_NAME_SET: ReadonlySet<string> = new Set(FROZEN_NAMES);

function timestampOf(folder: string): string {
  return folder.slice(0, 14);
}

const NON_TRANSACTIONAL_MARKER = /^-- non-transactional:/;

/** How long a new migration may wait for a lock (ADR-025 Decision 1): under the app's 10 s `statement_timeout`, so a statement queued behind a waiting migration is held about 5 s and does not fail on its own limit. */
const LOCK_TIMEOUT = '5s';

/**
 * A new migration that needs another value, with the architect's ruling as its reason (ADR-025 Decision 1). EMPTY: no such case exists.
 * Do not add an entry without a ruling recorded in the decision log.
 */
interface LockTimeoutException {
  readonly name: string;
  readonly value: string;
  readonly reason: string;
}
const LOCK_TIMEOUT_ALLOW_LIST: ReadonlyArray<LockTimeoutException> = [];

/** A top-level statement that sets or resets `lock_timeout` in any form. */
const LOCK_TIMEOUT_SETTER = /^(?:SET|RESET)\s+(?:(?:LOCAL|SESSION)\s+)?lock_timeout\b/i;
/** The wrong claim that four of the frozen headers make (note section 5). A new file must not repeat it. */
const FALSE_PREMISE = /Prisma runs the file in one/i;
/** First words of a statement that controls a transaction. */
const TRANSACTION_CONTROL = new Set(['BEGIN', 'START', 'COMMIT', 'END', 'ABORT', 'ROLLBACK']);

const IDENTIFIER_CHARACTER = /[A-Za-z0-9_$]/;
const DOLLAR_TAG = /^\$(?:[A-Za-z_\u0080-￿][A-Za-z0-9_\u0080-￿]*)?\$/;
const ESCAPE_STRING_PREFIX = /(?:^|[^A-Za-z0-9_$])[eE]$/;

function skipLineComment(sql: string, from: number): number {
  const end = sql.indexOf('\n', from);
  return end === -1 ? sql.length : end;
}

/** PostgreSQL block comments nest. Returns the index after the closing star-slash. */
function skipBlockComment(sql: string, from: number): number {
  let depth = 0;
  let index = from;
  while (index < sql.length) {
    if (sql.startsWith('/*', index)) {
      depth += 1;
      index += 2;
    } else if (sql.startsWith('*/', index)) {
      depth -= 1;
      index += 2;
      if (depth === 0) return index;
    } else {
      index += 1;
    }
  }
  throw new Error('Unterminated block comment.');
}

/** Returns the index after the closing quote. A doubled quote is a quote character; in an E-string a backslash escapes the next character. */
function skipQuoted(sql: string, from: number, quote: string, backslashEscapes: boolean): number {
  let index = from + 1;
  while (index < sql.length) {
    const character = sql[index];
    if (backslashEscapes && character === '\\') {
      index += 2;
    } else if (character === quote) {
      if (sql[index + 1] !== quote) return index + 1;
      index += 2;
    } else {
      index += 1;
    }
  }
  throw new Error('Unterminated quoted text.');
}

/** Returns the index after the closing tag of a dollar-quoted body that starts at `from`, or undefined when `$` there is not the start of one (for example `$1`). */
function skipDollarQuoted(sql: string, from: number): number | undefined {
  const previous = sql.charAt(from - 1);
  if (previous !== '' && IDENTIFIER_CHARACTER.test(previous)) return undefined;
  const tag = DOLLAR_TAG.exec(sql.slice(from, from + 80))?.[0];
  if (tag === undefined) return undefined;
  const close = sql.indexOf(tag, from + tag.length);
  if (close === -1) throw new Error(`Unterminated dollar-quoted body ${tag}.`);
  return close + tag.length;
}

/**
 * The top-level statements of a SQL script, without their `;` and without comments, in order. Text inside a quoted
 * string, a quoted identifier or a dollar-quoted body belongs to its statement and never ends it.
 */
function splitTopLevelStatements(sql: string): string[] {
  const statements: string[] = [];
  let current = '';
  const finish = (): void => {
    const text = current.trim();
    if (text !== '') statements.push(text);
    current = '';
  };

  let index = 0;
  while (index < sql.length) {
    const character = sql[index];
    let end = index + 1;
    if (character === '-' && sql[index + 1] === '-') {
      end = skipLineComment(sql, index);
      current += ' ';
    } else if (character === '/' && sql[index + 1] === '*') {
      end = skipBlockComment(sql, index);
      current += ' ';
    } else if (character === "'") {
      end = skipQuoted(sql, index, "'", ESCAPE_STRING_PREFIX.test(current));
      current += sql.slice(index, end);
    } else if (character === '"') {
      end = skipQuoted(sql, index, '"', false);
      current += sql.slice(index, end);
    } else if (character === '$') {
      end = skipDollarQuoted(sql, index) ?? index + 1;
      current += sql.slice(index, end);
    } else if (character === ';') {
      finish();
    } else {
      current += character;
    }
    index = end;
  }
  finish();
  return statements;
}

function firstWord(statement: string): string {
  return /^[A-Za-z]+/.exec(statement)?.[0].toUpperCase() ?? '';
}

function isTransactionControl(statement: string): boolean {
  return TRANSACTION_CONTROL.has(firstWord(statement));
}

/** A statement with case, runs of white space and the spacing around `=` normalised, so `set   local lock_timeout='5s'` equals `SET LOCAL lock_timeout = '5s'`. */
function normalised(statement: string): string {
  return statement.replace(/\s+/g, ' ').replace(/ ?= ?/g, ' = ').trim().toLowerCase();
}

function isLockTimeoutSetter(statement: string): boolean {
  return LOCK_TIMEOUT_SETTER.test(statement.trim());
}

/**
 * What is wrong with a NEW migration file, as a list of reasons (empty when it follows the rule). A file it cannot read
 * is reported, not thrown, so the failure names the file.
 */
function transactionProblems(sql: string, lockTimeout: string = LOCK_TIMEOUT): string[] {
  const problems: string[] = [];
  if (FALSE_PREMISE.test(sql)) {
    problems.push('says "Prisma runs the file in one" transaction, which Prisma 7.4.0 and later does not do');
  }
  let statements: string[];
  try {
    statements = splitTopLevelStatements(sql);
  } catch (error) {
    return [...problems, `cannot be read as SQL: ${error instanceof Error ? error.message : String(error)}`];
  }
  if (statements.some((statement) => /\bBEGIN\s+ATOMIC\b/i.test(statement))) {
    problems.push('uses BEGIN ATOMIC, whose body holds top-level semicolons this check cannot tell from statement ends');
  }
  if (statements.length === 0) return [...problems, 'holds no statement'];

  const firstLine = sql.replace(/^﻿/, '').split(/\r?\n/, 1)[0] ?? '';
  if (NON_TRANSACTIONAL_MARKER.test(firstLine)) {
    if (statements.length !== 2) {
      problems.push(`is marked non-transactional but holds ${statements.length} statements: it must hold exactly two, SET lock_timeout = '${lockTimeout}'; and then the one statement (ADR-025)`);
      return problems;
    }
    const [setting = '', statement = ''] = statements;
    if (normalised(setting) !== `set lock_timeout = '${lockTimeout}'`) {
      problems.push(`is marked non-transactional but its first statement is not SET lock_timeout = '${lockTimeout}'; (SET LOCAL does nothing outside a transaction) (ADR-025)`);
    }
    if (isTransactionControl(statement)) problems.push('is marked non-transactional but its one statement is transaction control');
    if (isLockTimeoutSetter(statement)) problems.push('is marked non-transactional but its one statement sets lock_timeout');
    return problems;
  }

  const first = statements[0] ?? '';
  const last = statements[statements.length - 1] ?? '';
  if (!/^BEGIN$/i.test(first)) problems.push('does not start with BEGIN; (a statement that cannot run in a transaction stands alone in a file whose first line starts "-- non-transactional:")');
  if (!/^COMMIT$/i.test(last)) problems.push('does not end with COMMIT;');
  const expectedLockTimeout = `set local lock_timeout = '${lockTimeout}'`;
  const bounded = normalised(statements[1] ?? '') === expectedLockTimeout;
  // Without a BEGIN; first there is no "right after BEGIN;" to judge, and the reason above already says what is wrong.
  if (/^BEGIN$/i.test(first) && !bounded) {
    const elsewhere = statements.some((statement, index) => index !== 1 && isLockTimeoutSetter(statement));
    problems.push(
      elsewhere
        ? `sets lock_timeout in the wrong place: its second statement, right after BEGIN;, must be SET LOCAL lock_timeout = '${lockTimeout}'; (ADR-025)`
        : `its second statement, right after BEGIN;, is not SET LOCAL lock_timeout = '${lockTimeout}'; (ADR-025: a migration waits for a lock at most ${lockTimeout})`,
    );
  } else if (bounded && statements.slice(2).some(isLockTimeoutSetter)) {
    problems.push('sets lock_timeout again after its second statement, which would undo the bound (ADR-025)');
  }
  if (statements.slice(bounded ? 2 : 1, -1).length === 0) problems.push('holds no statement between BEGIN; and COMMIT;');
  if (statements.slice(1, -1).some(isTransactionControl)) problems.push('holds BEGIN, COMMIT, ROLLBACK or another transaction-control statement between its first and last statement');
  return problems;
}

function migrationFolders(): string[] {
  return readdirSync(MIGRATIONS_DIRECTORY)
    .filter((name) => statSync(join(MIGRATIONS_DIRECTORY, name)).isDirectory())
    .sort();
}

function readMigration(folder: string): string {
  const file = join(MIGRATIONS_DIRECTORY, folder, 'migration.sql');
  expect(existsSync(file), `${folder} has no migration.sql`).toBe(true);
  return readFileSync(file, 'utf8');
}

describe('the 33 applied migrations are frozen (DEF-163, ADR-025 Decision 5: never edited after being applied)', () => {
  it('holds 33 names and 33 checksums, one for each name and no other (AC-667-1)', () => {
    expect(FROZEN_NAMES).toHaveLength(33);
    expect(FROZEN_NAME_SET.size).toBe(33);
    expect(Object.keys(FROZEN_HASHES).sort()).toEqual(FROZEN_NAMES.map(timestampOf).sort());
  });

  it.each(FROZEN_NAMES.map((name) => [name]))('%s is still there and byte-identical to what was applied (SHA-256 after CRLF to LF)', (name) => {
    const text = readMigration(name).replace(/\r\n/g, '\n');
    const hash = createHash('sha256').update(text).digest('hex');
    expect(hash, `${name} was edited. Do not edit an applied migration, not even a comment: correct the docs instead (migration-transactions-note.md section 3 a)`).toBe(FROZEN_HASHES[timestampOf(name)]);
  });
});

describe('every new migration wraps itself in one transaction and bounds its lock wait (DEF-163 rule, T1 and T6; ADR-025, AC-667-1 and AC-667-2)', () => {
  const newFolders = migrationFolders().filter((name) => !FROZEN_NAME_SET.has(name));

  it('has no frozen name that is missing from the folder (nothing was deleted or renamed)', () => {
    const present = new Set(migrationFolders());
    expect([...FROZEN_NAMES].filter((name) => !present.has(name))).toEqual([]);
  });

  it('keeps the allow-list of other lock_timeout values empty: no ruling exists (AC-667-1)', () => {
    expect(LOCK_TIMEOUT_ALLOW_LIST).toEqual([]);
  });

  it('the value checked for each new folder is the 5 s bound, or its own entry in the allow-list', () => {
    const allowed = new Map(LOCK_TIMEOUT_ALLOW_LIST.map((entry) => [entry.name, entry.value] as const));
    expect(LOCK_TIMEOUT).toBe('5s');
    expect(newFolders.every((name) => (allowed.get(name) ?? LOCK_TIMEOUT).length > 0)).toBe(true);
  });

  it('each starts with BEGIN; then SET LOCAL lock_timeout; ends with COMMIT; and holds no transaction control between, or is SET lock_timeout and one non-transactional statement (none exists yet when this list is empty)', () => {
    const allowed = new Map(LOCK_TIMEOUT_ALLOW_LIST.map((entry) => [entry.name, entry.value] as const));
    const broken = newFolders
      .map((name) => [name, transactionProblems(readMigration(name), allowed.get(name) ?? LOCK_TIMEOUT)] as const)
      .filter(([, problems]) => problems.length > 0);
    expect(Object.fromEntries(broken)).toEqual({});
  });
});

describe('the checker itself (a fixture for each refusal)', () => {
  const BOUND = "SET LOCAL lock_timeout = '5s';";
  const wrapped = (body: string): string => `-- header\nBEGIN;\n${BOUND}\n${body}\nCOMMIT;\n`;

  describe('accepts', () => {
    it('a wrapped file', () => {
      expect(transactionProblems(wrapped('ALTER TABLE a ADD COLUMN b integer;\nCREATE INDEX i ON a (b);'))).toEqual([]);
    });

    it('a wrapped file with lower-case keywords and CRLF line ends', () => {
      expect(transactionProblems("begin;\r\nset local lock_timeout = '5s';\r\nalter table a add column b integer;\r\ncommit;\r\n")).toEqual([]);
    });

    it('a wrapped file holding a function whose body has BEGIN and END (a dollar-quoted body is not a transaction)', () => {
      const body = 'CREATE FUNCTION f() RETURNS trigger LANGUAGE plpgsql AS $$\nBEGIN\n  RETURN NEW;\nEND;\n$$;';
      expect(transactionProblems(wrapped(body))).toEqual([]);
    });

    it('a wrapped file holding a DO block with a named dollar tag and a COMMIT; inside it', () => {
      const body = 'DO $body$\nBEGIN\n  PERFORM 1;\n  COMMIT;\nEND\n$body$;';
      expect(transactionProblems(wrapped(body))).toEqual([]);
    });

    it('BEGIN; and COMMIT; that only appear in comments, strings and quoted identifiers', () => {
      const body = [
        '-- BEGIN; COMMIT; ROLLBACK;',
        '/* BEGIN; /* nested; COMMIT; */ ROLLBACK; */',
        "INSERT INTO a (b) VALUES ('BEGIN; COMMIT;'), ('it''s; ROLLBACK;');",
        "INSERT INTO a (b) VALUES (E'a\\'; COMMIT; b');",
        'ALTER TABLE "BEGIN;" ADD COLUMN "COMMIT;" integer;',
      ].join('\n');
      expect(transactionProblems(wrapped(body))).toEqual([]);
    });

    it('a parameter-like $1 is not the start of a dollar-quoted body', () => {
      expect(transactionProblems(wrapped('PREPARE p AS SELECT $1; EXECUTE p(1);'))).toEqual([]);
    });

    it('a wrapped file whose lock_timeout line differs only in case and spacing (AC-667-1)', () => {
      for (const line of ["set local lock_timeout = '5s'", "SET   LOCAL   lock_timeout='5s'", "Set Local LOCK_TIMEOUT =   '5s'"]) {
        expect(transactionProblems(`BEGIN;\n${line};\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n`)).toEqual([]);
      }
    });

    it('a wrapped file whose body then runs more statements and a function that mentions lock_timeout in its text', () => {
      const body = "ALTER TABLE a ADD COLUMN b integer;\nCOMMENT ON COLUMN a.b IS 'SET LOCAL lock_timeout = 0;';";
      expect(transactionProblems(wrapped(body))).toEqual([]);
    });

    it('a wrapped file with another value when the allow-list entry names it (the mechanism, not a use: the list is empty)', () => {
      expect(transactionProblems("BEGIN;\nSET LOCAL lock_timeout = '20s';\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n", '20s')).toEqual([]);
    });

    it('a non-transactional file that is SET lock_timeout and then the one statement (AC-667-2)', () => {
      expect(
        transactionProblems("-- non-transactional: CREATE INDEX CONCURRENTLY cannot run in a transaction\nSET lock_timeout = '5s';\nCREATE INDEX CONCURRENTLY i ON a (b);\n"),
      ).toEqual([]);
      expect(transactionProblems("-- non-transactional: because\nset   lock_timeout='5s';\nALTER TYPE t ADD VALUE 'x';\n")).toEqual([]);
    });
  });

  describe('refuses', () => {
    it('a file with no wrap', () => {
      const problems = transactionProblems("SET LOCAL lock_timeout = '5s';\nALTER TABLE a ADD COLUMN b integer;\nCREATE INDEX i ON a (b);\n");
      expect(problems.join(' ')).toMatch(/does not start with BEGIN;/);
      expect(problems.join(' ')).toMatch(/does not end with COMMIT;/);
    });

    it('a single statement without the non-transactional marker', () => {
      expect(transactionProblems('ALTER TABLE a ADD COLUMN b integer;\n').join(' ')).toMatch(/does not start with BEGIN;/);
    });

    it('a file that starts with BEGIN; but has no COMMIT;', () => {
      const problems = transactionProblems(`BEGIN;\n${BOUND}\nALTER TABLE a ADD COLUMN b integer;\nALTER TABLE a ADD COLUMN c integer;\n`);
      expect(problems).toEqual(['does not end with COMMIT;']);
    });

    it('a file that ends with COMMIT; but has no BEGIN;', () => {
      const problems = transactionProblems(`${BOUND}\nALTER TABLE a ADD COLUMN b integer;\nALTER TABLE a ADD COLUMN c integer;\nCOMMIT;\n`);
      expect(problems).toEqual([expect.stringMatching(/does not start with BEGIN;/)]);
    });

    it('a wrap with nothing inside', () => {
      expect(transactionProblems(`BEGIN;\n${BOUND}\nCOMMIT;\n`)).toEqual(['holds no statement between BEGIN; and COMMIT;']);
    });

    it('a second BEGIN; in the middle', () => {
      expect(transactionProblems(wrapped('ALTER TABLE a ADD COLUMN b integer;\nBEGIN;\nALTER TABLE a ADD COLUMN c integer;')).join(' ')).toMatch(/transaction-control statement between/);
    });

    it('a COMMIT; in the middle', () => {
      expect(transactionProblems(wrapped('ALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\nALTER TABLE a ADD COLUMN c integer;')).join(' ')).toMatch(/transaction-control statement between/);
    });

    it('a ROLLBACK; in the middle', () => {
      expect(transactionProblems(wrapped('ALTER TABLE a ADD COLUMN b integer;\nROLLBACK;')).join(' ')).toMatch(/transaction-control statement between/);
    });

    it('START TRANSACTION, END and ABORT in the middle (other spellings of the same thing)', () => {
      for (const statement of ['START TRANSACTION;', 'END;', 'ABORT;']) {
        expect(transactionProblems(wrapped(`ALTER TABLE a ADD COLUMN b integer;\n${statement}`)).join(' ')).toMatch(/transaction-control statement between/);
      }
    });

    it('a marked file that holds three statements', () => {
      expect(
        transactionProblems("-- non-transactional: because\nSET lock_timeout = '5s';\nCREATE INDEX CONCURRENTLY i ON a (b);\nCREATE INDEX CONCURRENTLY j ON a (c);\n"),
      ).toEqual([expect.stringMatching(/holds 3 statements: it must hold exactly two/)]);
    });

    it('a marked file that holds one statement and no SET lock_timeout (AC-667-2)', () => {
      expect(transactionProblems('-- non-transactional: because\nCREATE INDEX CONCURRENTLY i ON a (b);\n')).toEqual([expect.stringMatching(/holds 1 statements: it must hold exactly two/)]);
    });

    it('a marked file whose first statement is the wrong value, SET LOCAL, or something else (AC-667-2)', () => {
      for (const first of ["SET lock_timeout = '30s'", "SET LOCAL lock_timeout = '5s'", "SET SESSION lock_timeout = '5s'", "SET statement_timeout = '5s'"]) {
        expect(transactionProblems(`-- non-transactional: because\n${first};\nCREATE INDEX CONCURRENTLY i ON a (b);\n`)).toEqual([
          expect.stringMatching(/first statement is not SET lock_timeout = '5s'/),
        ]);
      }
    });

    it('a marked file whose second statement is a BEGIN; or sets lock_timeout itself', () => {
      expect(transactionProblems("-- non-transactional: because\nSET lock_timeout = '5s';\nBEGIN;\n")).toEqual(['is marked non-transactional but its one statement is transaction control']);
      expect(transactionProblems("-- non-transactional: because\nSET lock_timeout = '5s';\nRESET lock_timeout;\n")).toEqual(['is marked non-transactional but its one statement sets lock_timeout']);
    });

    it('a wrapped file with no lock_timeout line (AC-667-1)', () => {
      expect(transactionProblems('BEGIN;\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n')).toEqual([
        expect.stringMatching(/second statement, right after BEGIN;, is not SET LOCAL lock_timeout = '5s';/),
      ]);
    });

    it('a wrapped file with the wrong value, in any form (AC-667-1)', () => {
      for (const line of ["SET LOCAL lock_timeout = '30s'", "SET LOCAL lock_timeout = 0", "SET LOCAL lock_timeout = '5000ms'", "SET lock_timeout = '5s'", "SET SESSION lock_timeout = '5s'", "SET LOCAL statement_timeout = '5s'"]) {
        expect(transactionProblems(`BEGIN;\n${line};\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n`).join(' ')).toMatch(/second statement, right after BEGIN;, is not SET LOCAL lock_timeout = '5s';|wrong place/);
        expect(transactionProblems(`BEGIN;\n${line};\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n`)).not.toEqual([]);
      }
    });

    it('a wrapped file whose lock_timeout line is in the wrong place (AC-667-1)', () => {
      const third = transactionProblems("BEGIN;\nALTER TABLE a ADD COLUMN b integer;\nSET LOCAL lock_timeout = '5s';\nCOMMIT;\n");
      expect(third).toEqual([expect.stringMatching(/wrong place/)]);
      const last = transactionProblems("BEGIN;\nALTER TABLE a ADD COLUMN b integer;\nCREATE INDEX i ON a (b);\nSET LOCAL lock_timeout = '5s';\nCOMMIT;\n");
      expect(last).toEqual([expect.stringMatching(/wrong place/)]);
      const before = transactionProblems("SET LOCAL lock_timeout = '5s';\nBEGIN;\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n");
      expect(before.join(' ')).toMatch(/does not start with BEGIN;/);
    });

    it('a wrapped file that raises the bound again after its second statement', () => {
      expect(transactionProblems(wrapped("SET LOCAL lock_timeout = 0;\nALTER TABLE a ADD COLUMN b integer;"))).toEqual([expect.stringMatching(/sets lock_timeout again/)]);
      expect(transactionProblems(wrapped('RESET lock_timeout;\nALTER TABLE a ADD COLUMN b integer;'))).toEqual([expect.stringMatching(/sets lock_timeout again/)]);
    });

    it('a file that the allow-list gives another value, when its line says the 5 s value (the value must match its entry)', () => {
      expect(transactionProblems(wrapped('ALTER TABLE a ADD COLUMN b integer;'), '20s')).toEqual([expect.stringMatching(/is not SET LOCAL lock_timeout = '20s';/)]);
    });

    it('a marked file whose one statement is a BEGIN;', () => {
      expect(transactionProblems("-- non-transactional: because\nSET lock_timeout = '5s';\nBEGIN;\n")).toEqual(['is marked non-transactional but its one statement is transaction control']);
    });

    it('a marker that is not on the first line', () => {
      const problems = transactionProblems("-- a header\n-- non-transactional: because\nSET lock_timeout = '5s';\nCREATE INDEX CONCURRENTLY i ON a (b);\n");
      expect(problems.join(' ')).toMatch(/does not start with BEGIN;/);
    });

    it('a file that holds no statement', () => {
      expect(transactionProblems('-- only a comment\n')).toEqual(['holds no statement']);
    });

    it('the false premise "Prisma runs the file in one" in a header', () => {
      const problems = transactionProblems(`-- Prisma runs the file in one transaction.\nBEGIN;\n${BOUND}\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n`);
      expect(problems).toEqual([expect.stringContaining('Prisma runs the file in one')]);
    });

    it('BEGIN ATOMIC, whose body this check cannot split', () => {
      const body = 'CREATE FUNCTION f() RETURNS integer LANGUAGE sql BEGIN ATOMIC SELECT 1; END;';
      expect(transactionProblems(wrapped(body)).join(' ')).toMatch(/BEGIN ATOMIC/);
    });

    it('text it cannot read: an unterminated string, comment or dollar-quoted body', () => {
      for (const body of ["SELECT 'open;", 'SELECT 1; /* open', 'DO $$ BEGIN NULL; END;']) {
        expect(transactionProblems(wrapped(body)).join(' ')).toMatch(/cannot be read as SQL/);
      }
    });
  });

  describe('the splitter', () => {
    it('splits on top-level semicolons only and drops comments', () => {
      expect(splitTopLevelStatements("SELECT 1; -- c; d\nSELECT ';' ; /* ; */ SELECT $$ ; $$")).toEqual(['SELECT 1', "SELECT ';'", 'SELECT $$ ; $$']);
    });

    it('keeps a statement that has no closing semicolon', () => {
      expect(splitTopLevelStatements('SELECT 1; SELECT 2')).toEqual(['SELECT 1', 'SELECT 2']);
    });
  });
});
