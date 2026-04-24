package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.Observation;
import com.hms.Backend.doctor.service.ObservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/observations")
@RequiredArgsConstructor
public class ObservationController {

    private final ObservationService observationService;

    @GetMapping("/visit/{visitId}")
    public List<Observation> getObservationsByVisit(@PathVariable Long visitId) {
        return observationService.getObservationsByVisitId(visitId);
    }

    @GetMapping("/patient/{patientCode}")
    public List<Observation> getObservationsByPatient(@PathVariable String patientCode) {
        return observationService.getObservationsByPatientCode(patientCode);
    }

    @GetMapping("/visit/{visitId}/latest")
    public Observation getLatestObservationByVisit(@PathVariable Long visitId) {
        return observationService.getLatestObservationByVisitId(visitId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Observation createObservation(@RequestBody Observation observation) {
        return observationService.createObservation(observation);
    }
}
