-- Legacy infera -> public table migration is intentionally disabled in app startup scripts.
-- Run migration manually if needed to avoid repeat-start failures when both schemas already contain tables.

SET search_path TO public;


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

CREATE TABLE IF NOT EXISTS public.ot_bookings (
    id BIGSERIAL PRIMARY KEY,
    patient_id VARCHAR(255),
    patient_name VARCHAR(255),
    gender VARCHAR(50),
    age INTEGER,
    blood_group VARCHAR(50),
    allergies VARCHAR(255),
    contact VARCHAR(255),
    operation_date VARCHAR(255),
    procedure_name VARCHAR(255),
    surgeon_name VARCHAR(255),
    theater_location VARCHAR(255),
    operation_status VARCHAR(50) DEFAULT 'Scheduled',
    anesthesiologist_name VARCHAR(255),
    anaesthesia VARCHAR(255),
    start_time VARCHAR(255),
    end_time VARCHAR(255),
    remarks VARCHAR(2000),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.nurse_transfers (
    id BIGSERIAL PRIMARY KEY,
    patient_id VARCHAR(255),
    patient_name VARCHAR(255),
    from_ward VARCHAR(255),
    from_bed VARCHAR(255),
    to_ward VARCHAR(255),
    to_bed VARCHAR(255),
    reason VARCHAR(1000),
    doctor_approved BOOLEAN DEFAULT FALSE,
    transferred_by VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS public.discharge_checklists (
    id BIGSERIAL PRIMARY KEY,
    patient_id VARCHAR(255) UNIQUE NOT NULL,
    marked_for_discharge BOOLEAN DEFAULT FALSE,
    marked_for_discharge_by VARCHAR(255),
    marked_for_discharge_at TIMESTAMP,
    pharmacy_clearance BOOLEAN DEFAULT FALSE,
    pharmacy_clearance_by VARCHAR(255),
    pharmacy_clearance_at TIMESTAMP,
    billing_clearance BOOLEAN DEFAULT FALSE,
    billing_clearance_by VARCHAR(255),
    billing_clearance_at TIMESTAMP,
    physical_discharge BOOLEAN DEFAULT FALSE,
    physical_discharge_by VARCHAR(255),
    physical_discharge_at TIMESTAMP,
    clinical_summary VARCHAR(2000),
    home_care_instructions VARCHAR(2000),
    discharge_type VARCHAR(255),
    discharge_date VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
