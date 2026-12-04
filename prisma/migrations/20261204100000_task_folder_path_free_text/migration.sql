-- DEF-173 (AQP-539): the folder of a task is free text that the portal only stores and shows (with Copy path); it may be a UNC path, a local or mapped drive path (C:\..., Z:\...) or a web address.
-- The code decides which forms it accepts (`isFolderPath`, `src/lib/tasks/folder-path.ts`); the database keeps only what no form may break: the text is not blank and holds no control character
-- (a line break, a tab, NUL-like characters), so it is always one line. The 500-character limit (ck_tasks_folder_path_length) is unchanged.
--
-- The UNC-only CHECK of the first migration (ck_tasks_folder_path_is_unc) refused every other form, so it is replaced. No existing row changes: every stored path is a UNC path and satisfies the new check.
--
-- One transaction: BEGIN; first and COMMIT; last (DEF-163 rule); a failure anywhere rolls the whole file back.
--
-- Rollback note (run with the previous release). The old CHECK can be added back only while every row is still a UNC path. First look for rows it would refuse:
--   SELECT code, folder_path FROM tasks WHERE folder_path !~ '^\\\\[^\\]+\\[^\\]+';
-- Those tasks were assigned with a drive path or a web address, which the previous release cannot show as intended: correct each path to a UNC path (or ask for the task to be assigned again), then:
--   ALTER TABLE "tasks" DROP CONSTRAINT "ck_tasks_folder_path_text";
--   ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_folder_path_is_unc" CHECK ("folder_path" ~ '^\\\\[^\\]+\\[^\\]+');
BEGIN;

ALTER TABLE "tasks" DROP CONSTRAINT "ck_tasks_folder_path_is_unc";

-- Hand-written CHECK (Prisma does not model it).
ALTER TABLE "tasks" ADD CONSTRAINT "ck_tasks_folder_path_text" CHECK ("folder_path" ~ '[^[:space:]]' AND "folder_path" !~ '[[:cntrl:]]');

COMMIT;
