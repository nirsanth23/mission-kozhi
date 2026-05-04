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
    CONSTRAINT fk_observations_visit FOREIGN KEY (visit_id) REFERENCES public.patients_visits(visit_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_observation_visit ON public.observations(visit_id);
