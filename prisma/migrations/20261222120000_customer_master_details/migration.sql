-- CR-04 story 14.01 (AQP-582, AQP-587; architecture note cr04-customer-master-sizing.md r7, sections 2.1 to 2.5 and 4.4; DL-746): the customer master. A customer gets five more
-- details (Type, State, Pincode, Country, GSTIN) and any number of phone numbers, and the audit log gets the index that "the latest entry of one object" needs.
--
-- EXPAND ONLY (DL-746 (6)): five nullable columns, one new table, one index. No drop, no rename, no NOT NULL on a column that already holds rows, and NO column carries a length bound
-- (Q-49, DL-736): the limits of the new fields live in `src/lib/masters/customer-details.ts` and nowhere else. The previous image ignores the columns, the table and the index.
--
-- DRAFT RULE (DL-746 (4)): while the pull request is a draft this file runs on CI's and on local throwaway databases ONLY, never on a persistent one. The folder is renamed (re-stamped) to a
-- timestamp later than the newest folder on `master` before the pull request is marked ready, and again just before merge if another migration has reached `master` since.
--
-- COPY, NOT MOVE (TR-014 (3)): `customers.phone` is NOT changed and NOT dropped. The new code writes it as the list joined with ", " on every phone change (the dual write), so the previous image
-- shows every number after a rollback of the image. Every customer's phone, DELETED CUSTOMERS INCLUDED (a later restore by import must lose nothing), is copied into `customer_phones`, one
-- entry per piece. The split is `splitPhoneList` of `src/lib/masters/customer-details.ts` stated in SQL, and an integration test runs both on the same strings and requires equal results:
--   * a piece ends at a comma, a semicolon, a slash or a line break (CR, LF or CRLF); a space, a hyphen, a bracket, a dot or a leading "+" belongs to the number;
--   * each piece is trimmed and an empty piece is dropped; the first copy of an exact repeat is kept; the order is kept and the positions run 1, 2, 3 ... after the drop.
-- A legacy value over a limit (more than 10 pieces, a piece over 30 characters) is copied exactly as it is: the database bounds nothing and nothing is ever cut. The copy writes no audit entry:
-- it is a migration, not a person's act. Name, e-mail and address are not changed and the address is not split into State, Pincode and Country (ASSUMPTION-79).
--
-- The index `idx_audit_log_object` serves the one read of the customer page, "the latest audit entry of this customer" (section 4.4). Building it takes a SHARE lock on `audit_log` for the build.
-- BEFORE THE PULL REQUEST IS MARKED READY the owner of the shared migrations reads the row count of `audit_log` on each set-up (a count only, no values); above about one million rows the owner
-- and the architect decide how the index is built (for example `CREATE INDEX CONCURRENTLY` in a file of its own, see tests/unit/migration-transactions.test.ts).
--
-- One transaction: BEGIN; first and COMMIT; last (DEF-163 rule); a failure anywhere rolls the whole file back.
--
-- Rollback. The normal rollback is the image only (no schema change): the previous image ignores all of this. To take the schema back as well (case 2 of architecture section 5.6), run the
-- statements below, in this order; the last one forgets the migration. NOTE the folder name in the last statement is the FINAL (re-stamped) name. Lost: Type, State, Pincode, Country, GSTIN
-- and any phone entry not yet in `customers.phone` (the dual write keeps that set empty). `scripts/sql/cr04-phone-resync.sql` brings phones changed through the previous image back in after
-- a roll forward.
--   DROP INDEX "idx_audit_log_object";
--   DROP TABLE "customer_phones";
--   ALTER TABLE "customers" DROP COLUMN "customer_type", DROP COLUMN "state", DROP COLUMN "pincode", DROP COLUMN "country", DROP COLUMN "gstin";
--   DELETE FROM "_prisma_migrations" WHERE "migration_name" = '20261222120000_customer_master_details';
BEGIN;

-- 1. The five details. All nullable, all unbounded TEXT, so adding them rewrites nothing (PostgreSQL 17: metadata only). `type` is avoided as a column name.
ALTER TABLE "customers"
    ADD COLUMN "customer_type" TEXT,
    ADD COLUMN "state" TEXT,
    ADD COLUMN "pincode" TEXT,
    ADD COLUMN "country" TEXT,
    ADD COLUMN "gstin" TEXT;

-- 2. The phone numbers of a customer, in the order the Admin typed them (DR-017). `position` is 1-based; `UNIQUE (customer_id, position)` is also the index for "the numbers of one customer".
-- There is no unique constraint on the number itself: a repeat is removed by a code rule (BR-099), and a database rule would refuse a re-ordering inside one statement.
-- Nothing here bounds the length of a number or the count of numbers (Q-49): both limits are constants in the code. Class Confidential.
CREATE TABLE "customer_phones" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "customer_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "number" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_phones_pkey" PRIMARY KEY ("id")
);

-- A customer is soft-deleted and never removed, so no cascade.
ALTER TABLE "customer_phones" ADD CONSTRAINT "fk_customer_phones_customer_id" FOREIGN KEY ("customer_id") REFERENCES "customers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION;

ALTER TABLE "customer_phones" ADD CONSTRAINT "uq_customer_phones_customer_id_position" UNIQUE ("customer_id", "position");

ALTER TABLE "customer_phones" ADD CONSTRAINT "ck_customer_phones_position_positive" CHECK ("position" >= 1);
ALTER TABLE "customer_phones" ADD CONSTRAINT "ck_customer_phones_number_not_blank" CHECK ("number" !~ '^[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]*$');

-- The runtime role reads, adds, changes and DELETES entries (the Excel file replaces a customer's list, and the Admin removes a number by hand); it cannot truncate the table.
REVOKE TRUNCATE ON TABLE "customer_phones" FROM "accucut_app";
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "customer_phones" TO "accucut_app";

-- 3. The copy of today's phone values (see the header). `regexp_split_to_table(...) WITH ORDINALITY` numbers the pieces in the order they stand in the text; the trim is
-- the white space of `String.prototype.trim` (the same set, written out, so no locale decides it: a no-break space and a byte-order mark are white space here as they are there), and a piece of nothing else is dropped.
INSERT INTO "customer_phones" ("customer_id", "position", "number")
WITH pieces AS (
    SELECT c."id" AS "customer_id",
           regexp_replace(p."piece", '^[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+|[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$', '', 'g') AS "number",
           p."ordinal" AS "ordinal"
    FROM "customers" c
    CROSS JOIN LATERAL regexp_split_to_table(c."phone", '[,;/\r\n]+') WITH ORDINALITY AS p("piece", "ordinal")
    WHERE c."phone" IS NOT NULL
),
first_copy AS (
    SELECT "customer_id", "number", MIN("ordinal") AS "ordinal"
    FROM pieces
    WHERE "number" <> ''
    GROUP BY "customer_id", "number"
)
SELECT "customer_id", (ROW_NUMBER() OVER (PARTITION BY "customer_id" ORDER BY "ordinal"))::SMALLINT, "number"
FROM first_copy;

-- 4. "The latest audit entry of one object" is one index probe (section 4.4). The audit log has only the two indexes of its own migration (by time; by actor and time), and neither serves it.
CREATE INDEX "idx_audit_log_object" ON "audit_log" ("object_type", "object_id", "created_at" DESC, "id" DESC);

COMMIT;
