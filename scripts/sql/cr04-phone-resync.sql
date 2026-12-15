-- CR-04 (AQP-588; architecture note cr04-customer-master-sizing.md r7, section 2.5): bring the phone numbers back in after a ROLLBACK OF THE IMAGE and a roll forward again.
--
-- While the previous image runs it knows only `customers.phone` (one text). A phone changed through it exists nowhere else, and it also bumps `customers.updated_at`. When the new image is
-- put back, `customer_phones` holds the numbers of before the rollback. This script runs the copy of the migration's step 3 again, for the customers whose `updated_at` is LATER than the
-- time of the rollback: it replaces their list in `customer_phones` with the split of their current `customers.phone`. Customers not changed since keep their list as it is.
--
-- Run it as the OWNER role, BEFORE the new image starts (the runbook says when), after setting the time of the rollback for the session:
--     SET cr04.rollback_time = '2026-12-20 10:00:00+05:30';
--     \i scripts/sql/cr04-phone-resync.sql
-- The setting is required: without it the script stops with an error and changes nothing.
--
-- IDEMPOTENT: a second run gives the same rows (the list of a customer is replaced from `customers.phone`, which the script does not change). The split is the migration's and
-- `splitPhoneList`'s (`src/lib/masters/customer-details.ts`): a piece ends at a comma, a semicolon, a slash or a line break; each piece is trimmed; an empty piece is dropped; the first copy of a
-- repeat is kept; the order is kept. A deleted customer is included. Nothing else is touched: no customer column, no audit entry (it is a repair, not a person's act). Invented data only in tests.
BEGIN;

CREATE TEMPORARY TABLE "cr04_resync_customers" ON COMMIT DROP AS
SELECT "id", "phone"
FROM "customers"
WHERE "updated_at" > current_setting('cr04.rollback_time')::timestamptz;

DELETE FROM "customer_phones" WHERE "customer_id" IN (SELECT "id" FROM "cr04_resync_customers");

INSERT INTO "customer_phones" ("customer_id", "position", "number")
WITH pieces AS (
    SELECT c."id" AS "customer_id",
           regexp_replace(p."piece", '^[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+|[\t\n\v\f\r \u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000\uFEFF]+$', '', 'g') AS "number",
           p."ordinal" AS "ordinal"
    FROM "cr04_resync_customers" c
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

COMMIT;
