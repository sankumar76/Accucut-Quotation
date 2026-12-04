-- DEF-173 (AQP-539): the folder of a task is free text that the portal only stores and shows (with Copy path); it may be a UNC path, a local or mapped drive path (C:\..., Z:\...) or a web address.
-- The code decides which forms it accepts (`folderPathProblem`, `src/lib/tasks/folder-path.ts`); the database keeps only what no form may break: the text is not blank and holds no C0 control character
-- or DEL (a line break, a tab), so it is always one line. The 500-character limit (ck_tasks_folder_path_length) is unchanged.
--
-- The CHECK uses explicit characters and no POSIX class ([[:cntrl:]], [[:space:]]), because a class follows the cluster's locale (the Windows install and a managed host differ), and a CHECK must mean the same
-- everywhere. It is looser than the code (which also refuses C1 controls, bidi and zero-width characters, and the line and paragraph separators), so an application rule can change without a migration, and
-- it is satisfied by every row that exists: the old application rule refused C0 controls and DEL too, and a UNC path is never only spaces. `tests/integration/tasks/task-folder-path-migration.test.ts` plants
-- rows under the old CHECK (including a C1 character and U+2028, which the old rule allowed) and applies this file over them.
--
-- The UNC-only CHECK of the first migration (ck_tasks_folder_path_is_unc) refused every other form, so it is replaced. No existing row changes.
--
-- One transaction: BEGIN; first and COMMIT; last (DEF-163 rule); a failure anywhere rolls the whole file back.
--
-- Rollback (DL-547): rolling back the release is a restore of the pre-update backup. The previous release also runs against this schema as it is: it writes only UNC paths, and it shows a stored path that is
-- not a UNC path as plain text, so no path has to be rewritten. The two statements below only put the old CHECK back; they are optional, and the second fails while any task still has a path that is not a UNC path.
--   ALTER TABLE "tasks" DROP CONSTRAINT "ck_tasks_folder_path_text";
--   ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_folder_path_is_unc" CHECK ("folder_path" ~ '^\\\\[^\\]+\\[^\\]+');
BEGIN;

ALTER TABLE "tasks" DROP CONSTRAINT "ck_tasks_folder_path_is_unc";

-- Hand-written CHECK (Prisma does not model it).
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_folder_path_text" CHECK ("folder_path" ~ '[^ ]' AND "folder_path" !~ '[\x01-\x1f\x7f]');

COMMIT;
