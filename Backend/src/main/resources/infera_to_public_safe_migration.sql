-- One-time migration script: safely move legacy infera schema tables into public.
--
-- Run manually against PostgreSQL (NOT through Spring SQL initializer), for example:
--   psql -h localhost -U infera -d hms_db -f src/main/resources/infera_to_public_safe_migration.sql
--
-- Behavior:
-- 1) Moves infera.<table> -> public.<table> only when public.<table> does not already exist.
-- 2) Keeps conflicting infera tables untouched and prints a NOTICE.
-- 3) Optionally drops infera schema only when it becomes empty.

DO $$
DECLARE
    tbl text;
    moved_count int := 0;
    skipped_count int := 0;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'admin_doctor_duty_day',
        'admin_doctor_duty_slot',
        'admin_doctor_fee_config',
        'admin_duty_schedule_shift',
        'admin_duty_schedule_unit',
        'admin_duty_schedule_week',
        'admin_duty_shift_assignment',
        'admin_roles',
        'admin_service_lab_pricing',
        'admin_service_lab_pricing_section',
        'admin_staff_directory',
        'appointments',
        'beds',
        'departments',
        'doctor_lab_request_items',
        'doctor_lab_requests',
        'doctor_lab_tests',
        'doctor_medicines',
        'doctor_notifications',
        'doctor_prescription_items',
        'doctor_prescriptions',
        'doctors',
        'hospital_profiles',
        'lab_technicians',
        'medicine',
        'medicine_group',
        'medicine_stock',
        'nurses',
        'patient_details',
        'patient_registration',
        'pharmacists',
        'receptionist_generalfee',
        'receptionist_inpatient_admission',
        'receptionists',
        'reports',
        'users'
    ]
    LOOP
        IF EXISTS (
            SELECT 1
            FROM information_schema.tables
            WHERE table_schema = 'infera' AND table_name = tbl
        ) THEN
            IF EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'public' AND table_name = tbl
            ) THEN
                skipped_count := skipped_count + 1;
                RAISE NOTICE 'Skipped infera.% because public.% already exists', tbl, tbl;
            ELSE
                EXECUTE format('ALTER TABLE infera.%I SET SCHEMA public', tbl);
                moved_count := moved_count + 1;
                RAISE NOTICE 'Moved infera.% -> public.%', tbl, tbl;
            END IF;
        END IF;
    END LOOP;

    RAISE NOTICE 'Migration summary: moved=%, skipped=%', moved_count, skipped_count;
END $$;

-- Optional cleanup: drop infera only if it is empty.
-- Uncomment and run manually after validating no required objects remain.
-- DO $$
-- BEGIN
--     IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'infera')
--        AND NOT EXISTS (
--            SELECT 1
--            FROM pg_class c
--            JOIN pg_namespace n ON n.oid = c.relnamespace
--            WHERE n.nspname = 'infera'
--        ) THEN
--         EXECUTE 'DROP SCHEMA infera';
--         RAISE NOTICE 'Dropped empty infera schema';
--     ELSE
--         RAISE NOTICE 'infera schema still contains objects; not dropped';
--     END IF;
-- END $$;
