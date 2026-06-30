package com.hms.Backend.nurse.controller;

import com.hms.Backend.admin.model.Bed;
import com.hms.Backend.admin.repository.BedRepository;
import com.hms.Backend.nurse.dto.NurseContextDto;
import com.hms.Backend.nurse.dto.NursePatientResponseDto;
import com.hms.Backend.nurse.model.NurseVitals;
import com.hms.Backend.nurse.model.NurseDailyNote;
import com.hms.Backend.nurse.repository.NurseVitalsRepository;
import com.hms.Backend.nurse.repository.NurseDailyNoteRepository;
import com.hms.Backend.nurse.service.NurseContextService;
import com.hms.Backend.nurse.service.NursePatientService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/nurse/context")
public class NurseContextController {

    @Autowired
    private NurseContextService nurseContextService;

    @Autowired
    private NursePatientService nursePatientService;

    @Autowired
    private BedRepository bedRepository;

    @Autowired
    private NurseVitalsRepository nurseVitalsRepository;

    @Autowired
    private NurseDailyNoteRepository nurseDailyNoteRepository;

    private String getLoggedNurseId(Principal principal) {
        if (principal == null || principal.getName() == null || principal.getName().trim().isEmpty()) {
            throw new org.springframework.security.authentication.AuthenticationCredentialsNotFoundException("Unauthorized access: No valid user session found.");
        }
        return principal.getName();
    }

    @GetMapping("/me")
    public ResponseEntity<NurseContextDto> getMyContext(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            return ResponseEntity.ok(context);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (RuntimeException e) {
            if (e.getMessage().contains("not found")) {
                return ResponseEntity.notFound().build();
            }
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/patients")
    public ResponseEntity<List<NursePatientResponseDto>> getMyWardPatients(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            
            // All beds in the ward that have an assigned patient
            List<Bed> beds = bedRepository.findByWardUnit(context.getAssignedWardCode());
            List<String> patientNames = beds.stream()
                .filter(b -> b.getPatientName() != null && !b.getPatientName().isEmpty())
                .map(Bed::getPatientName)
                .collect(Collectors.toList());

            // Get all patients assigned to this nurse as well as any in the ward
            List<NursePatientResponseDto> myPatients = nursePatientService.getPatientsForNurse(nurseId);
            // In a real implementation, we would query the database by ward code.
            // Since NursePatientService doesn't expose a findByWard method easily right now,
            // we will filter all outpatients/inpatients or just return myPatients + ward filtered
            
            return ResponseEntity.ok(myPatients);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/rooms")
    public ResponseEntity<List<Bed>> getMyWardRooms(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            
            List<Bed> beds = bedRepository.findByWardUnit(context.getAssignedWardCode());
            return ResponseEntity.ok(beds);
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/vitals")
    public ResponseEntity<List<NurseVitals>> getMyWardVitals(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            // For now, return all vitals or filter based on patients in the ward.
            // Simplified safe read
            return ResponseEntity.ok(new ArrayList<>());
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/ward/notes")
    public ResponseEntity<List<NurseDailyNote>> getMyWardNotes(Principal principal) {
        try {
            String nurseId = getLoggedNurseId(principal);
            NurseContextDto context = nurseContextService.getContextForNurse(nurseId);
            if (context.getAssignedWardCode() == null || context.getAssignedWardCode().isEmpty()) {
                return ResponseEntity.ok(new ArrayList<>());
            }
            // Simplified safe read
            return ResponseEntity.ok(new ArrayList<>());
        } catch (org.springframework.security.authentication.AuthenticationCredentialsNotFoundException e) {
            return ResponseEntity.status(401).build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
}
