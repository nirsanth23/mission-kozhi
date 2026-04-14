package com.hms.Backend.nurse.controller;

import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.model.NurseVitals;
import com.hms.Backend.nurse.service.NursePatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/nurse")
public class NursePatientController {

    @Autowired
    private NursePatientService nursePatientService;

    @GetMapping("/patients")
    public ResponseEntity<List<NursePatientResponseDto>> getAllPatients() {
        return ResponseEntity.ok(nursePatientService.getAllAdmittedPatients());
    }

    @PostMapping("/vitals")
    public ResponseEntity<NurseVitals> addVitals(@RequestBody NurseVitals vitals) {
        return ResponseEntity.ok(nursePatientService.saveVitals(vitals));
    }
}
