UPDATE doctor_prescriptions
SET doctor_code = 'D-4492'
WHERE doctor_code IS NULL;

ALTER TABLE IF EXISTS doctor_prescriptions DROP COLUMN IF EXISTS doctor_id;
ALTER TABLE IF EXISTS doctor_prescriptions DROP COLUMN IF EXISTS patient_id;
ALTER TABLE IF EXISTS doctor_prescriptions ADD COLUMN IF NOT EXISTS billed_amount NUMERIC(12, 2);

ALTER TABLE IF EXISTS doctor_profiles ADD COLUMN IF NOT EXISTS ward_number VARCHAR(255);

ALTER TABLE IF EXISTS pharmacists ADD COLUMN IF NOT EXISTS notif_stock_alerts BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE IF EXISTS pharmacists ADD COLUMN IF NOT EXISTS notif_prescription_queue BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE IF EXISTS pharmacists ADD COLUMN IF NOT EXISTS notif_sound BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE IF EXISTS pharmacists ADD COLUMN IF NOT EXISTS session_timeout INTEGER NOT NULL DEFAULT 30;
ALTER TABLE IF EXISTS pharmacists ADD COLUMN IF NOT EXISTS two_factor BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS patient_details (
                                               id BIGSERIAL PRIMARY KEY,
                                               patient_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    nic VARCHAR(30),
    mobile_number VARCHAR(30),
    date_of_birth DATE,
    admitted_on DATE,
    updated_at TIMESTAMP NOT NULL
    );

CREATE TABLE IF NOT EXISTS doctor_patients (
                                               id BIGSERIAL PRIMARY KEY,
                                               patient_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    nic VARCHAR(30),
    mobile_number VARCHAR(30),
    date_of_birth DATE,
    admitted_on DATE,
    updated_at TIMESTAMP NOT NULL
    );

INSERT INTO patient_details (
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
FROM doctor_patients
    ON CONFLICT (patient_code) DO NOTHING;

INSERT INTO patient_details (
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
    FROM patient_details
    WHERE patient_code = 'P004'
);

DROP TABLE IF EXISTS doctor_patients;

-- Removed obsolete doctor_appointments seeding

INSERT INTO medicine (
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
	FROM medicine
	WHERE name = 'Paracetamol'
);

INSERT INTO medicine_stock (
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
FROM medicine m
WHERE m.name = 'Paracetamol'
  AND NOT EXISTS (
    SELECT 1
    FROM medicine_stock ms
    WHERE ms.medicine_id = m.id
);