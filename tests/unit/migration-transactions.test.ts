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
 *  1. The 31 migrations applied at the time of the finding are FROZEN. `migrate deploy` never compares checksums, so an
 *     edit would change nothing on a database that already applied the file, and would make `migrate dev` offer a reset.
 *     Their text (headers included, wrong as some are) stays as it is; the correction lives in the docs.
 *  2. Every other migration wraps itself: `BEGIN;` as its first statement and `COMMIT;` as its last, nothing of
 *     transaction control in between. The one exception is a statement that cannot run in a transaction (for example
 *     `CREATE INDEX CONCURRENTLY`): it stands alone in its own file whose first line starts `-- non-transactional:`.
 *
 * The `BEGIN` inside a PL/pgSQL function or a `DO` block is not a transaction, so the checker below reads the file as
 * PostgreSQL does (comments, quoted strings, quoted identifiers and dollar-quoted bodies are skipped) and looks at
 * top-level statements only.
 */

const MIGRATIONS_DIRECTORY = fileURLToPath(new URL('../../prisma/migrations/', import.meta.url));

/** The migration folders that existed at `master` e4d7e6dd: the 31 that were applied. */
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
};

const FROZEN_NAME_SET: ReadonlySet<string> = new Set(FROZEN_NAMES);

function timestampOf(folder: string): string {
  return folder.slice(0, 14);
}

const NON_TRANSACTIONAL_MARKER = /^-- non-transactional:/;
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

/**
 * What is wrong with a NEW migration file, as a list of reasons (empty when it follows the rule). A file it cannot read
 * is reported, not thrown, so the failure names the file.
 */
function transactionProblems(sql: string): string[] {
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
    if (statements.length !== 1) problems.push(`is marked non-transactional but holds ${statements.length} statements: it must hold exactly one`);
    else if (isTransactionControl(statements[0] ?? '')) problems.push('is marked non-transactional but its one statement is transaction control');
    return problems;
  }

  const first = statements[0] ?? '';
  const last = statements[statements.length - 1] ?? '';
  if (!/^BEGIN$/i.test(first)) problems.push('does not start with BEGIN; (a statement that cannot run in a transaction stands alone in a file whose first line starts "-- non-transactional:")');
  if (!/^COMMIT$/i.test(last)) problems.push('does not end with COMMIT;');
  if (statements.length < 3) problems.push('holds no statement between BEGIN; and COMMIT;');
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

describe('the 31 applied migrations are frozen (DEF-163, never edited after being applied)', () => {
  it('holds 31 names and 31 checksums, one for each name and no other', () => {
    expect(FROZEN_NAMES).toHaveLength(31);
    expect(FROZEN_NAME_SET.size).toBe(31);
    expect(Object.keys(FROZEN_HASHES).sort()).toEqual(FROZEN_NAMES.map(timestampOf).sort());
  });

  it.each(FROZEN_NAMES.map((name) => [name]))('%s is still there and byte-identical to what was applied (SHA-256 after CRLF to LF)', (name) => {
    const text = readMigration(name).replace(/\r\n/g, '\n');
    const hash = createHash('sha256').update(text).digest('hex');
    expect(hash, `${name} was edited. Do not edit an applied migration, not even a comment: correct the docs instead (migration-transactions-note.md section 3 a)`).toBe(FROZEN_HASHES[timestampOf(name)]);
  });
});

describe('every new migration wraps itself in one transaction (DEF-163 rule, T1 and T6)', () => {
  const newFolders = migrationFolders().filter((name) => !FROZEN_NAME_SET.has(name));

  it('has no frozen name that is missing from the folder (nothing was deleted or renamed)', () => {
    const present = new Set(migrationFolders());
    expect([...FROZEN_NAMES].filter((name) => !present.has(name))).toEqual([]);
  });

  it('each starts with BEGIN; ends with COMMIT; and holds no transaction control between, or is one non-transactional statement alone (none exists yet when this list is empty)', () => {
    const broken = newFolders
      .map((name) => [name, transactionProblems(readMigration(name))] as const)
      .filter(([, problems]) => problems.length > 0);
    expect(Object.fromEntries(broken)).toEqual({});
  });
});

describe('the checker itself (a fixture for each refusal)', () => {
  const wrapped = (body: string): string => `-- header\nBEGIN;\n${body}\nCOMMIT;\n`;

  describe('accepts', () => {
    it('a wrapped file', () => {
      expect(transactionProblems(wrapped('ALTER TABLE a ADD COLUMN b integer;\nCREATE INDEX i ON a (b);'))).toEqual([]);
    });

    it('a wrapped file with lower-case keywords and CRLF line ends', () => {
      expect(transactionProblems('begin;\r\nalter table a add column b integer;\r\ncommit;\r\n')).toEqual([]);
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

    it('one statement alone in a file whose first line is the non-transactional marker', () => {
      expect(transactionProblems('-- non-transactional: CREATE INDEX CONCURRENTLY cannot run in a transaction\nCREATE INDEX CONCURRENTLY i ON a (b);\n')).toEqual([]);
    });
  });

  describe('refuses', () => {
    it('a file with no wrap', () => {
      const problems = transactionProblems('ALTER TABLE a ADD COLUMN b integer;\nCREATE INDEX i ON a (b);\n');
      expect(problems.join(' ')).toMatch(/does not start with BEGIN;/);
      expect(problems.join(' ')).toMatch(/does not end with COMMIT;/);
    });

    it('a single statement without the non-transactional marker', () => {
      expect(transactionProblems('ALTER TABLE a ADD COLUMN b integer;\n').join(' ')).toMatch(/does not start with BEGIN;/);
    });

    it('a file that starts with BEGIN; but has no COMMIT;', () => {
      const problems = transactionProblems('BEGIN;\nALTER TABLE a ADD COLUMN b integer;\nALTER TABLE a ADD COLUMN c integer;\n');
      expect(problems).toEqual(['does not end with COMMIT;']);
    });

    it('a file that ends with COMMIT; but has no BEGIN;', () => {
      const problems = transactionProblems('ALTER TABLE a ADD COLUMN b integer;\nALTER TABLE a ADD COLUMN c integer;\nCOMMIT;\n');
      expect(problems).toEqual([expect.stringMatching(/does not start with BEGIN;/)]);
    });

    it('a wrap with nothing inside', () => {
      expect(transactionProblems('BEGIN;\nCOMMIT;\n')).toEqual(['holds no statement between BEGIN; and COMMIT;']);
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

    it('a marked file that holds two statements', () => {
      expect(transactionProblems('-- non-transactional: because\nCREATE INDEX CONCURRENTLY i ON a (b);\nCREATE INDEX CONCURRENTLY j ON a (c);\n')).toEqual([
        'is marked non-transactional but holds 2 statements: it must hold exactly one',
      ]);
    });

    it('a marked file whose one statement is a BEGIN;', () => {
      expect(transactionProblems('-- non-transactional: because\nBEGIN;\n')).toEqual(['is marked non-transactional but its one statement is transaction control']);
    });

    it('a marker that is not on the first line', () => {
      const problems = transactionProblems('-- a header\n-- non-transactional: because\nCREATE INDEX CONCURRENTLY i ON a (b);\n');
      expect(problems.join(' ')).toMatch(/does not start with BEGIN;/);
    });

    it('a file that holds no statement', () => {
      expect(transactionProblems('-- only a comment\n')).toEqual(['holds no statement']);
    });

    it('the false premise "Prisma runs the file in one" in a header', () => {
      const problems = transactionProblems(`-- Prisma runs the file in one transaction.\nBEGIN;\nALTER TABLE a ADD COLUMN b integer;\nCOMMIT;\n`);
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
