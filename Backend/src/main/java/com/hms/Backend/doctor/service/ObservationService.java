package com.hms.Backend.doctor.service;

import com.hms.Backend.doctor.model.Observation;
import com.hms.Backend.doctor.repository.ObservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ObservationService {

    private final ObservationRepository observationRepository;

    @Transactional
    // Sets up and registers a brand new observation into the database
    public Observation createObservation(Observation observation) {
        return observationRepository.save(observation);
    }

    @Transactional(readOnly = true)
    // Pulls up the specific details for the requested observations by visit id
    public List<Observation> getObservationsByVisitId(Long visitId) {
        return observationRepository.findByVisitIdOrderByRecordedAtDesc(visitId);
    }

    @Transactional(readOnly = true)
    // Pulls up the specific details for the requested observations by patient code
    public List<Observation> getObservationsByPatientCode(String patientCode) {
        return observationRepository.findByPatientCodeOrderByRecordedAtDesc(patientCode);
    }

    @Transactional(readOnly = true)
    // Pulls up the specific details for the requested latest observation by visit id
    public Observation getLatestObservationByVisitId(Long visitId) {
        List<Observation> observations = observationRepository.findByVisitIdOrderByRecordedAtDesc(visitId);
        return observations.isEmpty() ? null : observations.get(0);
    }
}
