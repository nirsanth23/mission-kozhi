-- ============================================================================
--  Cleanup: orphaned rows in consultation_rooms
-- ============================================================================
--  WHY
--  The Doctor Duty Fee room picker shows the UNION of:
--    (a) Ward Management beds with room_category = CONSULTATION_ROOM / CONSULTATION
--    (b) every row in consultation_rooms
--  Rows in (b) with no counterpart in (a) are leftovers -- created through the old
--  "Manage Rooms" modal, or surviving a room's deletion in Ward Management, which
--  never removed the consultation_rooms row. On hosted these have accumulated, so
--  the picker offers rooms that do not exist in Ward Management.
--
--  Ward Management is the source of truth; this removes the leftovers.
--
--  MATCHING
--  beds.bed_number is an integer, consultation_rooms.room_number is text that may
--  or may not carry a "Room " prefix ("101" vs "Room 101"). Both sides are
--  normalised the same way the application now does (see RoomNumberMatcher.java):
--  strip a leading "Room", trim, lowercase.
--
--  HOW TO RUN
--  Steps 0-3 are read-only. Read their output before running step 4.
--  Postgres. Run against the HOSTED database, with the app stopped.
-- ============================================================================


-- ---------------------------------------------------------------------------
-- STEP 0 -- BACK UP FIRST. Run this in a shell, not in psql.
-- ---------------------------------------------------------------------------
--   pg_dump -U <user> -d <db> -t consultation_rooms \
--     -f consultation_rooms_backup_$(date +%F).sql
--
-- Restore if needed:
--   psql -U <user> -d <db> -f consultation_rooms_backup_<date>.sql
-- ---------------------------------------------------------------------------


-- ---------------------------------------------------------------------------
-- STEP 0b -- Confirm the column names before anything else.
--
-- doctor_duty_consultation has no explicit @Column annotations, so its column
-- names come from Hibernate's default camelCase -> snake_case strategy. That is
-- almost certainly "assigned_room", but confirm rather than assume: if this
-- returns nothing, find the real name and fix it throughout this script.
-- ---------------------------------------------------------------------------
SELECT table_name, column_name
FROM information_schema.columns
WHERE (table_name = 'doctor_duty_consultation' AND column_name LIKE '%room%')
   OR (table_name = 'consultation_rooms'       AND column_name IN ('room_number','doctor_id'))
   OR (table_name = 'beds'                     AND column_name IN ('bed_number','room_category'))
ORDER BY table_name, column_name;
-- Expect 5 rows:
--   beds.bed_number, beds.room_category,
--   consultation_rooms.doctor_id, consultation_rooms.room_number,
--   doctor_duty_consultation.assigned_room


-- Normalised view of both sides, reused by every step below.
CREATE OR REPLACE VIEW v_room_cleanup_scope AS
SELECT
    cr.id,
    cr.room_number,
    cr.doctor_id,
    cr.doctor_name,
    cr.status,
    lower(btrim(regexp_replace(cr.room_number, '^\s*room\s*', '', 'i'))) AS norm_room,
    EXISTS (
        SELECT 1 FROM beds b
        WHERE upper(coalesce(b.room_category, '')) IN ('CONSULTATION_ROOM', 'CONSULTATION')
          AND lower(btrim(b.bed_number::text))
              = lower(btrim(regexp_replace(cr.room_number, '^\s*room\s*', '', 'i')))
    ) AS exists_in_ward_management,
    EXISTS (
        SELECT 1 FROM doctor_duty_consultation d
        WHERE lower(btrim(regexp_replace(coalesce(d.assigned_room, ''), '^\s*room\s*', '', 'i')))
              = lower(btrim(regexp_replace(cr.room_number, '^\s*room\s*', '', 'i')))
          AND coalesce(btrim(d.assigned_room), '') <> ''
    ) AS referenced_by_duty
FROM consultation_rooms cr;


-- ---------------------------------------------------------------------------
-- STEP 1 -- Overall picture. Sanity-check the numbers before deleting anything.
-- ---------------------------------------------------------------------------
SELECT
    count(*)                                                   AS total_rows,
    count(*) FILTER (WHERE exists_in_ward_management)           AS backed_by_ward_mgmt,
    count(*) FILTER (WHERE NOT exists_in_ward_management)       AS orphans_total,
    count(*) FILTER (WHERE NOT exists_in_ward_management
                       AND (referenced_by_duty
                            OR doctor_id IS NOT NULL))          AS orphans_in_use_KEEP,
    count(*) FILTER (WHERE NOT exists_in_ward_management
                       AND NOT referenced_by_duty
                       AND doctor_id IS NULL)                   AS orphans_safe_to_DELETE
FROM v_room_cleanup_scope;


-- ---------------------------------------------------------------------------
-- STEP 2 -- The rows step 4 WILL delete. Review this list room by room.
-- ---------------------------------------------------------------------------
SELECT id, room_number, doctor_name, status
FROM v_room_cleanup_scope
WHERE NOT exists_in_ward_management
  AND NOT referenced_by_duty
  AND doctor_id IS NULL
ORDER BY room_number;


-- ---------------------------------------------------------------------------
-- STEP 3 -- Orphans that are STILL IN USE. Deliberately NOT deleted.
--
-- These exist in consultation_rooms and are assigned to a doctor or referenced
-- by a duty, but have no Ward Management room. Deleting them would silently
-- strip a live assignment. Decide each one by hand: either recreate the room in
-- Ward Management, or unassign the doctor first and re-run.
-- ---------------------------------------------------------------------------
SELECT id, room_number, doctor_id, doctor_name, status, referenced_by_duty
FROM v_room_cleanup_scope
WHERE NOT exists_in_ward_management
  AND (referenced_by_duty OR doctor_id IS NOT NULL)
ORDER BY room_number;


-- ---------------------------------------------------------------------------
-- STEP 4 -- The delete. Runs inside a transaction so you can inspect and abort.
--
-- Run the BEGIN and DELETE, check the reported row count against step 1's
-- orphans_safe_to_DELETE, then COMMIT. If anything looks off, ROLLBACK.
-- ---------------------------------------------------------------------------
BEGIN;

DELETE FROM consultation_rooms
WHERE id IN (
    SELECT id FROM v_room_cleanup_scope
    WHERE NOT exists_in_ward_management
      AND NOT referenced_by_duty
      AND doctor_id IS NULL
);

-- Expect 0 rows here after the delete.
SELECT count(*) AS remaining_safe_orphans
FROM v_room_cleanup_scope
WHERE NOT exists_in_ward_management
  AND NOT referenced_by_duty
  AND doctor_id IS NULL;

-- COMMIT;    -- uncomment and run once the count above is 0
-- ROLLBACK;  -- run this instead if anything looks wrong


-- ---------------------------------------------------------------------------
-- STEP 5 -- Tidy up the helper view once you are done.
-- ---------------------------------------------------------------------------
-- DROP VIEW v_room_cleanup_scope;
