-- Legacy infera -> public table migration is intentionally disabled in app startup scripts.
-- Run migration manually if needed to avoid repeat-start failures when both schemas already contain tables.

SET search_path TO public;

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

-- Keep infera schema intact for now to avoid startup failures when legacy objects still exist.
-- Drop manually after confirming migration completion.
-- DROP SCHEMA IF EXISTS infera;