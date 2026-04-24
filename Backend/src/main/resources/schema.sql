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

-- Migration for admin_service_lab_pricing table to add section_id column
-- First, ensure the admin_service_lab_pricing_section table exists and has the required columns
ALTER TABLE IF EXISTS public.admin_service_lab_pricing_section
    ADD COLUMN IF NOT EXISTS section_key VARCHAR(80),
    ADD COLUMN IF NOT EXISTS section_title VARCHAR(120),
    ADD COLUMN IF NOT EXISTS status VARCHAR(40),
    ADD COLUMN IF NOT EXISTS display_order INT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

INSERT INTO public.admin_service_lab_pricing_section (section_key, section_title, status, display_order, updated_at)
SELECT 'general_lab_services', 'General Lab Services', 'Active', 1, CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM public.admin_service_lab_pricing_section WHERE section_key = 'general_lab_services');

-- Add section_id column as nullable first
ALTER TABLE IF EXISTS public.admin_service_lab_pricing
ADD COLUMN IF NOT EXISTS section_id BIGINT;

-- Update existing rows to use the default section
UPDATE public.admin_service_lab_pricing
SET section_id = (SELECT id FROM public.admin_service_lab_pricing_section WHERE section_key = 'general_lab_services' LIMIT 1)
WHERE section_id IS NULL;

-- Now make the column NOT NULL and add the foreign key constraint
ALTER TABLE IF EXISTS public.admin_service_lab_pricing
ALTER COLUMN section_id SET NOT NULL;

ALTER TABLE IF EXISTS public.admin_service_lab_pricing
DROP CONSTRAINT IF EXISTS FK_admin_service_lab_pricing_section;

ALTER TABLE IF EXISTS public.admin_service_lab_pricing
ADD CONSTRAINT FK_admin_service_lab_pricing_section
FOREIGN KEY (section_id) REFERENCES public.admin_service_lab_pricing_section(id);
-- Nurse Inpatient Services Tables
CREATE TABLE IF NOT EXISTS public.nurse_extra_services (
    id BIGSERIAL PRIMARY KEY,
    patient_id VARCHAR(255) NOT NULL,
    nurse_id VARCHAR(255) NOT NULL,
    patient_name VARCHAR(255),
    nurse_name VARCHAR(255),
    service_type VARCHAR(255) NOT NULL,
    details VARCHAR(500),
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price DECIMAL(12, 2) DEFAULT 0.00,
    total_price DECIMAL(12, 2) DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'Completed',
    service_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.nurse_inpatient_visits (
    id BIGSERIAL PRIMARY KEY,
    patient_id VARCHAR(255) NOT NULL,
    nurse_id VARCHAR(255) NOT NULL,
    patient_name VARCHAR(255),
    nurse_name VARCHAR(255),
    visit_date_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    visit_type VARCHAR(50) NOT NULL DEFAULT 'Routine Round',
    activities VARCHAR(500),
    notes VARCHAR(500),
    fee DECIMAL(12, 2) NOT NULL DEFAULT 500.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.doctor_referrals (
    id BIGSERIAL PRIMARY KEY,
    patient_code VARCHAR(60) NOT NULL,
    patient_name VARCHAR(180) NOT NULL,
    referred_by_doctor_code VARCHAR(60) NOT NULL,
    referred_by_doctor_name VARCHAR(180) NOT NULL,
    referred_to_doctor_code VARCHAR(60) NOT NULL,
    referred_to_doctor_name VARCHAR(180) NOT NULL,
    notes VARCHAR(2000),
    status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    seen_by_receiver BOOLEAN NOT NULL DEFAULT FALSE,
    seen_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_doctor_referrals_to_doctor
    ON public.doctor_referrals (referred_to_doctor_code, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_doctor_referrals_from_doctor
    ON public.doctor_referrals (referred_by_doctor_code, created_at DESC);

ALTER TABLE IF EXISTS public.doctor_referrals
    ADD COLUMN IF NOT EXISTS visit_id BIGINT;

CREATE INDEX IF NOT EXISTS idx_doctor_referrals_visit
    ON public.doctor_referrals (visit_id);

-- Patient Visits Tracking Table
CREATE TABLE IF NOT EXISTS public.patients_visits (
    visit_id BIGSERIAL PRIMARY KEY,
    patient_code VARCHAR(60) NOT NULL,
    doctor_code VARCHAR(60) NOT NULL,
    visit_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    visit_type VARCHAR(60) NOT NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'pending',
    notes VARCHAR(2000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_patient_visits_patient FOREIGN KEY (patient_code) REFERENCES public.patient_details(patient_code),
    INDEX idx_patient_visit ON patient_code, visit_date
);

-- Add visit_id column to doctor_prescriptions table
ALTER TABLE IF EXISTS public.doctor_prescriptions
    ADD COLUMN IF NOT EXISTS visit_id BIGINT,
    ADD CONSTRAINT IF NOT EXISTS fk_prescription_visit 
        FOREIGN KEY (visit_id) REFERENCES public.patients_visits(visit_id) ON DELETE SET NULL;

-- Add visit_id column to doctor_lab_requests table
ALTER TABLE IF EXISTS public.doctor_lab_requests
    ADD COLUMN IF NOT EXISTS visit_id BIGINT,
    ADD CONSTRAINT IF NOT EXISTS fk_lab_request_visit 
        FOREIGN KEY (visit_id) REFERENCES public.patients_visits(visit_id) ON DELETE SET NULL;

-- Patient Vitals Observations Table
CREATE TABLE IF NOT EXISTS public.observations (
    observation_id BIGSERIAL PRIMARY KEY,
    visit_id BIGINT NOT NULL,
    blood_pressure VARCHAR(20),
    heart_rate INT,
    temperature DECIMAL(5,2),
    weight DECIMAL(7,2),
    respiratory_rate INT,
    oxygen_saturation INT,
    glucose INT,
    notes VARCHAR(500),
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_observations_visit FOREIGN KEY (visit_id) REFERENCES public.patients_visits(visit_id) ON DELETE CASCADE,
    INDEX idx_observation_visit ON visit_id
);

CREATE TABLE IF NOT EXISTS public.doctor_consultations (
    id BIGSERIAL PRIMARY KEY,
    visit_id BIGINT NOT NULL UNIQUE,
    patient_code VARCHAR(60) NOT NULL,
    doctor_code VARCHAR(60) NOT NULL,
    diagnosis VARCHAR(4000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.doctor_visit_notes (
    id BIGSERIAL PRIMARY KEY,
    visit_id BIGINT NOT NULL,
    patient_code VARCHAR(60) NOT NULL,
    doctor_code VARCHAR(60) NOT NULL,
    note_text VARCHAR(4000) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_doctor_visit_notes_visit
    ON public.doctor_visit_notes (visit_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.doctor_visit_note_attachments (
    id BIGSERIAL PRIMARY KEY,
    note_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(120),
    file_data_url TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_doctor_visit_note_attachments_note
    ON public.doctor_visit_note_attachments (note_id, created_at ASC);
