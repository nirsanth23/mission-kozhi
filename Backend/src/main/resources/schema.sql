-- Legacy infera -> public table migration is intentionally disabled in app startup scripts.
-- Run migration manually if needed to avoid repeat-start failures when both schemas already contain tables.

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
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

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

ALTER TABLE IF EXISTS public.doctor_prescriptions
    ADD COLUMN IF NOT EXISTS doctor_code VARCHAR(60);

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

-- Mock patient details for development and UI testing
INSERT INTO public.patient_details (
    patient_code,
    name,
    nic,
    mobile_number,
    date_of_birth,
    admitted_on,
    updated_at
)
VALUES
    ('P001', 'Amaya Silva', '199812345678', '+94 71 234 5678', DATE '1998-03-21', CURRENT_DATE - 5, NOW()),
    ('P002', 'Nimal Perera', '200112345679', '+94 77 345 6789', DATE '2001-07-14', CURRENT_DATE - 2, NOW()),
    ('P003', 'Kavindi Fernando', '199512345670', '+94 70 456 7890', DATE '1995-11-03', CURRENT_DATE - 1, NOW())
ON CONFLICT (patient_code) DO NOTHING;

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
VALUES (
    'P004',
    'Kasun Perera',
    '200012345678',
    '+94 71 555 1122',
    DATE '2000-06-15',
    CURRENT_DATE,
    NOW()
)
ON CONFLICT (patient_code) DO UPDATE SET
    name = EXCLUDED.name,
    nic = EXCLUDED.nic,
    mobile_number = EXCLUDED.mobile_number,
    date_of_birth = EXCLUDED.date_of_birth,
    admitted_on = EXCLUDED.admitted_on,
    updated_at = EXCLUDED.updated_at;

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
    patient_type VARCHAR(20) NOT NULL DEFAULT 'INPATIENT',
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
