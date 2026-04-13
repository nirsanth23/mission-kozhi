ALTER TABLE IF EXISTS infera.admin_doctor_duty_day SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_doctor_duty_slot SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_doctor_fee_config SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_duty_schedule_shift SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_duty_schedule_unit SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_duty_schedule_week SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_duty_shift_assignment SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_roles SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_service_lab_pricing SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_service_lab_pricing_section SET SCHEMA public;
ALTER TABLE IF EXISTS infera.admin_staff_directory SET SCHEMA public;
ALTER TABLE IF EXISTS infera.appointments SET SCHEMA public;
ALTER TABLE IF EXISTS infera.beds SET SCHEMA public;
ALTER TABLE IF EXISTS infera.departments SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_lab_request_items SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_lab_requests SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_lab_tests SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_medicines SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_notifications SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_prescription_items SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctor_prescriptions SET SCHEMA public;
ALTER TABLE IF EXISTS infera.doctors SET SCHEMA public;
ALTER TABLE IF EXISTS infera.hospital_profiles SET SCHEMA public;
ALTER TABLE IF EXISTS infera.lab_technicians SET SCHEMA public;
ALTER TABLE IF EXISTS infera.medicine SET SCHEMA public;
ALTER TABLE IF EXISTS infera.medicine_group SET SCHEMA public;
ALTER TABLE IF EXISTS infera.medicine_stock SET SCHEMA public;
ALTER TABLE IF EXISTS infera.nurses SET SCHEMA public;
ALTER TABLE IF EXISTS infera.patient_details SET SCHEMA public;
ALTER TABLE IF EXISTS infera.patient_registration SET SCHEMA public;
ALTER TABLE IF EXISTS infera.pharmacists SET SCHEMA public;
ALTER TABLE IF EXISTS infera.receptionist_generalfee SET SCHEMA public;
ALTER TABLE IF EXISTS infera.receptionist_inpatient_admission SET SCHEMA public;
ALTER TABLE IF EXISTS infera.receptionists SET SCHEMA public;
ALTER TABLE IF EXISTS infera.reports SET SCHEMA public;
ALTER TABLE IF EXISTS infera.users SET SCHEMA public;

SET search_path TO public;

LabTech/Backend-Updated-6/Hari
-- Ensure doctor_lab_requests has all required columns
ALTER TABLE IF EXISTS public.doctor_lab_requests 
    ADD COLUMN IF NOT EXISTS doctor_code VARCHAR(60),
    ADD COLUMN IF NOT EXISTS doctor_name VARCHAR(180),
    ADD COLUMN IF NOT EXISTS patient_code VARCHAR(60),
    ADD COLUMN IF NOT EXISTS patient_name VARCHAR(180),
    ADD COLUMN IF NOT EXISTS status VARCHAR(40),
    ADD COLUMN IF NOT EXISTS client_request_id VARCHAR(120),
    ADD COLUMN IF NOT EXISTS notes VARCHAR(2000),
    ADD COLUMN IF NOT EXISTS sent_to_lab_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP,
    DROP COLUMN IF EXISTS doctor_id,
    DROP COLUMN IF EXISTS patient_id;

-- Ensure doctor_lab_request_items has all required columns and no old ones
ALTER TABLE IF EXISTS public.doctor_lab_request_items
    ADD COLUMN IF NOT EXISTS request_id BIGINT,
    ADD COLUMN IF NOT EXISTS test_code VARCHAR(40),
    ADD COLUMN IF NOT EXISTS test_name VARCHAR(180),
    ADD COLUMN IF NOT EXISTS status VARCHAR(255),
    ADD COLUMN IF NOT EXISTS emergency BOOLEAN DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS requested_before VARCHAR(80),
    ADD COLUMN IF NOT EXISTS specification VARCHAR(500),
    ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(60),
    ADD COLUMN IF NOT EXISTS started_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS completed_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS result_value VARCHAR(2000),
    ADD COLUMN IF NOT EXISTS result_type VARCHAR(40),
    ADD COLUMN IF NOT EXISTS barcode VARCHAR(120),
    ADD COLUMN IF NOT EXISTS sample_status VARCHAR(40),
    DROP COLUMN IF EXISTS test_id;


Development
UPDATE public.doctor_prescriptions
SET doctor_code = 'D-4492'
WHERE doctor_code IS NULL;

ALTER TABLE IF EXISTS public.doctor_prescriptions DROP COLUMN IF EXISTS doctor_id;
ALTER TABLE IF EXISTS public.doctor_prescriptions DROP COLUMN IF EXISTS patient_id;

ALTER TABLE IF EXISTS public.doctor_profiles ADD COLUMN IF NOT EXISTS ward_number VARCHAR(255);

CREATE TABLE IF NOT EXISTS public.patient_details (
                                               id BIGSERIAL PRIMARY KEY,
                                               patient_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    nic VARCHAR(30),
    mobile_number VARCHAR(30),
    date_of_birth DATE,
    admitted_on DATE,
    updated_at TIMESTAMP NOT NULL
    );

CREATE TABLE IF NOT EXISTS public.doctor_patients (
                                               id BIGSERIAL PRIMARY KEY,
                                               patient_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    nic VARCHAR(30),
    mobile_number VARCHAR(30),
    date_of_birth DATE,
    admitted_on DATE,
    updated_at TIMESTAMP NOT NULL
    );

INSERT INTO public.patient_details (
    patient_code,
    name,
    nic,
    mobile_number,
    date_of_birth,
    admitted_on,
    updated_at
)
SELECT
    patient_code,
    name,
    nic,
    mobile_number,
    date_of_birth,
    admitted_on,
    updated_at
FROM public.doctor_patients
    ON CONFLICT (patient_code) DO NOTHING;

INSERT INTO public.patient_details (
    patient_code,
    name,
    nic,
    mobile_number,
    date_of_birth,
    admitted_on,
    updated_at
)
SELECT
    'P004',
    'Kasun Fernando',
    '200012345678',
    '+94 71 555 1122',
    DATE '2000-06-15',
    CURRENT_DATE,
    NOW()
WHERE NOT EXISTS (
    SELECT 1
    FROM public.patient_details
    WHERE patient_code = 'P004'
);

DROP TABLE IF EXISTS public.doctor_patients;

-- Removed obsolete doctor_appointments seeding

INSERT INTO public.medicine (
    name,
    medicine_group,
    manufacturer,
    dosage_form,
    strength,
    price,
    last_updated,
    how_to_use,
    side_effects
)
SELECT
    'Paracetamol',
    'Pain Relief',
    'Acme Pharma',
    'Tablet',
    '500mg',
    'Rs. 120',
    '2026-04-09',
    'Take after meals with water.',
    'May cause nausea or dizziness.'
    WHERE NOT EXISTS (
	SELECT 1
	FROM public.medicine
	WHERE name = 'Paracetamol'
);

INSERT INTO public.medicine_stock (
    quantity,
    manufacturing_date,
    expiry_date,
    medicine_id
)
SELECT
    100,
    '2025-12-01',
    '2027-12-01',
    m.id
FROM public.medicine m
WHERE m.name = 'Paracetamol'
  AND NOT EXISTS (
    SELECT 1
        FROM public.medicine_stock ms
    WHERE ms.medicine_id = m.id
);

DROP SCHEMA IF EXISTS infera;