package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.PatientVisit;
import com.hms.Backend.doctor.service.PatientVisitService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/patient-visits")
@RequiredArgsConstructor
public class PatientVisitController {

    private final PatientVisitService patientVisitService;

    @GetMapping("/patient/{patientCode}")
    public List<PatientVisit> getPatientVisits(@PathVariable String patientCode) {
        return patientVisitService.getPatientVisits(patientCode);
    }

    @GetMapping("/doctor/{doctorCode}")
    public List<PatientVisit> getDoctorVisits(@PathVariable String doctorCode) {
        return patientVisitService.getDoctorVisits(doctorCode);
    }

    @GetMapping("/patient/{patientCode}/doctor/{doctorCode}")
    public List<PatientVisit> getPatientDoctorVisits(
            @PathVariable String patientCode,
            @PathVariable String doctorCode) {
        return patientVisitService.getPatientDoctorVisits(patientCode, doctorCode);
    }
}
