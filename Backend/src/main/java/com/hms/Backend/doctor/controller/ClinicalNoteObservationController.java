package com.hms.Backend.doctor.controller;

import com.hms.Backend.admin.annotation.Auditable;
import com.hms.Backend.doctor.dto.ClinicalNoteObservationRequestDto;
import com.hms.Backend.doctor.model.ClinicalNoteObservation;
import com.hms.Backend.doctor.service.ClinicalNoteObservationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/clinical-notes")
public class ClinicalNoteObservationController {

    @Autowired
    private ClinicalNoteObservationService clinicalNoteService;

    @Auditable(action = "ADD_CLINICAL_NOTE", module = "DoctorPortal")
    @PostMapping("/patient/{patientCode}")
    public ResponseEntity<ClinicalNoteObservation> addClinicalNote(
            @PathVariable String patientCode,
            @RequestBody ClinicalNoteObservationRequestDto requestDto) {
        ClinicalNoteObservation note = clinicalNoteService.addClinicalNote(patientCode, requestDto);
        return ResponseEntity.ok(note);
    }
}
