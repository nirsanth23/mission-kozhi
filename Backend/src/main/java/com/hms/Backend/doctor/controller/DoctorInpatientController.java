package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.DoctorInpatient;
import com.hms.Backend.doctor.service.DoctorInpatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/doctor/inpatients")
@CrossOrigin(origins = "http://localhost:5173")
public class DoctorInpatientController {

    @Autowired
    private DoctorInpatientService service;

    @PostMapping("/admit")
    public ResponseEntity<DoctorInpatient> admitToWard(@RequestBody DoctorInpatient inpatient) {
        DoctorInpatient saved = service.admitPatient(inpatient);
        return ResponseEntity.ok(saved);
    }

    @PostMapping("/{patientId}/discharge")
    public ResponseEntity<DoctorInpatient> dischargePatient(
            @PathVariable String patientId,
            @RequestParam(required = false) Long visitId) {
        try {
            DoctorInpatient discharged = service.dischargePatient(patientId, visitId);
            return ResponseEntity.ok(discharged);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
