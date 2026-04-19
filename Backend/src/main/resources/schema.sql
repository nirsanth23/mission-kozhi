-- Legacy infera -> public table migration is intentionally disabled in app startup scripts.
-- Run migration manually if needed to avoid repeat-start failures when both schemas already contain tables.

SET search_path TO public;
-- Ensure doctor_lab_requests has all required columns
-- Create users table if not exists
CREATE TABLE IF NOT EXISTS public.users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    full_name VARCHAR(255),
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    first_login BOOLEAN DEFAULT TRUE,
    last_login_at TIMESTAMP
);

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

-- Keep infera schema intact for now to avoid startup failures when legacy objects still exist.
-- Drop manually after confirming migration completion.
-- DROP SCHEMA IF EXISTS infera;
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
